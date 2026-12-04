import { useState } from "react";
import { formatNumber } from "../../../shared/utils/reviewFormatting.js";

// Category selector shown on the overview map. Groups overlap: Bida Barangays
// is also counted under Confirmed or Unconfirmed.
export default function BarangayGroupPanel({ summaries, selectedId, onSelect }) {
  const [minimized, setMinimized] = useState(false);
  if (!summaries.length) return null;
  return <section className={`barangays-cluster-panel${minimized ? " barangays-cluster-panel--minimized" : ""}`} aria-label="Barangay groups">
    <header className="barangays-cluster-panel-head">
      <span className="barangays-cluster-panel-title">Groups</span>
      <span className="barangays-cluster-panel-total">{formatNumber(summaries.length)}</span>
      <button
        className="barangays-cluster-panel-toggle"
        type="button"
        aria-expanded={!minimized}
        aria-controls="barangays-group-panel-body"
        aria-label={minimized ? "Maximize group list" : "Minimize group list"}
        title={minimized ? "Maximize group list" : "Minimize group list"}
        onClick={() => setMinimized((current) => !current)}
      >{minimized ? "+" : "−"}</button>
    </header>
    <div className="barangays-cluster-panel-body" id="barangays-group-panel-body" hidden={minimized}>
      <div className="barangays-cluster-panel-items" role="group" aria-label="Select a barangay group">
        {summaries.map((summary) => {
          const active = summary.id === selectedId;
          return <button
            key={summary.id}
            type="button"
            className={`barangays-cluster-chip${active ? " barangays-cluster-chip--active" : ""}`}
            aria-pressed={active}
            style={{ "--cluster-color": summary.color }}
            title={`${summary.name} · ${formatNumber(summary.barangayCount)} barangays · ${formatNumber(summary.siteCount)} site records`}
            onClick={() => onSelect(summary.id)}
          >
            <i className="barangays-cluster-chip-dot" aria-hidden="true" />
            <span className="barangays-cluster-chip-name">{summary.name}</span>
            <span className="barangays-cluster-chip-count">{formatNumber(summary.barangayCount)}</span>
          </button>;
        })}
      </div>
      <p className="barangays-cluster-panel-note">Categories overlap: Bida Barangays also count under Confirmed or Unconfirmed.</p>
    </div>
  </section>;
}
