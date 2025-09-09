# ...existing code...
from typing import Optional, Dict, Any
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from starlette.concurrency import run_in_threadpool
import logging
import re
import requests
from bs4 import BeautifulSoup
from urllib.parse import urlparse

app = FastAPI(title="Fake News Quick Judge")

# dev-friendly CORS
origins = ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("fake-news-demo")


class TextIn(BaseModel):
    text: Optional[str] = None


class UrlIn(BaseModel):
    url: Optional[str] = None


@app.on_event("startup")
async def _on_startup():
    logger.info("FASTAPI startup event reached")


@app.on_event("shutdown")
async def _on_shutdown():
    logger.info("FASTAPI shutdown event reached")


@app.get("/")
async def root():
    return {"status": "ok", "message": "Fake News Quick Judge API running"}


@app.get("/health")
async def health():
    return {"status": "ok"}


def extract_text_from_html(html: str) -> str:
    soup = BeautifulSoup(html or "", "html.parser")

    # Prefer meta descriptions / open graph
    meta = (
        soup.find("meta", property="og:description")
        or soup.find("meta", attrs={"name": "description"})
        or soup.find("meta", attrs={"name": "Description"})
    )
    if meta and meta.get("content"):
        return " ".join(meta.get("content").split())

    # article/main tags
    article = soup.find("article")
    if article:
        text = article.get_text(separator=" ", strip=True)
        if text:
            return " ".join(text.split())

    main = soup.find("main")
    if main:
        text = main.get_text(separator=" ", strip=True)
        if text:
            return " ".join(text.split())

    # paragraphs fallback
    paragraphs = soup.find_all("p")
    if paragraphs:
        para_text = " ".join(p.get_text(separator=" ", strip=True) for p in paragraphs)
        if len(para_text) > 60:
            return " ".join(para_text.split())

    # final fallback: cleaned body text
    for s in soup(["script", "style", "noscript"]):
        s.decompose()
    body_text = soup.get_text(separator=" ", strip=True)
    return " ".join(body_text.split())


# reputable domains override list
REPUTABLE_DOMAINS = [
    "reuters.com", "bbc.com", "bbc.co.uk", "apnews.com", "nytimes.com", "washingtonpost.com",
    "bloomberg.com", "theguardian.com", "guardian.co.uk", "cnbc.com", "federalreserve.gov"
]

# reputable org patterns with readable names
REPUTABLE_ORGS_PATTERNS = [
    (r"\bfederal reserve\b", "Federal Reserve"),
    (r"\breuters\b", "Reuters"),
    (r"\bassociated press\b", "Associated Press"),
    (r"\bap\b", "AP"),
    (r"\bbbc\b", "BBC"),
    (r"\bthe washington post\b", "The Washington Post"),
    (r"\bthe new york times\b", "The New York Times"),
    (r"\bbloomberg\b", "Bloomberg"),
    (r"\bguardian\b", "The Guardian"),
    (r"\bcnbc\b", "CNBC"),
    (r"\bnyt\b", "NYT"),
]


