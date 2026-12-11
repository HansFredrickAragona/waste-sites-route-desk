import { SCHEDULE_DAY_OPTIONS } from "../confirmedSchedule.js";

export function DayScheduleBars({ rows, totals, onOpenSchedule }) {
  const maximum = Math.max(1, ...SCHEDULE_DAY_OPTIONS.flatMap(({ code }) => [totals[code].dumping, totals[code].collection]));

  if (!rows.length) {
    return (
      <section className="dashboard-schedule-day-panel" aria-labelledby="schedule-day-title">
        <div className="dashboard-section-heading">
          <div><h2 id="schedule-day-title">Confirmed schedule by day</h2></div>
        </div>
        <p className="dashboard-schedule-empty">No confirmed barangays yet.</p>
      </section>
    );
  }

  return (
    <div className="dashboard-schedule-days">
      <DayPanel
        title="Confirmed dumping by day"
        subtitle="Drop-off · unique confirmed barangays from pins and firing lines"
        column="dumping"
        totals={totals}
        maximum={maximum}
        onOpenSchedule={onOpenSchedule}
      />
      <DayPanel
        title="Confirmed collection by day"
        subtitle="Pick-up · unique confirmed barangays from pins and firing lines"
        column="collection"
        totals={totals}
        maximum={maximum}
        onOpenSchedule={onOpenSchedule}
      />
    </div>
  );
}

function DayPanel({ title, subtitle, column, totals, maximum, onOpenSchedule }) {
  return (
    <section className="dashboard-schedule-day-panel" aria-labelledby={`schedule-${column}-title`}>
      <div className="dashboard-section-heading dashboard-schedule-day-heading">
        <div>
          <h2 id={`schedule-${column}-title`}>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <button className="dashboard-schedule-view-all" type="button" onClick={() => onOpenSchedule("all", column)}>
          View all days
        </button>
      </div>
      <div className="dashboard-schedule-day-bars">
        {SCHEDULE_DAY_OPTIONS.map(({ code, label, shortLabel }) => {
          const count = totals[code][column];
          return (
            <button
              key={code}
              className="dashboard-schedule-day-row"
              type="button"
              aria-label={`${label}, ${count} confirmed barangay${count === 1 ? "" : "s"} with ${column}`}
              onClick={() => onOpenSchedule(code, column)}
            >
              <span className="dashboard-schedule-day-label">{shortLabel}</span>
              <span className="dashboard-schedule-day-track">
                <i style={{ width: count ? `${Math.max(3, (count / maximum) * 100)}%` : 0 }} />
              </span>
              <strong>{count}</strong>
            </button>
          );
        })}
      </div>
    </section>
  );
}
