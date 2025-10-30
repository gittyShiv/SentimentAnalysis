import React from "react";
import { NavLink } from "react-router-dom";

export default function Header() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <div className="brand">
          <img src="/images/reddit-icon.png" alt="logo" className="logo" />
          <NavLink to="/" className="site-title">Reddit Risk Analyzer</NavLink>
        </div>
        <nav className="main-nav">
          <NavLink
            to="/fetch"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            Analyze
          </NavLink>
          <NavLink
            to="/sentiment"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            Sentiment
          </NavLink>
          <NavLink
            to="/risk"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            Risk
          </NavLink>
          <NavLink
            to="/geo"
            className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
          >
            Top Locations
          </NavLink>
        </nav>
      </div>
    </header>
  );
}