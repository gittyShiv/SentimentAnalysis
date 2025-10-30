import React from "react";

export default function ResultCard({ title, value, color, onClick }) {
  return (
    <div
      className="result-card"
      style={{ borderColor: color || "#ccc", cursor: onClick ? "pointer" : "default" }}
      onClick={onClick}
      role={onClick ? "button" : "region"}
      tabIndex={onClick ? 0 : -1}
      onKeyDown={(e) => { if (onClick && (e.key === "Enter" || e.key === " ")) onClick(); }}
    >
      <div className="result-title">{title}</div>
      <div className="result-value" style={{ color: color || "#333" }}>{value}</div>
    </div>
  );
}