def quick_text_judgement(text: str) -> Dict[str, Any]:
    """
    Heuristic classifier with stronger clickbait/sensational detection.
    Clickbait/sensational signals will override simple org-based boosts unless
    the text includes explicit attribution + reputable source mention.
    """
    t = (text or "").strip()
    tl = t.lower()
    length = len(tl)
    base_score = 0.5

    # clickbait / sensational tokens and phrases
    CLICKBAIT_PHRASES = [
        "you won't believe", "you wont believe", "you'll never", "you'll never believe",
        "shocking", "miracle", "secret", "exposed", "exclusive", "insiders", "leaked",
        "secretly", "totally shocking", "this will change", "won't believe", "guaranteed"
    ]
    clickbait_hits = sum(1 for p in CLICKBAIT_PHRASES if p in tl)

    # punctuation / formatting cues (exclamation emphasis, MANY CAPS)
    exclamations = t.count("!")
    all_caps_words = [w for w in re.findall(r"\b[A-Z]{3,}\b", t)]
    caps_signal = 1 if len(all_caps_words) > 0 else 0
    sensational_score = clickbait_hits + (1 if exclamations > 0 else 0) + caps_signal

    # attribution and evidence
    attribution = ["according to", "reported", "announced", "said", "stated", "reported by", "as reported"]
    attr_hits = sum(1 for s in attribution if s in tl)
    evidence_terms = ["study", "research", "survey", "data", "percent", "%", "source:", "source -"]
    evidence_hits = sum(1 for s in evidence_terms if s in tl)

    # reputable org detection
    org_hits = 0
    matched_org_name = None
    for pattern, display in REPUTABLE_ORGS_PATTERNS:
        try:
            if re.search(pattern, tl):
                org_hits += 1
                if not matched_org_name:
                    matched_org_name = display
        except re.error:
            if pattern in tl:
                org_hits += 1
                if not matched_org_name:
                    matched_org_name = display

    # apply base boosts/penalties
    # clickbait strong penalty
    if clickbait_hits:
        base_score -= 0.30 * clickbait_hits
    # small evidence/attribution boosts
    base_score += 0.08 * attr_hits
    base_score += 0.06 * evidence_hits
    # org boost (but may be overridden below)
    base_score += 0.18 * org_hits

    # clamp
    base_score = max(0.0, min(1.0, base_score))

    # SATIRE detection
    satire_words = ["satire", "the onion", "satirical", "parody"]
    satire_hits = any(w in tl for w in satire_words)
    if satire_hits:
        label = "satire"
        credibility_raw = 0.05
        explanation = "Contains satire indicators."
    else:
        # if sensational signals present, consider unreliable UNLESS explicit strong attribution+reputable source
        if sensational_score > 0:
            # strong override to UNRELIABLE by default
            if org_hits > 0 and attr_hits > 0 and evidence_hits > 0:
                # credible-looking: keep boost
                credibility_raw = min(1.0, base_score + 0.35)
                label = "Real"
                explanation = "Reputable source + attribution present despite sensational wording."
            else:
                # mark unreliable/unreal
                label = "Unreal"
                # set low credibility but not zero
                credibility_raw = 0.12
                explanation = "Sensational/clickbait language detected; treated as unreal."
        else:
            # normal flow: if org mentioned, boost to reliable; otherwise use base_score
            if org_hits:
                credibility_raw = min(1.0, base_score + 0.25)
                label = "Real" if credibility_raw >= 0.5 else "Unreal"
                explanation = "Mentions reputable organization(s) — boosted confidence."
            else:
                # short-text handling
                if length < 40 and org_hits == 0 and attr_hits == 0 and evidence_hits == 0:
                    label = "insufficient"
                    credibility_raw = 0.5
                    explanation = "Text too short for a confident judgment."
                else:
                    credibility_raw = base_score
                    label = "Real" if credibility_raw >= 0.5 else "Unreal"
                    explanation = "Heuristic analysis."

    # derived metrics
    reliability_raw = credibility_raw
    satire_raw = 0.9 if satire_hits else max(0.0, 1.0 - base_score)
    model_confidence_raw = min(1.0, 0.25 + min(length / 2000.0, 0.65) + min(org_hits * 0.08, 0.3))
    source_score_raw = min(1.0, 0.25 * attr_hits + 0.5 * min(org_hits, 1))
    fact_check_raw = 0.0

    # reputation mapping
    if org_hits:
        if matched_org_name and matched_org_name.lower() in ("reuters", "associated press", "ap", "federal reserve"):
            source_reputation_text = "high"
            source_reputation_score = 90.0
        else:
            source_reputation_text = "medium"
            source_reputation_score = 65.0
    else:
        source_reputation_text = "unknown"
        source_reputation_score = 0.0

    def pct(x: float) -> float:
        try:
            v = float(x)
        except Exception:
            v = 0.0
        return round(max(0.0, min(1.0, v)) * 100.0, 2)

    credibility_score = pct(credibility_raw)
    reliability_score = pct(reliability_raw)
    satire_score = pct(satire_raw)
    model_confidence = pct(model_confidence_raw)
    model_score = credibility_score
    fact_check_score = pct(fact_check_raw)
    source_score = pct(source_score_raw)

    source_name = matched_org_name if matched_org_name else "—"

    logger.debug(
        "quick_text_judgement len=%d base=%.3f org_hits=%d attr_hits=%d clickbait=%d sens=%d cred=%s",
        length, base_score, org_hits, attr_hits, clickbait_hits, sensational_score, str(credibility_score),
    )

    return {
        "label": label,
        "credibility_score": credibility_score,
        "reliability_score": reliability_score,
        "satire_score": satire_score,
        "explanation": explanation,
        "model_score": model_score,
        "model_confidence": model_confidence,
        "fact_check_score": fact_check_score,
        "source_score": source_score,
        "source": source_name,
        "source_reputation_score": source_reputation_score,
        "source_reputation": source_reputation_text,
    }


