import { downloadBlob } from "../../../shared/utils/downloadBlob.js";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { confirmedGeoJson, confirmedReport, detailColumns, summaryColumns } from "../confirmedReport.js";
import { downloadConfirmedWorkbook } from "../confirmedWorkbook.js";
import { DashboardDetailPage } from "./DashboardDetailPage.jsx";
import { ConfirmedReportEditor } from "./ConfirmedReportEditor.jsx";
import { ConfirmedReportFilters } from "./ConfirmedReportFilters.jsx";
import { GeoJsonExportPreview } from "./GeoJsonExportPreview.jsx";

function ConfirmedReport({ report, selected, onSelect, onOpenMap, canEdit, commitPinDraft, commitLineDraft }) {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [geoJsonPreview, setGeoJsonPreview] = useState(null);
  const exportMenu = useRef(null);
  const tableRegion = useRef(null);
  const summaryPosition = useRef(null);
  const menu = useRef(null);
  const menuTarget = useRef(null);
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [firingLine, setFiringLine] = useState("all");

  const visibleReport = useMemo(() => {
    const term = search.trim().toLowerCase();
    return report.filter(({ barangay }) => {
      if (term && !barangay.name.toLowerCase().includes(term)) return false;
      const hasFiringLines = barangay.firingLines.length > 0;
      if (firingLine === "with" && !hasFiringLines) return false;
      if (firingLine === "without" && hasFiringLines) return false;
      return true;
    });
  }, [report, search, firingLine]);

  function openEditMenu(event, target) {
    event.preventDefault();
    const popover = menu.current;
    const trigger = event.currentTarget.querySelector("button");
    popover.hidePopover();
    menuTarget.current = { target, trigger };
    trigger.focus({ preventScroll: true });
    popover.showPopover();
    const { width, height } = popover.getBoundingClientRect();
    const rowBounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX || rowBounds.left;
    const y = event.clientY || rowBounds.top;
    popover.style.left = `${Math.max(0, Math.min(x, document.documentElement.clientWidth - width))}px`;
    popover.style.top = `${Math.max(0, Math.min(y, window.innerHeight - height))}px`;
    popover.querySelector("button").focus({ preventScroll: true });
  }

  function openEditor(target, trigger) {
    menu.current.hidePopover();
    trigger.focus({ preventScroll: true });
    if (!canEdit(selected.barangay, target)) return;
    setEditing({ ...target, trigger });
  }

  function closeEditor() {
    const trigger = editing.trigger;
    setEditing(null);
    requestAnimationFrame(() => {
      (trigger.isConnected ? trigger : tableRegion.current)?.focus({ preventScroll: true });
    });
  }

  function openDetails(id) {
    summaryPosition.current = {
      pageTop: window.scrollY,
      tableTop: tableRegion.current.scrollTop,
      tableLeft: tableRegion.current.scrollLeft,
    };
    onSelect(id);
  }

  useLayoutEffect(() => {
    if (selected || !summaryPosition.current || !tableRegion.current) return;
    const { pageTop, tableTop, tableLeft } = summaryPosition.current;
    tableRegion.current.scrollTo({ top: tableTop, left: tableLeft, behavior: "instant" });
    window.scrollTo({ top: pageTop, behavior: "instant" });
    summaryPosition.current = null;
  }, [selected]);

  async function exportAll() {
    exportMenu.current.open = false;
    setExporting(true);
    setError("");
    try {
      await downloadConfirmedWorkbook(report);
    } catch {
      setError("The workbook could not be downloaded. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  function exportGeoJson() {
    exportMenu.current.open = false;
    setError("");
    try {
      const geoJson = confirmedGeoJson(report);
      setGeoJsonPreview({ text: JSON.stringify(geoJson, null, 2), count: geoJson.features.length });
    } catch {
      setError("The GeoJSON preview could not be prepared. Please try again.");
    }
  }

  function downloadGeoJson() {
    setError("");
    try {
      const blob = new Blob([geoJsonPreview.text], { type: "application/geo+json" });
      downloadBlob(blob, "confirmed-barangays.geojson");
      setGeoJsonPreview(null);
    } catch {
      setError("The GeoJSON file could not be downloaded. Please try again.");
    }
  }

  const columns = selected ? detailColumns : summaryColumns;
  const rows = selected ? selected.details : visibleReport.map(({ summary }) => summary);
  const emptyMessage = selected
    ? "No pick-up points or firing lines recorded."
    : report.length
      ? "No confirmed barangays match your search or filter."
      : "No barangays have been confirmed yet.";

  return (
    <>
      <div className="confirmed-report">
        <div className={selected ? "confirmed-report-actions" : "confirmed-report-actions confirmed-report-toolbar"}>
          {selected ? <>
            <button type="button" onClick={() => onSelect(null)}>‹ Back to Summary</button>
            <button type="button" onClick={() => onOpenMap(selected.barangay)}>Open Map</button>
          </> : <>
            <ConfirmedReportFilters
              search={search}
              onSearchChange={setSearch}
              firingLine={firingLine}
              onFiringLineChange={setFiringLine}
            />
            <details className="confirmed-report-export-menu" ref={exportMenu}>
              <summary>Export as</summary>
              <div className="confirmed-report-export-options" role="group" aria-label="Confirmed report export options">
              <button type="button" onClick={exportAll} disabled={exporting || !report.length}>
                {exporting ? "Preparing workbook…" : "Export all (.xlsx)"}
              </button>
              <button type="button" onClick={exportGeoJson} disabled={!report.length}>
                Export GeoJSON
              </button>
              </div>
            </details>
          </>}
        </div>
        {error && <p role="alert">{error}</p>}
        {rows.length ? (
          <div ref={tableRegion} className="confirmed-report-scroll" tabIndex={0} role="region" aria-label={selected ? "Barangay breakdown table" : "Confirmed summary table"}>
            <table>
              <thead><tr>{columns.map((column) => (
                <th key={column} scope="col" aria-sort={column === "Last Updated" ? "descending" : undefined}>{column}</th>
              ))}</tr></thead>
              <tbody>{rows.map(([name, ...values], index) => {
                const target = selected?.detailTargets[index];
                function activate(event) {
                  if (target) openEditor(target, event.currentTarget.closest("tr").querySelector("button"));
                  else openDetails(visibleReport[index].barangay.id);
                }
                return (
                  <tr key={target ? `${target.kind}:${target.item.id}` : visibleReport[index].barangay.id}
                    onClick={activate}
                    onContextMenu={target ? (event) => openEditMenu(event, target) : undefined}>
                    <th scope="row">
                      <button type="button" aria-label={target ? `Edit ${name}` : undefined} onClick={(event) => {
                        event.stopPropagation();
                        activate(event);
                      }}>{target ? name : `${name} ›`}</button>
                    </th>
                    {values.map((value, column) => <td key={columns[column + 1]}>{value === "" ? "—" : value}</td>)}
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        ) : <p className="kpi-detail-empty">{emptyMessage}</p>}
        <div className="confirmed-report-edit-menu" ref={menu} popover="auto">
          <button type="button" onClick={() => {
            const { target, trigger } = menuTarget.current;
            openEditor(target, trigger);
          }}>Edit</button>
        </div>
      </div>
      {editing && selected && <ConfirmedReportEditor
        barangay={selected.barangay}
        target={editing}
        onClose={closeEditor}
        commitPinDraft={commitPinDraft}
        commitLineDraft={commitLineDraft}
      />}
      {geoJsonPreview && <GeoJsonExportPreview preview={geoJsonPreview} error={error}
        onClose={() => { setGeoJsonPreview(null); setError(""); }} onDownload={downloadGeoJson} />}
    </>
  );
}

export function ConfirmedReportPage({ barangays, activityLog, selectedId, ...actions }) {
  const report = confirmedReport(barangays, activityLog);
  const selected = report.find(({ barangay }) => barangay.id === selectedId);

  return (
    <DashboardDetailPage title={selected?.barangay.name ?? "Confirmed Report"} count={selected ? selected.details.length : report.length}>
      <ConfirmedReport report={report} selected={selected} {...actions} />
    </DashboardDetailPage>
  );
}
