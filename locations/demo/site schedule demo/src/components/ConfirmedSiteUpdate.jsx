export default function ConfirmedSiteUpdate({ update }) {
  return (
    <section className="confirmed-site-update" aria-label="Confirmed site update">
      <strong>{update.confirmed_barangay_count} confirmed barangays · {update.reviewed_site_count} corrected site records</strong>
      <p>Original drivers, days, route areas and stop lists are preserved. Only existing stops with a unique matching corrected pin are updated. Other pins remain unchanged; new or ambiguous pins are not assigned to a driver.</p>
      <p>Matched pin locations and details come from Barangay Sites. Pin pickup/drop-off schedules remain separate from the original driver/day schedule. Driver/day assignments are not automatically confirmed.</p>
      {update.reverification_barangays?.length > 0 && <p><strong>Re-verification needed:</strong> {update.reverification_barangays.join(", ")}. Included in this update as requested.</p>}
    </section>
  );
}
