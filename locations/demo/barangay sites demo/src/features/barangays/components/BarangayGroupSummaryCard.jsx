import { useState } from "react";
import { formatNumber } from "../../../shared/utils/reviewFormatting.js";

// Summary card for the selected overview-map group. Bida Barangays is split by
// confirmation status; Confirmed and Unconfirmed are already single-status.
export default function BarangayGroupSummaryCard({ summary, visibleIds, onSelectBarangay, onClose }) {
  const [expanded, setExpanded] = useState(true);
  if (!summary) return null;
  const visible = visibleIds ? summary.barangays.filter((barangay) => visibleIds.has(barangay.id)) : summary.barangays;
  const hiddenCount = summary.barangays.length - visible.length;
  const statuses = summary.id === "bida" ? [true, false] : [summary.id === "confirmed"];
  return <article className={`barangays-cluster-card${expanded ? "" : " barangays-cluster-card--minimized"}`} aria-labelledby="group-card-title">
    <div className="barangays-cluster-card-controls">
      <button
        className="barangays-cluster-card-control"
        type="button"
        aria-expanded={expanded}
        aria-controls="group-card-body"
        aria-label={expanded ? "Minimize group details" : "Maximize group details"}
        title={expanded ? "Minimize group details" : "Maximize group details"}
        onClick={() => setExpanded((current) => !current)}
      >{expanded ? "−" : "+"}</button>
      <button className="barangays-cluster-card-control barangays-cluster-card-close" type="button" aria-label="Close group summary" title="Close group summary" onClick={onClose}>×</button>
    </div>
    <header className="barangays-cluster-card-head">
      <span className="barangays-cluster-card-swatch" style={{ background: summary.color }} aria-hidden="true" />
      <div>
        <p className="eyebrow">Barangay group</p>
        <h2 id="group-card-title">{summary.name}</h2>
      </div>
    </header>
    <p className="barangays-cluster-card-total"><strong>{formatNumber(summary.siteCount)}</strong><span>total site records</span></p>
    <div className="barangays-cluster-card-body" id="group-card-body" hidden={!expanded}>
      <dl className="barangays-cluster-card-stats">
        <div><dt>Barangays</dt><dd>{formatNumber(summary.barangayCount)}</dd></div>
        <div><dt>Mapped sites</dt><dd>{formatNumber(summary.mappedCount)}</dd></div>
        <div><dt>Confirmed</dt><dd>{formatNumber(summary.confirmedCount)}</dd></div>
      </dl>
      <p className="barangays-cluster-card-location">{hiddenCount > 0 ? `${formatNumber(visible.length)} of ${formatNumber(summary.barangayCount)} barangays shown; the rest are hidden by the current search or type filter.` : "Barangays in this group, with the site records saved in the active JSON."}</p>
      {statuses.map((confirmed) => {
        const group = visible.filter((barangay) => Boolean(barangay.confirmed) === confirmed);
        if (group.length === 0) return null;
        return <section className="barangays-cluster-card-group" key={String(confirmed)}>
          <h3>{summary.id === "bida" ? (confirmed ? "Confirmed" : "Needs confirmation") : "Barangays"} ({formatNumber(group.length)})</h3>
          <ul className="barangays-cluster-card-list">
            {group.map((barangay) => <li key={barangay.id}>
              <button type="button" onClick={() => onSelectBarangay(barangay.id)}>
                <span className="barangays-cluster-card-name"><strong>{barangay.name}</strong></span>
                <span className="barangays-cluster-card-sites">{formatNumber(barangay.pins.length)}<small>sites</small></span>
              </button>
            </li>)}
          </ul>
        </section>;
      })}
    </div>
  </article>;
}
