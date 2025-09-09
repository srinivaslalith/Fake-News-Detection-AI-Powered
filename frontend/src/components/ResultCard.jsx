// src/components/ResultCard.jsx
export default function ResultCard({ title, data, error, loading }) {
  if (loading) return <div className="p-4 rounded-lg bg-gray-50">Analyzing…</div>;
  if (error)   return <div className="p-4 rounded-lg bg-red-50 text-red-700">Error: {String(error)}</div>;
  if (!data)   return null;

  const fc = Array.isArray(data.fact_check) ? data.fact_check : [];

  return (
    <div className="mt-6 p-5 rounded-xl border bg-white shadow-sm max-w-2xl">
      {title && <h3 className="text-lg font-semibold mb-4">{title}</h3>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Label"                 value={data.label} />
        <Field label="Credibility score"     value={fmtPct(data.credibility_score)} />
        <Field label="Model confidence"      value={fmtPct(data.model_confidence)} />
        <Field label="Source"                value={data.source ?? "—"} />
        <Field label="Source reputation"     value={fmtPct(data.source_reputation)} />
      </div>

      {data.breakdown && (
        <>
          <Section title="Score Breakdown" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Model score"     value={fmtPct(data.breakdown.model_score)} />
            <Field label="Fact-check score" value={fmtPct(data.breakdown.factcheck_score)} />
            <Field label="Source score"     value={fmtPct(data.breakdown.source_score)} />
          </div>
        </>
      )}

      {!!fc.length && (
        <>
          <Section title="Fact Check" />
          <ul className="list-disc pl-6 space-y-1">
            {fc.map((f, i) => (
              <li key={i}>
                <span className="font-medium">{f.verdict || "Result"}:</span>{" "}
                {f.claim || "—"} {f.publisher ? `— ${f.publisher}` : ""} {f.url ? (<a className="text-blue-600 underline" href={f.url} target="_blank" rel="noreferrer">link</a>) : null}
              </li>
            ))}
          </ul>
        </>
      )}

      {Array.isArray(data.highlights) && data.highlights.length > 0 && (
        <>
          <Section title="Suspicious Highlights" />
          <ul className="list-disc pl-6 space-y-1">
            {data.highlights.slice(0, 5).map((h, i) => (
              <li key={i}>
                {h.sentence || "—"}{" "}
                {typeof h.suspicion_score === "number" && (
                  <span className="text-sm text-gray-500">
                    ({fmtPct(h.suspicion_score)} suspicious)
                  </span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div className="rounded-lg bg-gray-50 p-3">
      <div className="text-xs uppercase tracking-wide text-gray-500">{label}</div>
      <div className="text-sm mt-0.5">{value ?? "—"}</div>
    </div>
  );
}

function Section({ title }) {
  return <div className="mt-5 mb-2 text-sm font-semibold text-gray-700">{title}</div>;
}

function fmtPct(v) {
  if (v == null) return "—";
  // If your backend returns 0–1 for scores, multiply by 100. If it already returns 0–100, keep as-is.
  const n = Number(v);
  const val = n <= 1 ? n * 100 : n;
  return `${val.toFixed(1)}%`;
}