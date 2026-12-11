import { useMemo } from "react";
import { DashboardDetailPage } from "./DashboardDetailPage.jsx";
import {
  SCHEDULE_DAY_OPTIONS,
  SCHEDULE_SIDES,
  filterScheduleSideRows,
  isScheduleSide,
  scheduleCellText,
  scheduleSideSummary,
} from "../confirmedSchedule.js";

export function ConfirmedScheduleTable({ rows, day, side, onDayChange, onSideChange, onOpenBarangay }) {
  const activeSide = isScheduleSide(side) ? side : "dumping";
  const activeSideLabel = SCHEDULE_SIDES.find(({ key }) => key === activeSide)?.label ?? "Dumping (Drop-off)";
  const visibleRows = useMemo(() => filterScheduleSideRows(rows, day, activeSide), [rows, day, activeSide]);
  const sideCounts = useMemo(() => Object.fromEntries(SCHEDULE_SIDES.map(({ key }) => [key, filterScheduleSideRows(rows, day, key).length])), [rows, day]);
  const summary = scheduleSideSummary(visibleRows, day, activeSide);
  const empty = visibleRows.length === 0;

  return (
    <DashboardDetailPage title="Confirmed barangays — schedule" count={visibleRows.length}>
      <div className="dashboard-schedule-sheet">
        <div className="dashboard-schedule-side-tabs" role="tablist" aria-label="Schedule type">
          {SCHEDULE_SIDES.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeSide === key}
              className={activeSide === key ? "is-active" : ""}
              onClick={() => onSideChange(key)}
            >
              <span>{label}</span>
              <strong>{sideCounts[key]}</strong>
            </button>
          ))}
        </div>

        <div className="dashboard-schedule-filter" role="group" aria-label="Filter schedule by day">
          <button type="button" aria-pressed={day === "all"} className={day === "all" ? "is-active" : ""} onClick={() => onDayChange("all")}>
            All days
          </button>
          {SCHEDULE_DAY_OPTIONS.map(({ code, shortLabel }) => (
            <button
              key={code}
              type="button"
              aria-pressed={day === code}
              className={day === code ? "is-active" : ""}
              onClick={() => onDayChange(code)}
            >
              {shortLabel}
            </button>
          ))}
        </div>

        <p className="dashboard-schedule-summary">{summary}</p>

        {empty ? (
          <p className="dashboard-schedule-empty-row">
            {rows.length ? `No confirmed barangay has a ${activeSide} schedule on this day.` : "No confirmed barangays yet."}
          </p>
        ) : (
          <div className="dashboard-schedule-table-wrap">
            <table className="dashboard-schedule-table">
              <thead>
                <tr>
                  <th scope="col">Barangay</th>
                  <th scope="col">{activeSideLabel}</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => (
                  <tr key={row.barangay.id}>
                    <th scope="row">
                      <button type="button" onClick={() => onOpenBarangay(row.barangay)}>
                        {row.barangay.name}
                      </button>
                    </th>
                    <td>{scheduleCellText(row[activeSide], day)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardDetailPage>
  );
}