@app.post("/analyze_text")
async def analyze_text(payload: TextIn):
    text = (payload.text or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="No text provided")
    result = await run_in_threadpool(quick_text_judgement, text)
    return {**result, "input_type": "text"}


@app.post("/analyze_url")
async def analyze_url(payload: UrlIn):
    url = (payload.url or "").strip()
    if not url:
        raise HTTPException(status_code=400, detail="No URL provided")

    parsed = urlparse(url)
    if not parsed.scheme or not parsed.hostname:
        raise HTTPException(status_code=400, detail="Invalid URL. Use full form like https://www.reuters.com/world/")

    try:
        resp = requests.get(url, timeout=10, headers={"User-Agent": "FakeNewsDemo/1.0"})
    except requests.RequestException as e:
        # Detect DNS / name resolution failures and return structured "unreal" result
        msg = str(e).lower()
        dns_indicators = ("failed to resolve", "name resolution", "nameerror", "getaddrinfo", "nodename nor servname", "name or service not known")
        if any(ind in msg for ind in dns_indicators):
            logger.info("analyze_url: DNS resolution failed for %s -> returning 'Unreal' result", url)
            return {
                "label": "Unreal",
                "credibility_score": 0.0,
                "reliability_score": 0.0,
                "satire_score": 0.0,
                "explanation": "Could not resolve domain (DNS). Treated as Unreal/Unreliable.",
                "model_score": 0.0,
                "model_confidence": 0.0,
                "fact_check_score": 0.0,
                "source_score": 0.0,
                "source": "—",
                "source_reputation_score": 0.0,
                "source_reputation": "unknown",
                "input_type": "url",
                "fetched_status": 0,
                "content_length": 0,
                "text_excerpt": "",
                "error": str(e),
            }
        raise HTTPException(status_code=400, detail=f"Failed to fetch URL: {e}")

    content = resp.text or ""
    text = extract_text_from_html(content)

    # domain override for reputable sources
    hostname = (parsed.hostname or "").lower().lstrip("www.")
    for d in REPUTABLE_DOMAINS:
        if hostname.endswith(d):
            logger.info("analyze_url: matched reputable domain %s -> override Real", d)
            return {
                "label": "Real",
                "credibility_score": 92.0,
                "reliability_score": 92.0,
                "satire_score": 0.0,
                "explanation": f"Source domain {hostname} is a known reputable outlet (quick override).",
                "model_score": 92.0,
                "model_confidence": 88.0,
                "fact_check_score": 0.0,
                "source_score": 85.0,
                "source": hostname,
                "source_reputation_score": 90.0,
                "source_reputation": "high",
                "input_type": "url",
                "fetched_status": resp.status_code,
                "content_length": len(content),
                "text_excerpt": (text or "")[:400],
            }

    if not text or len(text) < 60:
        soup = BeautifulSoup(content or "", "html.parser")
        meta = soup.find("meta", property="og:description") or soup.find("meta", attrs={"name": "description"})
        if meta and meta.get("content"):
            text = meta.get("content")
        else:
            raise HTTPException(status_code=400, detail="No textual content extracted from URL (site may use dynamic loading)")

    result = await run_in_threadpool(quick_text_judgement, text)
    return {
        **result,
        "input_type": "url",
        "fetched_status": resp.status_code,
        "content_length": len(content),
        "text_excerpt": text[:400],
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)