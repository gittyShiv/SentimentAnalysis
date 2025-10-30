import React from "react";
import { Link } from "react-router-dom";

/**
 * Scrollable, interactive landing page using the Reddit palette.
 * Images referenced (place in public/images/):
 * - hero-1.jpg         (large hero image)
 * - gauge.jpg          (gauge image)
 * - reddit-icon.png    (logo)
 * - chat-wall.jpg      (speech bubble background)
 *
 * This component is responsive and uses CSS animations defined in src/styles/theme.css.
 */
export default function Landing() {
  return (
    <div className="landing-page">
      {/* Hero section */}
      <section className="hero-section">
        <div className="hero-inner container">
          <div className="hero-left">
            <div className="kicker">Analyze · Visualize · Respond</div>
            <h1 className="hero-title">
              Reddit Sentiment & Risk
              <span className="accent-text"> Analysis</span>
            </h1>
            <p className="hero-sub">
              Detect sentiment and risk across Reddit communities. Identify high-risk signals, view location heatmaps, and export results — all in one interactive dashboard.
            </p>
            <div className="hero-ctas">
              <Link to="/fetch" className="btn primary large">Start Analysis</Link>
              <a href="#howitworks" className="btn secondary large">How it works</a>
            </div>
            <div className="trusted">
              <img src="/images/reddit-icon.png" alt="reddit" className="mini-logo" />
              <span>Powered by Reddit public data • VADER & DistilBERT</span>
            </div>
          </div>

          <div className="hero-right">
            <div className="hero-visual">
              <img src="/images/hero-1.jpg" alt="hero" className="hero-3d" />
              <div className="floating-emoji e1">😊</div>
              <div className="floating-emoji e2">😢</div>
              <div className="floating-emoji e3">😮</div>
            </div>
          </div>
        </div>
      </section>

      {/* Features / How it works */}
      <section className="how-section" id="howitworks">
        <div className="container how-inner">
          <h2 className="section-title">How it works</h2>
          <div className="how-grid">
            <div className="how-card">
              <div className="how-icon">1</div>
              <h3>Fetch posts</h3>
              <p>Pull posts from target subreddits using configurable keywords and filters.</p>
            </div>

            <div className="how-card">
              <div className="how-icon">2</div>
              <h3>Classify sentiment</h3>
              <p>We use VADER to surface Positive/Neutral/Negative sentiment quickly and reliably.</p>
            </div>

            <div className="how-card">
              <div className="how-icon">3</div>
              <h3>Predict risk</h3>
              <p>Our DistilBERT classifier labels Low, Moderate, and High risk and provides confidence scores.</p>
            </div>

            <div className="how-card">
              <div className="how-icon">4</div>
              <h3>Visualize & act</h3>
              <p>Interactive charts, map heatmaps for high-risk posts, and exportable CSV for further analysis.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Visual showcase */}
      <section className="showcase-section">
        <div className="container showcase-inner">
          <div className="show-left">
            <h2>Sentiment gauge & risk overview</h2>
            <p>Quickly understand the emotional state in communities and pinpoint posts that need attention.</p>
            <div className="show-visual">
              <img src="/images/gauge.jpg" alt="gauge" />
            </div>
          </div>
          <div className="show-right">
            <h2>Top risky geolocations</h2>
            <p>Extracted locations from high-risk posts and displayed on an interactive map — with caching to avoid rate limits.</p>
            <div className="show-visual small">
              <img src="/images/chat-wall.jpg" alt="chat" />
            </div>
          </div>
        </div>
      </section>

      {/* CTA strip */}
      <section className="cta-strip">
        <div className="container cta-inner">
          <div>
            <h3>Ready to analyze Reddit communities?</h3>
            <p>Start with a small sample to test the flow, then scale up as needed.</p>
          </div>
          <div>
            <Link to="/fetch" className="btn primary">Analyze Now</Link>
          </div>
        </div>
      </section>

      {/* Footer info */}
      <footer className="landing-footer">
        <div className="container footer-inner">
          <div className="footer-left">
            <img src="/images/reddit-icon.png" alt="logo" className="mini-logo" />
            <div className="footer-text">
              <strong>Reddit Risk Analyzer</strong>
              <div className="muted">Demo • Built with FastAPI & React • {new Date().getFullYear()}</div>
            </div>
          </div>

          <div className="footer-right">
            <a href="https://www.reddit.com" target="_blank" rel="noreferrer">Reddit</a>
            <a href="/risk">Risk Dashboard</a>
            <a href="/sentiment">Sentiment</a>
          </div>
        </div>
      </footer>
    </div>
  );
}