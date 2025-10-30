import React, { useState } from "react";
import { Pie } from "react-chartjs-2";
import ResultCard from "../components/ResultCard";
import SampleModal from "../components/SampleModal";
import { Chart, ArcElement, Tooltip, Legend } from "chart.js";

Chart.register(ArcElement, Tooltip, Legend);

function normalizeRiskCounts(rawCounts = {}) {
  const counts = { Low: 0, Moderate: 0, High: 0 };

  const mapKey = (k) => {
    if (k === null || k === undefined) return null;
    const s = String(k).trim().toLowerCase();
    if (s === "0" || s === "low" || s.includes("low") || s.includes("low concern")) return "Low";
    if (s === "1" || s === "moderate" || s.includes("moderate") || s.includes("moderate concern") || s.includes("concern")) return "Moderate";
    if (s === "2" || s === "high" || s.includes("high") || s.includes("high-risk") || s.includes("high risk")) return "High";
    if (!isNaN(Number(s))) {
      const n = Number(s);
      if (n === 0) return "Low";
      if (n === 1) return "Moderate";
      if (n === 2) return "High";
    }
    return "Moderate";
  };

  Object.entries(rawCounts).forEach(([k, v]) => {
    const canonical = mapKey(k);
    if (canonical && typeof v === "number") counts[canonical] += v;
    else if (canonical && !isNaN(Number(v))) counts[canonical] += Number(v);
  });

  return counts;
}

export default function RiskResults() {
  const raw = sessionStorage.getItem("latestResult");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalSamples, setModalSamples] = useState([]);
  const [modalCategoryCount, setModalCategoryCount] = useState(null);
  const [modalTotalCount, setModalTotalCount] = useState(null);

  if (!raw) {
    return (
      <div className="container">
        <h2>Risk Results</h2>
        <p>No analysis found. Please run an analysis first.</p>
        <a href="/fetch" className="btn">Run Analysis</a>
      </div>
    );
  }

  const result = JSON.parse(raw);
  const rawCounts = result.counts_risk || {};
  const counts = normalizeRiskCounts(rawCounts);

  // prepare labels and chart
  const labels = ["Low", "Moderate", "High"];
  const values = labels.map((l) => counts[l] || 0);
  const colors = ["#27ae60", "#f39c12", "#c0392b"];
  const data = { labels, datasets: [{ data: values, backgroundColor: colors }] };

  // sample_rows from backend, fallback empty
  const allSamples = result.sample_rows || [];
  const totalPosts = Object.values(result.counts_risk || {}).reduce((a, b) => a + b, 0) || allSamples.length || 0;

  function openModalForCategory(category) {
    // filter sample rows for category (normalize keys)
    const filtered = allSamples.filter((s) => {
      const key = s.Risk_Level ?? s.risk_level ?? s.Risk ?? s.Risk_Adjusted ?? s.riskAdjusted ?? s.Risk_Level;
      if (!key) return false;
      const k = String(key).toLowerCase();
      if (category === "Low") return k.includes("low") || k === "0";
      if (category === "Moderate") return k.includes("moderate") || k.includes("concern") || k === "1";
      if (category === "High") return k.includes("high") || k.includes("suicid") || k === "2";
      return false;
    });
    setModalTitle(`${category} samples`);
    setModalSamples(filtered);
    // set counts for percentage
    setModalCategoryCount(counts[category] || filtered.length);
    setModalTotalCount(totalPosts);
    setModalOpen(true);
  }

  return (
    <div className="container results-page">
      <h2>Risk Distribution</h2>

      <div className="cards-row">
        <ResultCard title="Low" value={counts.Low} color={colors[0]} onClick={() => openModalForCategory("Low")} />
        <ResultCard title="Moderate" value={counts.Moderate} color={colors[1]} onClick={() => openModalForCategory("Moderate")} />
        <ResultCard title="High" value={counts.High} color={colors[2]} onClick={() => openModalForCategory("High")} />
      </div>

      <div className="chart-wrap" style={{ maxWidth: 720 }}>
        <Pie data={data} />
      </div>

      <SampleModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        samples={modalSamples}
        pageSize={10}
        totalCount={modalTotalCount}
        categoryCount={modalCategoryCount}
      />
    </div>
  );
}