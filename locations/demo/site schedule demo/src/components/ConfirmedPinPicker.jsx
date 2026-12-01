import { useEffect, useState } from "react";

export default function ConfirmedPinPicker({ pins, area, onSelect, onCancel }) {
  const [pinId, setPinId] = useState("");
  useEffect(() => setPinId(""), [area?.id]);
  const selected = pins.find((pin) => pin.id === pinId);
  return (
    <section className="confirmed-site-update" aria-label="Choose existing confirmed-barangay pin">
      <strong>Add an existing pin · {area?.barangay}</strong>
      <p>Only corrected pins from this confirmed barangay are available. Add one selected pin to this existing route; locations and schedules stay maintained in Barangay Sites.</p>
      <label>Collection site <select value={pinId} onChange={(event) => setPinId(event.target.value)}>
        <option value="">{pins.length ? "Choose a site" : "No available confirmed-barangay pins"}</option>
        {pins.map((pin) => <option key={pin.id} value={pin.id}>{pin.name || pin.site_name || "Unnamed site"}{pin.purok ? ` · ${pin.purok}` : ""}</option>)}
      </select></label>
      {selected && <p>{selected.latitude}, {selected.longitude} · {selected.review?.is_brgy_confirmed ? "Pin confirmed" : "Pin not individually confirmed"}</p>}
      <div className="site-edit-actions">
        <button type="button" className="primary-small-button" disabled={!selected} onClick={() => onSelect(selected)}>Add selected pin to this route</button>
        <button type="button" className="quiet-small-button" onClick={onCancel}>Cancel</button>
      </div>
    </section>
  );
}
