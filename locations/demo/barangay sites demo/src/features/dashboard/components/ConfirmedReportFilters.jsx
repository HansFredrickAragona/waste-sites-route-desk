export function ConfirmedReportFilters({ search, onSearchChange, firingLine, onFiringLineChange }) {
  return (
    <div className="confirmed-report-filters">
      <label className="confirmed-report-search">
        <input
          type="search"
          value={search}
          placeholder="Search barangay"
          aria-label="Search barangay"
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </label>
      <label className="confirmed-report-firing-filter">
        <span className="confirmed-report-firing-label">Firing Lines</span>
        <select
          value={firingLine}
          aria-label="Filter by firing line"
          onChange={(event) => onFiringLineChange(event.target.value)}
        >
          <option value="all">All</option>
          <option value="with">Yes</option>
          <option value="without">No</option>
        </select>
      </label>
    </div>
  );
}
