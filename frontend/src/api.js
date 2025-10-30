import axios from "axios";

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:8000/api";

export async function startAnalysis(n_posts, subreddits = null, keywords = null) {
  const payload = { n_posts, subreddits, keywords };
  const resp = await axios.post(`${API_BASE}/start-analysis`, payload);
  return resp.data; // { job_id }
}

export async function getStatus(job_id) {
  const resp = await axios.get(`${API_BASE}/status/${job_id}`);
  return resp.data;
}

export async function getResults(job_id) {
  const resp = await axios.get(`${API_BASE}/results/${job_id}`);
  return resp.data;
}