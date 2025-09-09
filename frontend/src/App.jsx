// src/App.jsx
import { useState } from "react";
import { analyzeText, analyzeUrl } from "./api";

// Small badge
function Badge({ children, tone = "neutral" }) {
  const map = {
    neutral: "#6b7280",
    good: "#16a34a",
    warn: "#ca8a04",
    bad: "#dc2626",
    info: "#2563eb",
  };
  return (
    <span
      style={{
        display: "inline-block",
        padding: "4px 10px",
        borderRadius: 999,
        background: "#fff",
        color: map[tone] || map.neutral,
        border: `1px solid ${map[tone] || map.neutral}`,
        fontSize: 12,
        fontWeight: 600,
        letterSpacing: 0.2,
      }}
    >
      {children}
    </span>
  );
}

// One metric row
function Metric({ label, value }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "200px 1fr", gap: 12 }}>
      <div style={{ color: "#475569", fontWeight: 600 }}>{label}</div>
      <div style={{ color: "#0f172a" }}>{value ?? "—"}</div>
    </div>
  );
}

// A pretty card for results
function ResultPanel({ title, result, loading, error }) {
  const labelTone =
    result?.label?.toLowerCase() === "real"
      ? "good"
      : result?.label?.toLowerCase() === "fake"
      ? "bad"
      : "info";

  return (
    <div
      style={{
        background: "rgba(255,255,255,0.9)",
        borderRadius: 16,
        padding: 20,
        boxShadow: "0 10px 25px rgba(0,0,0,0.08)",
        border: "1px solid rgba(15,23,42,0.06)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontSize: 18, color: "#0f172a" }}>{title}</h3>
        {result?.label && <Badge tone={labelTone}>{result.label}</Badge>}
        {loading && <Badge tone="info">Analyzing…</Badge>}
        {error && <Badge tone="bad">Error</Badge>}
      </div>

      {error && (
        <div
          style={{
            background: "#fff1f2",
            border: "1px solid #fecdd3",
            color: "#9f1239",
            padding: "10px 12px",
            borderRadius: 10,
            marginBottom: 12,
            fontSize: 14,
          }}
        >
          {String(error)}
        </div>
      )}

      {!loading && result && (
        <div style={{ display: "grid", gap: 10 }}>
          <Metric label="Label" value={result.label} />
          <Metric label="Credibility score" value={`${(result.credibility_score ?? 0).toFixed(1)}%`} />
          <Metric label="Model confidence" value={`${(result.model_confidence ?? 0 * 100).toFixed(1)}%`} />
          <Metric label="Source" value={result.source || "—"} />
          <Metric label="Source reputation" value={result.source_reputation != null ? `${(result.source_reputation * 100).toFixed(1)}%` : "—"} />
          <div style={{ marginTop: 8, color: "#475569", fontWeight: 700 }}>Score Breakdown</div>
          <Metric label="Model score" value={`${(result.breakdown?.model_score ?? 0).toFixed(1)}%`} />
          <Metric label="Fact-check score" value={`${(result.breakdown?.factcheck_score ?? 0).toFixed(1)}%`} />
          <Metric label="Source score" value={`${(result.breakdown?.source_score ?? 0).toFixed(1)}%`} />
          {Array.isArray(result.fact_check) && result.fact_check.length > 0 && (
            <>
              <div style={{ marginTop: 8, color: "#475569", fontWeight: 700 }}>Fact check</div>
              <ul style={{ margin: 0, paddingLeft: 18, color: "#0f172a" }}>
                {result.fact_check.map((fc, i) => (
                  <li key={i} style={{ marginBottom: 4 }}>
                    <span style={{ fontWeight: 600 }}>{fc.publisher || "Evidence"}</span>
                    {fc.verdict ? ` — ${fc.verdict}` : ""}
                    {fc.url ? (
                      <>
                        {" "}
                        —{" "}
                        <a href={fc.url} target="_blank" rel="noreferrer" style={{ color: "#2563eb" }}>
                          link
                        </a>
                      </>
                    ) : null}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {!loading && !error && !result && (
        <div style={{ color: "#64748b", fontSize: 14 }}>Result will appear here.</div>
      )}
    </div>
  );
}

export default function App() {
  const [text, setText] = useState(
    "The Federal Reserve announced it will maintain interest rates following a two-day meeting."
  );
  const [url, setUrl] = useState("https://www.reuters.com/world/");
  const [resultText, setResultText] = useState(null);
  const [resultUrl, setResultUrl] = useState(null);
  const [loadingText, setLoadingText] = useState(false);
  const [loadingUrl, setLoadingUrl] = useState(false);
  const [errorText, setErrorText] = useState(null);
  const [errorUrl, setErrorUrl] = useState(null);

  async function onAnalyzeText(e) {
    e.preventDefault();
    setErrorText(null);
    setLoadingText(true);
    setResultText(null);
    try {
      const data = await analyzeText(text.trim());
      setResultText(data);
    } catch (err) {
      setErrorText(err?.message || String(err));
    } finally {
      setLoadingText(false);
    }
  }

  async function onAnalyzeUrl(e) {
    e.preventDefault();
    setErrorUrl(null);
    setLoadingUrl(true);
    setResultUrl(null);
    try {
      const data = await analyzeUrl(url.trim());
      setResultUrl(data);
    } catch (err) {
      setErrorUrl(err?.message || String(err));
    } finally {
      setLoadingUrl(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100vw",
        // Sky-blue gradient background
        background:
          "linear-gradient(180deg, rgba(186,230,253,0.9) 0%, rgba(191,219,254,0.9) 50%, rgba(219,234,254,0.9) 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
    >
      <div
        style={{
          width: "96vw",        // fill almost full width
          minHeight: "90vh",    // tall main area
          background: "rgba(255,255,255,0.65)",
          borderRadius: 24,
          boxShadow: "0 20px 50px rgba(2,6,23,0.15)",
          border: "1px solid rgba(2,6,23,0.06)",
          backdropFilter: "blur(6px)",
          padding: 28,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: 16,
            marginBottom: 24,
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 28, color: "#0f172a", letterSpacing: 0.2 }}>
              📰 AI-Powered Fake News Detector
            </h1>
            <p style={{ margin: "6px 0 0", color: "#334155" }}>
              FastAPI + React prototype — paste text or a URL and get instant credibility insights.
            </p>
          </div>
          <Badge tone="info">API: {import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000"}</Badge>
        </div>

        {/* Two columns: inputs on the left; results on the right */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 24,
            flex: 1,
          }}
        >
          {/* Left: forms */}
          <div style={{ display: "grid", gap: 18, alignContent: "start" }}>
            {/* Analyze Text */}
            <form
              onSubmit={onAnalyzeText}
              style={{
                background: "rgba(255,255,255,0.92)",
                borderRadius: 16,
                padding: 20,
                boxShadow: "0 10px 25px rgba(0,0,0,0.08)",
                border: "1px solid rgba(15,23,42,0.06)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <h3 style={{ margin: 0, color: "#0f172a" }}>Analyze Text</h3>
                <Badge>Text</Badge>
              </div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={6}
                placeholder="Paste article text here…"
                style={{
                  width: "100%",
                  resize: "vertical",
                  padding: 14,
                  borderRadius: 12,
                  border: "1px solid rgba(2,6,23,0.12)",
                  outline: "none",
                  fontSize: 14,
                  color: "#0f172a",
                  background: "#ffffff",
                }}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
                <button
                  type="submit"
                  disabled={loadingText}
                  style={{
                    background: "#3b82f6",
                    color: "white",
                    border: "none",
                    padding: "10px 16px",
                    borderRadius: 10,
                    fontWeight: 700,
                    cursor: "pointer",
                    opacity: loadingText ? 0.7 : 1,
                  }}
                >
                  {loadingText ? "Analyzing…" : "Analyze Text"}
                </button>
              </div>
            </form>

            {/* Analyze URL */}
            <form
              onSubmit={onAnalyzeUrl}
              style={{
                background: "rgba(255,255,255,0.92)",
                borderRadius: 16,
                padding: 20,
                boxShadow: "0 10px 25px rgba(0,0,0,0.08)",
                border: "1px solid rgba(15,23,42,0.06)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                <h3 style={{ margin: 0, color: "#0f172a" }}>Analyze URL</h3>
                <Badge>URL</Badge>
              </div>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/article"
                style={{
                  width: "100%",
                  padding: 12,
                  borderRadius: 12,
                  border: "1px solid rgba(2,6,23,0.12)",
                  outline: "none",
                  fontSize: 14,
                  color: "#0f172a",
                  background: "#ffffff",
                }}
              />
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
                <button
                  type="submit"
                  disabled={loadingUrl}
                  style={{
                    background: "#15803d",
                    color: "white",
                    border: "none",
                    padding: "10px 16px",
                    borderRadius: 10,
                    fontWeight: 700,
                    cursor: "pointer",
                    opacity: loadingUrl ? 0.7 : 1,
                  }}
                >
                  {loadingUrl ? "Analyzing…" : "Analyze URL"}
                </button>
              </div>
            </form>
          </div>

          {/* Right: results (two stacked cards) */}
          <div style={{ display: "grid", gap: 18, alignContent: "start" }}>
            <ResultPanel title="Result (Text)" result={resultText} loading={loadingText} error={errorText} />
            <ResultPanel title="Result (URL)" result={resultUrl} loading={loadingUrl} error={errorUrl} />
          </div>
        </div>

        {/* Footer */}
        <div style={{ textAlign: "center", marginTop: 18, color: "#64748b", fontSize: 12 }}>
          Tip: set <code>VITE_API_BASE</code> in <code>.env</code> (e.g. <code>http://127.0.0.1:8000</code>) and restart
          <code> npm run dev</code>.
        </div>
      </div>
    </div>
  );
}