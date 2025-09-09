
const API_BASE = import.meta.env?.VITE_API_BASE ?? "http://127.0.0.1:8000";

async function postJSON(path, payload) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}: ${await res.text()}`);
  return res.json();
}

export const analyzeText = (text) => postJSON("/analyze_text", { text });
export const analyzeUrl  = (url)  => postJSON("/analyze_url",  { url });