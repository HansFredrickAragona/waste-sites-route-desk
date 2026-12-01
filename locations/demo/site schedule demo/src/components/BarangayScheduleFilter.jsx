import { ALL_BARANGAYS } from "../data/scheduleModel.js";

export default function BarangayScheduleFilter({ barangays, value, onChange }) {
  return (
    <div className="filter-control">
      <label htmlFor="calendar-barangay-filter">Barangay</label>
      <select id="calendar-barangay-filter" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value={ALL_BARANGAYS}>All barangays</option>
        {barangays.map((name) => <option key={name} value={name}>{name}</option>)}
      </select>
    </div>
  );
}
