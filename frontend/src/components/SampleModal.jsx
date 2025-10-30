import React, { useState, useMemo } from "react";

/**
 * Props:
 * - open: bool
 * - onClose: func
 * - title: string
 * - samples: array of post objects (should contain Combined_Text, Title, URL, Upvotes, Comments, Timestamp, Sentiment, Risk_Level)
 * - pageSize: number (default 10)
 * - totalCount: total number of posts in the latest result (optional, for percentage)
 * - categoryCount: number of posts in this category (optional, for percentage)
 */
export default function SampleModal({ open, onClose, title, samples = [], pageSize = 10, totalCount = null, categoryCount = null }) {
  const [page, setPage] = useState(0);

  React.useEffect(() => {
    if (!open) setPage(0);
  }, [open]);

  const total = samples.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));

  const pageSamples = useMemo(() => {
    const start = page * pageSize;
    return samples.slice(start, start + pageSize);
  }, [page, pageSize, samples]);

  function downloadCSV() {
    if (!samples || !samples.length) return;
    const keys = ["ID", "Timestamp", "Title", "Combined_Text", "Upvotes", "Comments", "URL", "Sentiment", "Risk_Level"];
    const rows = samples.map((s) => keys.map((k) => {
      const v = s[k] === undefined ? (s[k.toLowerCase()] ?? "") : s[k];
      return `"${String(v).replace(/"/g, '""')}"`;
    }).join(","));
    const csv = [keys.join(","), ...rows].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.replace(/\s+/g, "_")}_samples.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function copyText(text) {
    if (!navigator.clipboard) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      return;
    }
    navigator.clipboard.writeText(text);
  }

  // compute percentage (if both provided)
  let percentageText = null;
  if (typeof totalCount === "number" && typeof categoryCount === "number" && totalCount > 0) {
    const pct = (categoryCount / totalCount) * 100;
    percentageText = `${pct.toFixed(1)}% of total (${categoryCount}/${totalCount})`;
  } else if (typeof categoryCount === "number") {
    percentageText = `${categoryCount} items`;
  }

  if (!open) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-header">
          <div>
            <h3 style={{ margin: 0 }}>{title}</h3>
            {percentageText && <div style={{ color: "#64748b", fontSize: 13, marginTop: 6 }}>{percentageText}</div>}
          </div>
          <div className="modal-actions">
            <button className="btn secondary" onClick={() => downloadCSV()}>Download CSV</button>
            <button className="btn" onClick={onClose}>Close</button>
          </div>
        </div>

        <div className="modal-body">
          <div className="modal-meta" style={{ marginBottom: 8 }}>
            <div><strong>Total samples shown:</strong> {total}</div>
            <div style={{ marginLeft: 12 }}><strong>Page:</strong> {page + 1} / {pages}</div>
          </div>

          <ul className="sample-list">
            {pageSamples.map((s, idx) => (
              <li key={idx} className="sample-item">
                <a className="sample-title" href={s.URL || s.url || "#"} target="_blank" rel="noreferrer">
                  {s.Title || s.title || `(Post ${s.ID || s.id || ""})`}
                </a>
                <div className="sample-meta">
                  <span>Upvotes: {s.Upvotes ?? s.upvotes ?? 0}</span>
                  <span>Comments: {s.Comments ?? s.comments ?? 0}</span>
                  <span>Sentiment: {s.Sentiment ?? s.sentiment ?? "N/A"}</span>
                  <span>Risk: {s.Risk_Level ?? s.risk_level ?? s.Risk ?? "N/A"}</span>
                </div>
                <div className="sample-text">{(s.Combined_Text ?? s.combined_text ?? "").slice(0, 700)}{(s.Combined_Text ?? s.combined_text ?? "").length > 700 ? "…" : ""}</div>
                <div className="sample-actions">
                  <button className="btn secondary" onClick={() => copyText(s.Combined_Text || s.combined_text || s.Title || "")}>Copy text</button>
                  <a className="btn" href={s.URL || s.url || "#"} target="_blank" rel="noreferrer">Open post</a>
                </div>
              </li>
            ))}
          </ul>

          <div className="modal-footer">
            <div className="pager">
              <button className="btn" onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0}>Prev</button>
              <button className="btn" onClick={() => setPage(Math.min(pages - 1, page + 1))} disabled={page >= pages - 1}>Next</button>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;z-index:1200}
        .modal{background:#fff;border-radius:10px;max-width:980px;width:92%;max-height:85vh;overflow:auto;padding:18px;box-shadow:0 20px 50px rgba(2,6,23,0.2)}
        .modal-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
        .modal-body{padding:6px 0}
        .modal-actions button{margin-left:8px}
        .sample-list{list-style:none;padding:0;margin:0}
        .sample-item{padding:12px;border-bottom:1px solid #f1f1f1}
        .sample-title{font-weight:700;color:#0f172a;text-decoration:none}
        .sample-meta{margin-top:6px;color:#64748b;display:flex;gap:12px;font-size:13px}
        .sample-text{margin-top:8px;color:#334155}
        .sample-actions{margin-top:8px;display:flex;gap:8px}
        .modal-footer{display:flex;justify-content:flex-end;padding-top:8px}
      `}</style>
    </div>
  );
}