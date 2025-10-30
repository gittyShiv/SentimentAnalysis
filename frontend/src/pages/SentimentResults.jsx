import React, { useState } from "react";
import { Bar } from "react-chartjs-2";
import ResultCard from "../components/ResultCard";
import SampleModal from "../components/SampleModal";
import { Chart, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from "chart.js";

Chart.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend);

function normalizeSentimentCounts(rawCounts = {}) {
  // Ensure canonical categories: Positive, Neutral, Negative
  const counts = { Positive: 0, Neutral: 0, Negative: 0 };

  const mapKey = (k) => {
    if (k === null || k === undefined) return null;
    const s = String(k).trim().toLowerCase();
    if (s.includes("positive") || s === "pos" || s === "1") return "Positive";
    if (s.includes("neutral") || s === "neu" || s === "0") return "Neutral";
    if (s.includes("negative") || s === "neg" || s === "-1") return "Negative";
    // fallback numeric
    if (!isNaN(Number(s))) {
      const n = Number(s);
      if (n > 0) return "Positive";
      if (n === 0) return "Neutral";
      if (n < 0) return "Negative";
    }
    // fallback: treat as Neutral
    return "Neutral";
  };

  Object.entries(rawCounts).forEach(([k, v]) => {
    const canonical = mapKey(k);
    if (canonical && typeof v === "number") counts[canonical] += v;
    else if (canonical && !isNaN(Number(v))) counts[canonical] += Number(v);
  });

  return counts;
}

export default function SentimentResults() {
  const raw = sessionStorage.getItem("latestResult");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalSamples, setModalSamples] = useState([]);
  const [modalCategoryCount, setModalCategoryCount] = useState(null);
  const [modalTotalCount, setModalTotalCount] = useState(null);

  if (!raw) {
    return (
      <div className="container">
        <h2>Sentiment Results</h2>
        <p>No analysis found. Please run an analysis first.</p>
        <a href="/fetch" className="btn">Run Analysis</a>
      </div>
    );
  }

  const result = JSON.parse(raw);
  const rawCounts = result.counts_sentiment || {};
  const counts = normalizeSentimentCounts(rawCounts);

  const labels = ["Positive", "Neutral", "Negative"];
  const values = labels.map((l) => counts[l] || 0);

  const data = {
    labels,
    datasets: [
      {
        label: "Posts",
        data: values,
        backgroundColor: labels.map(l =>
          l === "Positive" ? "#2ecc71" :
          l === "Negative" ? "#e74c3c" : "#95a5a6"
        )
      }
    ]
  };

  // sample_rows from backend
  const allSamples = result.sample_rows || [];
  const totalPosts = Object.values(result.counts_sentiment || {}).reduce((a, b) => a + b, 0) || allSamples.length || 0;

  function openModalForSentiment(category) {
    // filter sample rows for sentiment (common field names: Sentiment or sentiment)
    const filtered = allSamples.filter((s) => {
      const key = s.Sentiment ?? s.sentiment ?? s.sentiment_label ?? s.SentimentLabel;
      if (!key) return false;
      const k = String(key).toLowerCase();
      if (category === "Positive") return k.includes("positive") || k === "pos" || k === "1";
      if (category === "Neutral") return k.includes("neutral") || k === "neu" || k === "0";
      if (category === "Negative") return k.includes("negative") || k === "neg" || k === "-1";
      return false;
    });
    setModalTitle(`${category} samples`);
    setModalSamples(filtered);
    setModalCategoryCount(counts[category] || filtered.length);
    setModalTotalCount(totalPosts);
    setModalOpen(true);
  }

  return (
    <div className="container results-page">
      <h2>Sentiment Distribution</h2>

      <div className="cards-row">
        <ResultCard title="Positive" value={counts.Positive} color="#2ecc71" onClick={() => openModalForSentiment("Positive")} />
        <ResultCard title="Neutral" value={counts.Neutral} color="#95a5a6" onClick={() => openModalForSentiment("Neutral")} />
        <ResultCard title="Negative" value={counts.Negative} color="#e74c3c" onClick={() => openModalForSentiment("Negative")} />
      </div>

      <div className="chart-wrap">
        <Bar data={data} />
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