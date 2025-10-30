import React, { useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, Tooltip } from "react-leaflet";
import L from "leaflet";

// Inline SVG marker generator (returns a data URI) for a modern circular marker with count badge
function makeMarkerIcon(color = "#c0392b", count = null) {
  const badge = count !== null ? `<g transform="translate(22,2)"><circle cx="12" cy="12" r="12" fill="#111" /><text x="12" y="16" font-size="12" text-anchor="middle" fill="#fff" font-family="Inter, Arial">${count}</text></g>` : "";
  const svg = `
  <svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'>
    <defs><filter id="s" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#0b1722" flood-opacity="0.18"/></filter></defs>
    <g filter="url(#s)">
      <circle cx="24" cy="24" r="14" fill="${color}" />
      <circle cx="24" cy="18" r="6" fill="#fff" opacity="0.12"/>
      ${badge}
    </g>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// helper to create Leaflet icon
function makeIcon(color, count) {
  return new L.Icon({
    iconUrl: makeMarkerIcon(color, count),
    iconSize: [48, 48],
    iconAnchor: [24, 48],
    popupAnchor: [0, -44],
    tooltipAnchor: [0, -30],
    className: "custom-leaflet-icon"
  });
}

// Normalize top_locations shape and filter only HIGH risk
function topFiveHighRiskLocations(topLocations = []) {
  // Each location expected: { address, count, lat, lon, risk } or similar
  // Filter to only those that are tagged as high-risk OR were derived from high-risk posts
  const high = (topLocations || []).filter((t) => {
    // if location object carries source risk flag:
    if (t.risk && String(t.risk).toLowerCase().includes("high")) return true;
    // sometimes top_locations only include high-risk because backend filtered — accept them
    if (!t.risk && t.count) return true;
    return false;
  });

  // sort by mentions (count) descending and take top 5
  const sorted = high.slice().sort((a, b) => (b.count || 0) - (a.count || 0));
  return sorted.slice(0, 5);
}

export default function GeoResults() {
  const raw = sessionStorage.getItem("latestResult");
  if (!raw) {
    return (
      <div className="container">
        <h2>Top Risky Locations</h2>
        <p>No analysis found. Please run an analysis first.</p>
        <a href="/fetch" className="btn">Run Analysis</a>
      </div>
    );
  }
  const result = JSON.parse(raw);
  const allTop = result.top_locations || [];
  const top5 = topFiveHighRiskLocations(allTop);

  if (!top5.length) {
    return (
      <div className="container">
        <h2>Top 5 Risky Locations</h2>
        <p>No high-risk geolocations found in the latest result.</p>
        <a href="/fetch" className="btn">Run Analysis</a>
      </div>
    );
  }

  // center the map on the first location or global fallback
  const center = [top5[0].lat || top5[0].latitude || 0, top5[0].lon || top5[0].longitude || 0];

  // prepare nicer items for the list
  const listItems = top5.map((t, idx) => ({
    id: idx,
    title: t.address || t.display_name || t.name || `Location ${idx + 1}`,
    count: t.count || 0,
    lat: Number(t.lat || t.latitude || t.latlon?.lat || 0),
    lon: Number(t.lon || t.longitude || t.latlon?.lon || 0),
    samples: t.samples || t.sample_rows || []
  }));

  return (
    <div className="container geo-beauty">
      <h2>Top 5 Risky Locations</h2>
      <div className="geo-beauty-inner">
        <div className="geo-map">
          <MapContainer center={center} zoom={4} style={{ height: "520px", width: "100%" }} scrollWheelZoom={true}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {listItems.map((loc, i) => {
              // color by rank: 1 -> red, 2 -> orange, 3 -> amber, others -> greenish
              const color = i === 0 ? "#c0392b" : i === 1 ? "#d35400" : i === 2 ? "#f39c12" : "#27ae60";
              const icon = makeIcon(color, loc.count);
              return (
                <Marker key={i} position={[loc.lat, loc.lon]} icon={icon}>
                  <Tooltip direction="top" offset={[0, -18]} opacity={0.95}>
                    <div style={{ fontWeight: 800 }}>{loc.title}</div><div style={{ fontSize: 12 }}>{loc.count} mentions (high risk)</div>
                  </Tooltip>
                  <Popup>
                    <div style={{ minWidth: 260 }}>
                      <h4 style={{ margin: "0 0 6px 0" }}>{loc.title}</h4>
                      <div style={{ color: "#64748b", fontSize: 13, marginBottom: 8 }}>{loc.count} high-risk mentions</div>
                      {loc.samples && loc.samples.length > 0 && (
                        <div style={{ marginBottom: 8 }}>
                          <strong>Example:</strong>
                          <div style={{ fontSize: 14, color: "#0f172a", marginTop: 6 }}>
                            {String(loc.samples[0].Combined_Text || loc.samples[0].combined_text || loc.samples[0].Title || loc.samples[0].title || "").slice(0, 220)}{(loc.samples[0] && (loc.samples[0].Combined_Text || loc.samples[0].combined_text || loc.samples[0].Title || loc.samples[0].title) || "").length > 220 ? "…" : ""}
                          </div>
                        </div>
                      )}
                      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                        {loc.samples && loc.samples.length > 0 && (
                          <a className="btn small" href={loc.samples[0].URL || loc.samples[0].url || "#"} target="_blank" rel="noreferrer">Open post</a>
                        )}
                        <button
                          className="btn small ghost"
                          onClick={() => {
                            const text = loc.samples && loc.samples[0] ? (loc.samples[0].Combined_Text || loc.samples[0].combined_text || loc.samples[0].Title || "") : loc.title;
                            if (navigator.clipboard) navigator.clipboard.writeText(text);
                            else alert("Copied sample text to clipboard");
                          }}
                        >
                          Copy sample
                        </button>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>

        <aside className="geo-list">
          <div className="geo-list-card">
            {listItems.map((loc, i) => (
              <div key={i} className="geo-list-item">
                <div className="geo-rank">
                  <div className={`rank-badge r-${i + 1}`}>{i + 1}</div>
                </div>
                <div className="geo-meta">
                  <div className="geo-title">{loc.title}</div>
                  <div className="geo-sub">High-risk mentions: <strong>{loc.count}</strong></div>
                  <div className="geo-actions">
                    {loc.samples && loc.samples.length > 0 && (
                      <a className="btn small" href={loc.samples[0].URL || loc.samples[0].url || "#"} target="_blank" rel="noreferrer">Open sample</a>
                    )}
                    <button
                      className="btn small ghost"
                      onClick={() => {
                        const txt = loc.samples && loc.samples[0] ? (loc.samples[0].Combined_Text || loc.samples[0].combined_text || loc.samples[0].Title || "") : loc.title;
                        if (navigator.clipboard) navigator.clipboard.writeText(txt);
                        else alert("Copied sample text");
                      }}
                    >
                      Copy
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}