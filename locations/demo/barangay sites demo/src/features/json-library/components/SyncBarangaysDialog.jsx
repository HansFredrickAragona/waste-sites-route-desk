import { useEffect, useMemo, useState } from "react";
import { DialogShell } from "../../../shared/ui/DialogShell.jsx";
import { normalizeReviewData } from "../services/reviewRepository.js";
import { previewBarangayMerge } from "../services/barangaySync.js";

function defaultExportFilename(activeJson, date = new Date().toISOString().slice(0, 10)) {
  const base = (activeJson?.name || "barangay_sites_v2.json")
    .replace(/\.json$/i, "")
    .replace(/[^a-z0-9_-]+/gi, "-")
    .replace(/^-+|-+$/g, "") || "barangay-sites";
  return `${base}-selected-barangays-${date}.json`;
}

function formatStamp(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString();
}

function itemCountLabel(item) {
  const incoming = item.incoming;
  const sites = incoming.pins?.length ?? 0;
  const lines = incoming.firingLines?.length ?? 0;
  const lineText = lines ? ` · ${lines} firing line${lines === 1 ? "" : "s"}` : "";
  return `${sites} site${sites === 1 ? "" : "s"}${lineText}`;
}

export default function SyncBarangaysDialog({ open, onClose, barangays = [], activeJson, onExportSelected, onMergeImported }) {
  const [tab, setTab] = useState("export");
  const [exportSearch, setExportSearch] = useState("");
  const [selectedExport, setSelectedExport] = useState(() => new Set());
  const [exportFilename, setExportFilename] = useState("");
  const [importState, setImportState] = useState(null);
  const [importError, setImportError] = useState("");
  const [checkedImport, setCheckedImport] = useState(() => new Set());

  useEffect(() => {
    if (!open) return;
    setTab("export");
    setExportSearch("");
    setSelectedExport(new Set());
    setExportFilename(defaultExportFilename(activeJson));
    setImportState(null);
    setImportError("");
    setCheckedImport(new Set());
  }, [open, activeJson?.id, activeJson?.name]);

  const visibleBarangays = useMemo(() => {
    const query = exportSearch.trim().toLocaleLowerCase("en-US");
    return barangays.filter((barangay) => !query || barangay.name.toLocaleLowerCase("en-US").includes(query));
  }, [barangays, exportSearch]);

  const selectedSites = useMemo(() => barangays
    .filter((barangay) => selectedExport.has(barangay.name))
    .reduce((count, barangay) => count + barangay.pins.length, 0), [barangays, selectedExport]);

  const importItems = importState?.preview.items ?? [];
  const importApplyable = importItems.filter((item) => item.status !== "unchanged");
  const importNewerLocal = importApplyable.filter((item) => item.localNewer);
  const allVisibleExportSelected = visibleBarangays.length > 0 &&
    visibleBarangays.every((barangay) => selectedExport.has(barangay.name));
  const pendingImportSelected = importApplyable.filter((item) => checkedImport.has(item.name)).length;

  function toggleExport(name) {
    setSelectedExport((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  function toggleAllVisibleExport() {
    setSelectedExport((current) => {
      const next = new Set(current);
      if (allVisibleExportSelected) visibleBarangays.forEach((barangay) => next.delete(barangay.name));
      else visibleBarangays.forEach((barangay) => next.add(barangay.name));
      return next;
    });
  }

  function toggleImport(name) {
    setCheckedImport((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  async function handleImportFile(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    setImportError("");
    setImportState(null);
    setCheckedImport(new Set());
    try {
      const parsed = JSON.parse(await file.text());
      if (Array.isArray(parsed)) {
        throw new Error("That is a raw site-data file. Open it with Add JSON, or choose a review JSON exported from this app.");
      }
      const review = normalizeReviewData(parsed);
      const preview = previewBarangayMerge(barangays, review);
      setImportState({ fileName: file.name, review, preview });
      setCheckedImport(new Set(preview.items.filter((item) => item.recommended).map((item) => item.name)));
    } catch (error) {
      setImportError(error instanceof Error ? error.message : "Could not read that JSON file.");
    }
  }

  function submitExport() {
    if (selectedExport.size === 0) return;
    const exported = onExportSelected([...selectedExport], exportFilename);
    if (exported) onClose();
  }

  function submitImport() {
    if (!importState || pendingImportSelected === 0) return;
    const result = onMergeImported(importState.review, importState.fileName, [...checkedImport]);
    if (result?.ok) onClose();
  }

  return (
    <DialogShell open={open} onClose={onClose} titleId="sync-barangays-title" className="sync-dialog">
      <header className="dialog-header sync-dialog-header">
        <div className="dialog-heading-lockup">
          <span className="export-confirmation-mark" aria-hidden="true">⇄</span>
          <div>
            <p className="eyebrow">Move field work between devices</p>
            <h2 id="sync-barangays-title">Sync / Import barangays</h2>
          </div>
        </div>
        <button className="icon-close" type="button" aria-label="Close sync barangays" onClick={onClose}>×</button>
      </header>

      <div className="sync-dialog-tabs" role="tablist" aria-label="Sync action">
        <button type="button" role="tab" aria-selected={tab === "export"} className={tab === "export" ? "is-active" : ""} onClick={() => setTab("export")}>Export selected</button>
        <button type="button" role="tab" aria-selected={tab === "import"} className={tab === "import" ? "is-active" : ""} onClick={() => setTab("import")}>Import &amp; merge</button>
      </div>

      {tab === "export" && (
        <div className="sync-dialog-body">
          <p className="sync-dialog-note">Download a review JSON containing only the barangays you choose. Export from the other device and use <strong>Import &amp; merge</strong> here to bring those interviews back into this workspace.</p>
          <div className="sync-source-card"><span>Active dataset</span><strong>{activeJson?.name ?? "No JSON selected"}</strong></div>
          <div className="sync-toolbar">
            <label className="directory-search sync-search"><span aria-hidden="true">⌕</span><input value={exportSearch} onChange={(event) => setExportSearch(event.target.value)} placeholder="Find a barangay" aria-label="Find a barangay to export" /></label>
            <button className="quiet-small-button" type="button" onClick={toggleAllVisibleExport} disabled={visibleBarangays.length === 0}>{allVisibleExportSelected ? "Unselect shown" : "Select all shown"}</button>
            <button className="quiet-small-button" type="button" onClick={() => setSelectedExport(new Set())} disabled={selectedExport.size === 0}>Clear</button>
          </div>
          <p className="sync-selection-summary"><strong>{selectedExport.size}</strong> of {barangays.length} barangays selected · {selectedSites} site pins</p>
          <div className="sync-barangay-list" role="group" aria-label="Barangays to export">
            {visibleBarangays.map((barangay) => (
              <label className="sync-barangay-row" key={barangay.id}>
                <input type="checkbox" checked={selectedExport.has(barangay.name)} onChange={() => toggleExport(barangay.name)} />
                <span className="sync-barangay-name"><strong>{barangay.name}</strong><small>{barangay.pins.length} site{barangay.pins.length === 1 ? "" : "s"}{barangay.firingLines.length ? ` · ${barangay.firingLines.length} firing line${barangay.firingLines.length === 1 ? "" : "s"}` : ""}</small></span>
                <span className={`review-status${barangay.confirmed ? " review-status--confirmed" : ""}`}><i />{barangay.confirmed ? "Confirmed" : "Needs review"}</span>
              </label>
            ))}
            {visibleBarangays.length === 0 && <p className="sync-empty">No barangays match that search.</p>}
          </div>
          <label className="field-label export-filename-field sync-filename-field">Export file name<input value={exportFilename} onChange={(event) => setExportFilename(event.target.value)} aria-label="Selective export file name" /><small>The file will be downloaded as a .json file and can also be opened whole with Add JSON.</small></label>
        </div>
      )}

      {tab === "import" && (
        <div className="sync-dialog-body">
          <p className="sync-dialog-note">Choose a review JSON exported from this app. Only the barangays you tick below are merged into <strong>{activeJson?.name ?? "the active review"}</strong>; every other local barangay stays untouched. A selected matching barangay is replaced by the imported copy, including pin or firing-line deletions.</p>
          <div className="sync-import-picker">
            <label className="sync-file-button">
              <span>Choose review JSON</span>
              <input type="file" accept="application/json,.json" onChange={handleImportFile} aria-label="Choose review JSON to merge" />
            </label>
            {importState && <span className="sync-file-name">{importState.fileName} · {importState.preview.items.length} barangay{importState.preview.items.length === 1 ? "" : "s"}{importState.review.partialExport ? " · selective export" : " · full export"}</span>}
          </div>
          {importError && <p className="sync-error" role="alert">{importError}</p>}
          {importState && (
            <>
              <div className="sync-import-summary">
                <span className="sync-pill sync-pill--new">{importState.preview.counts.new} new</span>
                <span className="sync-pill sync-pill--update">{importState.preview.counts.update} to update</span>
                <span className="sync-pill sync-pill--unchanged">{importState.preview.counts.unchanged} up to date</span>
              </div>
              {importNewerLocal.length > 0 && (
                <p className="sync-warning" role="status">⚠ {importNewerLocal.length} barangay{importNewerLocal.length === 1 ? " has" : "s have"} local edits newer than this export and {importNewerLocal.length === 1 ? "is" : "are"} left unchecked. Tick {importNewerLocal.length === 1 ? "it" : "them"} only if you want to replace the local copy.</p>
              )}
              {importApplyable.length === 0 ? (
                <p className="sync-empty sync-empty--boxed">This file has no differences from the active review. Nothing needs to be merged.</p>
              ) : (
                <div className="sync-barangay-list" role="group" aria-label="Barangays to merge">
                  {importItems.map((item) => (
                    <label className={`sync-barangay-row sync-barangay-row--import${item.status === "unchanged" ? " is-disabled" : ""}`} key={item.name}>
                      <input type="checkbox" checked={checkedImport.has(item.name)} disabled={item.status === "unchanged"} onChange={() => toggleImport(item.name)} />
                      <span className="sync-barangay-name">
                        <strong>{item.name}</strong>
                        <small>{itemCountLabel(item)}</small>
                        {item.status === "update" && (
                          <small className={item.localNewer ? "sync-row-warning" : ""}>
                            {item.localNewer
                              ? `Local copy edited ${formatStamp(item.localUpdatedAt) || "after export"} — newer than the import`
                              : `Replaces local copy${item.importedUpdatedAt ? ` · imported ${formatStamp(item.importedUpdatedAt)}` : ""}`}
                          </small>
                        )}
                      </span>
                      <span className={`sync-pill sync-pill--${item.status}`}>{item.status === "new" ? "New" : item.status === "update" ? "Update" : "Up to date"}</span>
                    </label>
                  ))}
                </div>
              )}
              {importApplyable.length > 0 && (
                <div className="sync-import-actions">
                  <button className="quiet-small-button" type="button" onClick={() => setCheckedImport(new Set(importApplyable.map((item) => item.name)))}>Select all changes</button>
                  <button className="quiet-small-button" type="button" onClick={() => setCheckedImport(new Set())} disabled={pendingImportSelected === 0}>Clear</button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      <footer className="dialog-actions export-confirmation-actions sync-dialog-actions">
        <button className="quiet-small-button" type="button" onClick={onClose}>Cancel</button>
        {tab === "export" ? (
          <button className="primary-small-button" type="button" onClick={submitExport} disabled={selectedExport.size === 0}>Download selected JSON</button>
        ) : (
          <button className="primary-small-button" type="button" onClick={submitImport} disabled={pendingImportSelected === 0}>Merge {pendingImportSelected || ""} barangay{pendingImportSelected === 1 ? "" : "s"}</button>
        )}
      </footer>
    </DialogShell>
  );
}
