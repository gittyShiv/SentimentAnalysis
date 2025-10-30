import React from "react";

export default function LoadingProgress({ status, progress }) {
  return (
    <div className="loading-box">
      <div className="loading-info">
        <div className="spinner" aria-hidden="true" />
        <div>
          <div className="loading-status">{status}</div>
          <div className="loading-progress">{progress}%</div>
        </div>
      </div>
      <div className="progress-bar-wrap">
        <div className="progress-bar" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}