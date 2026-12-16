import barangaySitesUrl from "../../../../data/jsons/barangays/barangay_sites_v2.json?url";
import { useState } from "react";
import AppHeader from "../layouts/AppHeader.jsx";
import { ConfirmedReportPage } from "../features/dashboard/components/ConfirmedReport.jsx";
import { UnconfirmedReportPage } from "../features/dashboard/components/UnconfirmedReport.jsx";
import { Dashboard } from "../features/dashboard/components/Dashboard.jsx";
import BarangaysDirectory from "../features/barangays/components/BarangaysDirectory.jsx";
import BarangaysOverview from "../features/barangays/components/BarangaysOverview.jsx";
import BarangayReviewPage from "../features/barangay-review/components/BarangayReviewPage.jsx";
import ReviewDialogs from "../features/barangay-review/components/ReviewDialogs.jsx";
import { useBarangayReviewController } from "../features/barangay-review/hooks/useBarangayReviewController.js";
import SyncBarangaysDialog from "../features/json-library/components/SyncBarangaysDialog.jsx";

function App() {
  const controller = useBarangayReviewController(barangaySitesUrl);
  const {
    review,
    loadError,
    storageWarning,
    workspaceStorageWarning,
    notice,
    setNotice,
    activeJson,
    activeJsonId,
    availableJsonCount,
    bundledJsonHidden,
    jsonLibrary,
    activityLog,
    undoCount,
    page,
    selectedBarangay,
    barangays,
    siteCount,
    confirmedCount,
    unconfirmedCount,
    needsPurokCount,
    filteredBarangays,
    search,
    setSearch,
    listFilter,
    setListFilter,
    fileInputRef,
    changeActiveJson,
    handleAddJson,
    setShowJsonDeleteConfirmation,
    openExportConfirmation,
    undoLastAction,
    showActivity,
    setShowActivity,
    setShowExportConfirmation,
    returnToBarangayList,
    setPage,
    openBarangay,
    selectedPin,
    selectedLine,
    selectedLineNode,
    selectedPinHasMapCoordinates,
    selectedPinForMap,
    mapPinPoints,
    visiblePins,
    mapFilteredPins,
    mapFilteredLines,
    mapPurokOptions,
    mappedSiteCount,
    unlocatedSiteCount,
    removedSiteCount,
    mode,
    linePoints,
    selectedLineNodeIndex,
    mapFocus,
    mapView,
    setMapView,
    deviceLocation,
    selectedPinId,
    selectedLineId,
    pinDraft,
    pinLocationInput,
    setPinLocationInput,
    lineDraft,
    setLineDraft,
    pinManagerCollapsed,
    lineManagerCollapsed,
    toolsPanelWidthRatio,
    setToolsPanelWidthRatio,
    pinEditorOpen,
    isLocatingCurrentPosition,
    showLineNodeStreetView,
    lineNodeLocationInput,
    lineNodeLocationError,
    lineNodeLocationMessage,
    pinSearch,
    mapPurokFilter,
    setMapPurokFilter,
    setSelectedPinId,
    setSelectedLineId,
    openDetailsEditor,
    setConfirmed,
    openConfirmationContactEditor,
    finishLineNodePlacement,
    cancelMapMode,
    finishLineDrawing,
    handleMapClick,
    selectPin,
    selectLine,
    selectLineNode,
    setUndoCount,
    recenterOnCurrentLocation,
    setMapFocus,
    setPinManagerCollapsed,
    setLineManagerCollapsed,
    beginPinFromCurrentLocation,
    beginPinPlacement,
    setPinEditorOpen,
    savePin,
    setPinDraft,
    resetWorkspaceSession,
    setPinSearch,
    beginEditPin,
    requestDelete,
    beginLineDrawing,
    saveLine,
    deleteSelectedLineNode,
    beginLineNodePlacement,
    setShowLineNodeStreetView,
    setLineNodeLocationInput,
    setLineNodeLocationError,
    setLineNodeLocationMessage,
    applyLineNodeLocation,
    handleLineNodeStreetViewPosition,
    beginEditLine,
    updateLineNodePosition,
    disconnectFiringLine,
    pinDragStartRef,
    pinMoveUndoRef,
    reviewUndoRef,
    lineDraftUndoRef,
    coordinateText,
    sourceScheduleRows,
    showExportConfirmation,
    exportFilename,
    exportChangeSummary,
    exportChangeCount,
    showBarangayDetails,
    barangayDetailsDraft,
    setBarangayDetailsDraft,
    showConfirmationContact,
    confirmationContactDraft,
    showJsonDeleteConfirmation,
    pendingDelete,
    exportReview,
    exportSelectedBarangays,
    mergeImportedBarangays,
    saveBarangayDetails,
    setShowBarangayDetails,
    saveConfirmationContact,
    setConfirmationContactDraft,
    setShowConfirmationContact,
    deleteActiveJson,
    setPendingDelete,
    confirmDelete,
  } = controller;

  // Overview map state lives here so leaving the Map tab (for example via
  // "Open site pins") and coming back keeps the selected cluster, filters and
  // selection instead of resetting to all barangays.
  const [dashboardTabs, setDashboardTabs] = useState([]);
  const [showSyncDialog, setShowSyncDialog] = useState(false);
  const activeDashboardTab = dashboardTabs.find((tab) => tab.id === page);
  const [scheduleDayFilter, setScheduleDayFilter] = useState("all");
  const [scheduleSideFilter, setScheduleSideFilter] = useState("dumping");

  function openDashboardTab(id, label) {
    setDashboardTabs((tabs) => tabs.some((tab) => tab.id === id) ? tabs : [...tabs, { id, label }]);
    setPage(id);
  }

  function openScheduleTab(day = "all", side = "dumping") {
    setScheduleDayFilter(day);
    setScheduleSideFilter(side === "collection" ? "collection" : "dumping");
    openDashboardTab("confirmed-schedule", "Confirmed schedule");
  }

  function closeDashboardTab(id) {
    setDashboardTabs((tabs) => tabs.filter((tab) => tab.id !== id));
    if (id === "confirmed-report") setReportSelection(null);
    if (id === "unconfirmed-barangays") setUnconfirmedSelection(null);
    if (id === "confirmed-schedule") {
      setScheduleDayFilter("all");
      setScheduleSideFilter("dumping");
    }
    if (page === id) setPage("dashboard");
  }
  const [reportSelection, setReportSelection] = useState(null);
  const [unconfirmedSelection, setUnconfirmedSelection] = useState(null);
  const [overviewState, setOverviewState] = useState({
    groupFilter: "all",
    search: "",
    typeFilter: "all",
    selectedId: null,
    selectedGroupIds: null,
    view: null,
  });

  if (loadError) {
    return (
      <main className="app-shell load-error-shell">
        <section className="data-load-state data-load-state--error"><span className="data-load-symbol">!</span><div><h2>Barangay data could not be loaded</h2><p>{loadError}</p><p>Start the demo with <code>npm run dev</code> from its folder so the barangay sites JSON can load.</p></div></section>
      </main>
    );
  }

  if (!review) {
    return <main className="app-shell"><section className="data-load-state"><span className="data-load-symbol">…</span><div><h2>Preparing barangay review</h2><p>Loading collection-site records from barangay_sites_v2.json.</p></div></section></main>;
  }

  const data = {
    selectedBarangay,
    activeJson,
    mappedSiteCount,
    unlocatedSiteCount,
    removedSiteCount,
    selectedPin,
    selectedLine,
    selectedLineNode,
    selectedPinHasMapCoordinates,
    selectedPinForMap,
    mapPinPoints,
    visiblePins,
    mapFilteredPins,
    mapFilteredLines,
    mapPurokOptions,
  };
  const ui = {
    page,
    mode,
    linePoints,
    selectedLineNodeIndex,
    mapFocus,
    mapView,
    deviceLocation,
    selectedPinId,
    selectedLineId,
    pinDraft,
    pinLocationInput,
    lineDraft,
    pinManagerCollapsed,
    lineManagerCollapsed,
    toolsPanelWidthRatio,
    pinEditorOpen,
    isLocatingCurrentPosition,
    showLineNodeStreetView,
    lineNodeLocationInput,
    lineNodeLocationError,
    lineNodeLocationMessage,
    pinSearch,
    mapPurokFilter,
  };
  const actions = {
    openDetailsEditor,
    setConfirmed,
    openConfirmationContactEditor,
    finishLineNodePlacement,
    cancelMapMode,
    finishLineDrawing,
    handleMapClick,
    selectPin,
    selectLine,
    selectLineNode,
    setUndoCount,
    recenterOnCurrentLocation,
    setMapFocus,
    setMapView,
    setPinManagerCollapsed,
    setLineManagerCollapsed,
    setToolsPanelWidthRatio,
    beginPinFromCurrentLocation,
    beginPinPlacement,
    setPinEditorOpen,
    savePin,
    setPinDraft,
    setPinLocationInput,
    setPinSearch,
    setMapPurokFilter,
    setSelectedPinId,
    setSelectedLineId,
    beginEditPin,
    requestDelete,
    beginLineDrawing,
    saveLine,
    setLineDraft,
    deleteSelectedLineNode,
    beginLineNodePlacement,
    setShowLineNodeStreetView,
    setLineNodeLocationInput,
    setLineNodeLocationError,
    setLineNodeLocationMessage,
    applyLineNodeLocation,
    handleLineNodeStreetViewPosition,
    beginEditLine,
    updateLineNodePosition,
    disconnectFiringLine,
  };
  const refs = { pinDragStartRef, pinMoveUndoRef, reviewUndoRef, lineDraftUndoRef };
  const helpers = { coordinateText, sourceScheduleRows };

  return (
    <main className="app-shell">
      <AppHeader
        data={{ activeJson, activeJsonId, availableJsonCount, bundledJsonHidden, jsonLibrary, activityLog }}
        ui={{ page, selectedBarangay, undoCount, dashboardTabs }}
        actions={{
          changeActiveJson,
          handleAddJson,
          deleteJson: () => setShowJsonDeleteConfirmation(true),
          openExportConfirmation,
          openSyncDialog: () => setShowSyncDialog(true),
          undoLastAction,
          resetWorkspaceSession,
          openActivityLog: () => setShowActivity(true),
          returnToBarangayList,
          closeSelectedBarangay: () => {
            if (pinDraft || lineDraft || mode !== "browse") {
              setNotice("Save or cancel the current edit before closing this barangay.");
              return;
            }
            if (page === "map") returnToBarangayList();
            controller.setSelectedBarangayId(null);
          },
          showOverview: () => { setMapFocus(null); setPage("overview"); },
          showMap: () => { setMapFocus(null); setPage("map"); },
          showDashboard: () => setPage("dashboard"),
          showDashboardTab: setPage,
          closeDashboardTab,
        }}
        refs={{ fileInputRef }}
      />

      {(storageWarning || workspaceStorageWarning) && <div className="storage-warning" role="status">Browser storage could not save all progress. Export saved review changes; unfinished edits may not recover. Check that this browser allows site storage.</div>}
      {notice && <div className={`toast toast--${notice.kind}`} role="status"><span>{notice.text}</span><button type="button" aria-label="Dismiss message" onClick={() => setNotice(null)}>×</button></div>}

      <BarangaysDirectory
        page={page}
        barangays={barangays}
        siteCount={siteCount}
        activeJson={activeJson}
        confirmedCount={confirmedCount}
        unconfirmedCount={unconfirmedCount}
        needsPurokCount={needsPurokCount}
        filteredBarangays={filteredBarangays}
        search={search}
        setSearch={setSearch}
        listFilter={listFilter}
        setListFilter={setListFilter}
        openBarangay={openBarangay}
      />

      {page === "overview" && (
        <BarangaysOverview
          barangays={barangays}
          activeJsonName={activeJson?.name ?? "No JSON loaded"}
          selectedBarangay={selectedBarangay}
          hasPendingEdit={Boolean(pinDraft || lineDraft || mode !== "browse")}
          deviceLocation={deviceLocation}
          isLocatingCurrentPosition={isLocatingCurrentPosition}
          mapFocus={mapFocus}
          recenterOnCurrentLocation={recenterOnCurrentLocation}
          setMapFocus={setMapFocus}
          overviewState={overviewState}
          setOverviewState={setOverviewState}
          onOpenBarangay={(barangay) => {
            if (selectedBarangay?.id === barangay.id) {
              setMapFocus(null);
              setPage("map");
            } else {
              openBarangay(barangay);
            }
          }}
        />
      )}

      <BarangayReviewPage data={data} ui={ui} actions={actions} refs={refs} helpers={helpers} />

      {(page === "dashboard" || (activeDashboardTab && page !== "confirmed-report" && page !== "unconfirmed-barangays")) && (
        <Dashboard
          key={page}
          detail={activeDashboardTab}
          barangays={barangays}
          siteCount={siteCount}
          confirmedCount={confirmedCount}
          activityLog={activityLog}
          activeJsonName={activeJson?.name ?? "No JSON loaded"}
          onOpenBarangay={openBarangay}
          onOpenKpi={openDashboardTab}
          onOpenSchedule={openScheduleTab}
          scheduleDayFilter={scheduleDayFilter}
          onScheduleDayChange={setScheduleDayFilter}
          scheduleSideFilter={scheduleSideFilter}
          onScheduleSideChange={setScheduleSideFilter}
        />
      )}

      {page === "confirmed-report" && activeDashboardTab && (
        <ConfirmedReportPage
          key={activeJsonId}
          barangays={barangays}
          activityLog={activityLog}
          selectedId={reportSelection?.datasetId === activeJsonId ? reportSelection?.barangayId : null}
          onSelect={(barangayId) => setReportSelection({ datasetId: activeJsonId, barangayId })}
          onOpenMap={openBarangay}
          canEdit={(barangay, { kind, item }) => {
            const mapDraft = kind === "pin" ? pinDraft : lineDraft;
            if (selectedBarangay?.id !== barangay.id || mapDraft?.id !== item.id) return true;
            setNotice({ kind: "error", text: "Save or cancel this item's open map edit before editing it in the report." });
            return false;
          }}
          commitPinDraft={controller.commitPinDraft}
          commitLineDraft={controller.commitLineDraft}
        />
      )}

      {page === "unconfirmed-barangays" && activeDashboardTab && (
        <UnconfirmedReportPage
          key={activeJsonId}
          barangays={barangays}
          selectedId={unconfirmedSelection?.datasetId === activeJsonId ? unconfirmedSelection?.barangayId : null}
          onSelect={(barangayId) => setUnconfirmedSelection({ datasetId: activeJsonId, barangayId })}
          onOpenMap={openBarangay}
        />
      )}

      <ReviewDialogs
        state={{ showActivity, showExportConfirmation, exportFilename, exportChangeSummary, exportChangeCount, showBarangayDetails, barangayDetailsDraft, showConfirmationContact, confirmationContactDraft, showJsonDeleteConfirmation, pendingDelete }}
        data={{ activeJson, activityLog, selectedBarangay }}
        actions={{ setShowActivity, setShowExportConfirmation, setExportFilename: controller.setExportFilename, exportReview, saveBarangayDetails, setShowBarangayDetails, setBarangayDetailsDraft, saveConfirmationContact, setConfirmationContactDraft, setShowConfirmationContact, deleteActiveJson, setShowJsonDeleteConfirmation, setPendingDelete, confirmDelete }}
      />

      <SyncBarangaysDialog
        open={showSyncDialog}
        onClose={() => setShowSyncDialog(false)}
        barangays={barangays}
        activeJson={activeJson}
        onExportSelected={exportSelectedBarangays}
        onMergeImported={mergeImportedBarangays}
      />

      <footer className="app-footer"><span>Baguio City · Barangay collection-site review</span><span>Changes stay in this browser until you export the JSON.</span></footer>
    </main>
  );
}

export default App;
