import React, { useState } from "react";
import { startAnalysis, getStatus, getResults } from "../api";
import LoadingProgress from "../components/LoadingProgress";

export default function FetchForm() {
  const [nPosts, setNPosts] = useState(300);
  const [subreddits, setSubreddits] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [status, setStatus] = useState("");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  const minPosts = 5;
  const maxPosts = 5000;

  function validate() {
    setError(null);
    if (!Number.isInteger(Number(nPosts)) || Number(nPosts) < minPosts) {
      setError(`Please enter a whole number ≥ ${minPosts}.`);
      return false;
    }
    if (Number(nPosts) > maxPosts) {
      setError(`Please choose ≤ ${maxPosts} posts for a single run.`);
      return false;
    }
    // optional subreddit basic validation (no spaces, allow commas)
    if (subreddits && /[^a-zA-Z0-9_,\s-]/.test(subreddits)) {
      setError("Subreddit names can only include letters, numbers, hyphens and commas.");
      return false;
    }
    return true;
  }

  async function handleStart() {
    if (!validate()) return;
    setIsRunning(true);
    setStatus("Starting job...");
    setProgress(2);
    setError(null);
    try {
      const subs = subreddits ? subreddits.split(",").map((s) => s.trim()).filter(Boolean) : null;
      const { job_id } = await startAnalysis(Number(nPosts), subs);
      setStatus("Job queued");
      setProgress(6);

      // poll loop
      let finished = false;
      while (!finished) {
        const stat = await getStatus(job_id);
        setStatus(stat.status);
        setProgress(stat.progress || 0);

        if (stat.status === "completed") {
          finished = true;
          const res = await getResults(job_id);
          sessionStorage.setItem("latestResult", JSON.stringify(res));
          sessionStorage.setItem("latestJobId", job_id);
          setStatus("Completed");
          setProgress(100);
          // navigate to sentiment results for quick feedback
          window.location.href = "/sentiment";
        } else if (stat.status === "failed") {
          finished = true;
          setStatus("Failed");
          setError("Analysis failed: " + (stat.error || "unknown error"));
        } else {
          // step animation
          await new Promise((r) => setTimeout(r, 1500));
        }
      }
    } catch (err) {
      console.error(err);
      setError(err.message || String(err));
      setStatus("Error");
    } finally {
      setIsRunning(false);
    }
  }

  // quick preview: small explanation of what will run
  function renderPreview() {
    const subsList = subreddits ? subreddits.split(",").map(s => s.trim()).filter(Boolean) : ["All tracked subreddits"];
    return (
      <div className="preview">
        <div className="preview-row"><strong>Posts:</strong> {nPosts}</div>
        <div className="preview-row"><strong>Subreddits:</strong> {subsList.join(", ")}</div>
        <div className="preview-row muted">Expected runtime depends on model loading and network; try with small n (20) first.</div>
      </div>
    );
  }

  return (
    <section className="fetch-page container">
      <div className="fetch-grid">
        <div className="fetch-card">
          <h2>Fetch Reddit Posts & Analyze</h2>
          <p className="muted">Enter how many posts to analyze and optional subreddit list. Results include sentiment, risk and top geolocations.</p>

          <label className="field-label">Number of posts</label>
          <div className="number-input">
            <input
              type="number"
              min={minPosts}
              max={maxPosts}
              value={nPosts}
              onChange={(e) => setNPosts(Number(e.target.value))}
              disabled={isRunning}
            />
            <div className="input-hint">Min {minPosts} • Max {maxPosts}</div>
          </div>

          <label className="field-label">Subreddits (comma-separated, optional)</label>
          <input
            type="text"
            value={subreddits}
            onChange={(e) => setSubreddits(e.target.value)}
            placeholder="e.g., depression, suicidewatch"
            disabled={isRunning}
          />

          <div className="actions-row">
            <button className="btn primary large" onClick={handleStart} disabled={isRunning}>Analyze</button>
            <button
              className="btn ghost"
              onClick={() => { setShowPreview(!showPreview); }}
            >
              {showPreview ? "Hide preview" : "Show preview"}
            </button>
          </div>

          {showPreview && renderPreview()}

          {isRunning && <LoadingProgress status={status} progress={progress} />}

          {error && <div className="error-msg">{error}</div>}

          <div className="tip muted">
            Tip: Start with a small number (e.g., 20) to verify results quickly.
          </div>
        </div>

        <aside className="fetch-side">
          <div className="side-card">
            <h3>Why this matters</h3>
            <p className="muted">Early detection of high-risk language helps prioritize interventions and deeper review. Use exported CSVs to share with teams or researchers.</p>
            <ul className="side-list">
              <li><strong>Fast</strong> — small samples return quickly for validation</li>
              <li><strong>Safe</strong> — we don't store model weights in the client</li>
              <li><strong>Exportable</strong> — download results as CSV from results pages</li>
            </ul>

            <div className="side-stats">
              <div>
                <div className="stat-num">DistilBERT</div>
                <div className="stat-label muted">Model</div>
              </div>
              <div>
                <div className="stat-num">VADER</div>
                <div className="stat-label muted">Sentiment</div>
              </div>
            </div>
          </div>

          <div className="side-card small-note">
            <h4>Quick checks</h4>
            <ol className="muted">
              <li>Ensure backend is running at <code>http://localhost:8000</code></li>
              <li>Set Reddit credentials in backend environment</li>
              <li>Use small n for quick iteration</li>
            </ol>
          </div>
        </aside>
      </div>
    </section>
  );
}