import { useMemo } from "react";
import { DashboardDetailPage } from "./DashboardDetailPage.jsx";
import {
  SCHEDULE_DAY_OPTIONS,
  filterScheduleRows,
  scheduleCellText,
  scheduleRowSummary,
} from "../confirmedSchedule.js";

export function ConfirmedScheduleTable({ rows, day, totals, onDayChange, onOpenBarangay }) {
  const visibleRows = useMemo(() => filterScheduleRows(rows, day), [rows, day]);
  const summary = scheduleRowSummary(visibleRows, day, totals);
  const empty = visibleRows.length === 0;

  return (
    <DashboardDetailPage title="Confirmed barangays — schedule" count={visibleRows.length}>
      <div className="dashboard-schedule-sheet">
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
            {rows.length ? "No confirmed barangay has a schedule on this day." : "No confirmed barangays yet."}
          </p>
        ) : (
          <div className="dashboard-schedule-table-wrap">
            <table className="dashboard-schedule-table">
              <thead>
                <tr>
                  <th scope="col">Barangay</th>
                  <th scope="col">Dumping (Drop-off)</th>
                  <th scope="col">Collection (Pick-up)</th>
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
                    <td>{scheduleCellText(row.dumping, day)}</td>
                    <td>{scheduleCellText(row.collection, day)}</td>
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
