import { useMemo } from "react";
import { barangayBreakdown, detailColumns, summaryColumns } from "../confirmedReport.js";
import { DashboardDetailPage } from "./DashboardDetailPage.jsx";

export function UnconfirmedReportPage({ barangays, selectedId, onSelect, onOpenMap }) {
  const report = useMemo(() => barangays
    .filter(({ confirmed }) => !confirmed)
    .map(barangayBreakdown)
    .sort((a, b) => a.barangay.name.localeCompare(b.barangay.name)), [barangays]);
  const selected = report.find(({ barangay }) => barangay.id === selectedId);
  const columns = selected ? detailColumns : summaryColumns;
  const rows = selected ? selected.details : report.map(({ summary }) => summary);

  return (
    <DashboardDetailPage
      title={selected?.barangay.name ?? "Unconfirmed barangays"}
      count={selected ? selected.details.length : report.length}
    >
      <div className="confirmed-report">
        {selected && (
          <div className="confirmed-report-actions">
            <button type="button" onClick={() => onSelect(null)}>‹ Back to Unconfirmed</button>
            <button type="button" onClick={() => onOpenMap(selected.barangay)}>Open Map</button>
          </div>
        )}
        {rows.length ? (
          <div className="confirmed-report-scroll" tabIndex={0} role="region"
            aria-label={selected ? "Unconfirmed barangay breakdown table" : "Unconfirmed barangays table"}>
            <table>
              <thead><tr>{columns.map((column) => (
                <th key={column} scope="col">{column}</th>
              ))}</tr></thead>
              <tbody>{rows.map(([name, ...values], index) => {
                const barangay = (selected ?? report[index]).barangay;
                return (
                  <tr key={selected ? `${barangay.id}-${index}` : barangay.id}
                    onClick={selected ? undefined : () => onSelect(barangay.id)}>
                    <th scope="row">
                      {selected ? name : (
                        <button type="button" onClick={(event) => {
                          event.stopPropagation();
                          onSelect(barangay.id);
                        }}>{name} ›</button>
                      )}
                    </th>
                    {values.map((value, column) => <td key={columns[column + 1]}>{value === "" ? "—" : value}</td>)}
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        ) : <p className="kpi-detail-empty">{selected
          ? "No pick-up points or firing lines recorded."
          : "All barangays are confirmed."}</p>}
      </div>
    </DashboardDetailPage>
  );
}
