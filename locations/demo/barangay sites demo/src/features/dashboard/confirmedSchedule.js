export const SCHEDULE_DAY_OPTIONS = [
  { code: "MON", label: "Monday", shortLabel: "Mon" },
  { code: "TUES", label: "Tuesday", shortLabel: "Tue" },
  { code: "WED", label: "Wednesday", shortLabel: "Wed" },
  { code: "THURS", label: "Thursday", shortLabel: "Thu" },
  { code: "FRI", label: "Friday", shortLabel: "Fri" },
  { code: "SAT", label: "Saturday", shortLabel: "Sat" },
  { code: "SUN", label: "Sunday", shortLabel: "Sun" },
];

// Each dashboard bar panel has its own detail sub-tab. Keys match the row
// objects built by confirmedScheduleRows(): dumping = drop-off, collection = pick-up.
export const SCHEDULE_SIDES = [
  { key: "dumping", label: "Dumping (Drop-off)", shortLabel: "Dumping" },
  { key: "collection", label: "Collection (Pick-up)", shortLabel: "Collection" },
];

export function isScheduleSide(value) {
  return SCHEDULE_SIDES.some(({ key }) => key === value);
}

const DAY_ALIASES = {
  MON: ["MON", "MONDAY", "M"],
  TUES: ["TUE", "TUES", "TUESDAY", "TU", "T"],
  WED: ["WED", "WEDNESDAY", "W"],
  THURS: ["THU", "THUR", "THURS", "THURSDAY", "TH"],
  FRI: ["FRI", "FRIDAY", "F"],
  SAT: ["SAT", "SATURDAY", "SA"],
  SUN: ["SUN", "SUNDAY", "SU"],
};

const COMPACT_DAYS = {
  MW: ["MON", "WED"],
  MWF: ["MON", "WED", "FRI"],
  TTH: ["TUES", "THURS"],
  TR: ["TUES", "THURS"],
};

const ALL_DAYS = SCHEDULE_DAY_OPTIONS.map(({ code }) => code);

// Read-only parser for dashboard summaries. Unlike the editor helper it expands
// Everyday/Daily to all seven days without touching the saved schedule.
export function scheduleDayCodesForSummary(value) {
  const text = (Array.isArray(value) ? value.join(",") : String(value ?? ""))
    .toUpperCase()
    .replace(/\bAND\b/g, ",");
  const selected = new Set();

  text.split(/[\s,/&+;]+/).filter(Boolean).forEach((token) => {
    if (token === "EVERYDAY" || token === "DAILY" || token === "ALL") {
      ALL_DAYS.forEach((code) => selected.add(code));
      return;
    }
    const compact = COMPACT_DAYS[token];
    if (compact) {
      compact.forEach((code) => selected.add(code));
      return;
    }
    const match = Object.entries(DAY_ALIASES).find(([, aliases]) => aliases.includes(token));
    if (match) selected.add(match[0]);
  });

  return SCHEDULE_DAY_OPTIONS.filter(({ code }) => selected.has(code)).map(({ code }) => code);
}

function dayLabel(value) {
  return (Array.isArray(value) ? value.join(", ") : String(value ?? "")).trim();
}

function scheduleTimeText(timing) {
  const saved = String(timing?.time ?? "").trim();
  if (saved) return saved;
  const endpoint = (time, period) => [time, period]
    .map((part) => String(part ?? "").trim())
    .filter(Boolean)
    .join(" ");
  const start = endpoint(timing?.startTime, timing?.startPeriod);
  const end = endpoint(timing?.endTime, timing?.endPeriod);
  if (start && end) return `${start} - ${end}`;
  return start || end;
}

function scheduleEntries(schedule, kind) {
  if (!Array.isArray(schedule)) return [];
  const entries = [];
  const seen = new Set();

  for (const group of schedule) {
    if (!group || typeof group !== "object" || Array.isArray(group)) continue;
    const value = group[kind];
    const timings = Array.isArray(value) ? value : value && typeof value === "object" ? [value] : [];
    for (const timing of timings) {
      if (!timing || typeof timing !== "object" || Array.isArray(timing)) continue;
      const label = dayLabel(timing.day);
      const time = scheduleTimeText(timing);
      if (!label && !time) continue;
      const days = scheduleDayCodesForSummary(timing.day);
      const key = `${label}|${time}|${days.join(",")}`;
      if (seen.has(key)) continue;
      seen.add(key);
      entries.push({ label, time, days });
    }
  }

  return entries;
}

function scheduleSide(entries) {
  const uniqueEntries = [];
  const seen = new Set();
  for (const entry of entries) {
    const key = `${entry.label}|${entry.time}|${entry.days.join(",")}`;
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueEntries.push(entry);
  }

  const days = new Set();
  const dayTimes = new Map();
  for (const entry of uniqueEntries) {
    for (const code of entry.days) {
      days.add(code);
      const times = dayTimes.get(code) ?? new Set();
      if (entry.time) times.add(entry.time);
      dayTimes.set(code, times);
    }
  }
  return {
    entries: uniqueEntries,
    days: SCHEDULE_DAY_OPTIONS.filter(({ code }) => days.has(code)).map(({ code }) => code),
    dayTimes: Object.fromEntries([...dayTimes].map(([code, times]) => [code, [...times]])),
  };
}

export function confirmedScheduleRows(barangays) {
  return barangays
    .filter((barangay) => barangay.confirmed)
    .map((barangay) => {
      const points = (barangay.pins ?? []).filter(({ sourceStatus }) => sourceStatus !== "removed");
      const sources = [...points, ...(barangay.firingLines ?? [])];
      return {
        barangay,
        dumping: scheduleSide(sources.flatMap((site) => scheduleEntries(site.schedule, "drop-off"))),
        collection: scheduleSide(sources.flatMap((site) => scheduleEntries(site.schedule, "pick-up"))),
      };
    })
    .sort((a, b) => a.barangay.name.localeCompare(b.barangay.name));
}

export function confirmedScheduleTotals(rows) {
  const totals = Object.fromEntries(SCHEDULE_DAY_OPTIONS.map(({ code }) => [code, { dumping: 0, collection: 0 }]));
  for (const row of rows) {
    for (const code of row.dumping.days) totals[code].dumping += 1;
    for (const code of row.collection.days) totals[code].collection += 1;
  }
  return totals;
}

export function filterScheduleRows(rows, day) {
  if (!day || day === "all") return rows;
  return rows.filter((row) => row.dumping.days.includes(day) || row.collection.days.includes(day));
}

// Rows that actually have a schedule for one side (dumping or collection),
// optionally narrowed to a single day. Used by the per-side detail sub-tabs.
export function filterScheduleSideRows(rows, day, side) {
  const column = isScheduleSide(side) ? side : "dumping";
  return rows.filter((row) => {
    const value = row[column];
    if (!day || day === "all") return value.entries.length > 0;
    return value.days.includes(day);
  });
}

export function scheduleSideSummary(rows, day, side) {
  const column = isScheduleSide(side) ? side : "dumping";
  const sideLabel = SCHEDULE_SIDES.find(({ key }) => key === column)?.shortLabel ?? column;
  const noun = (count) => `barangay${count === 1 ? "" : "s"}`;
  if (!day || day === "all") {
    return `${rows.length} confirmed ${noun(rows.length)} with a ${sideLabel.toLowerCase()} schedule`;
  }
  const label = SCHEDULE_DAY_OPTIONS.find(({ code }) => code === day)?.label ?? day;
  return `${rows.length} confirmed ${noun(rows.length)} with ${sideLabel.toLowerCase()} on ${label}`;
}

export function scheduleCellText(side, day) {
  if (!side.entries.length) return "—";
  if (!day || day === "all") {
    const grouped = new Map();
    for (const entry of side.entries) {
      const label = entry.label || "Day not recorded";
      const times = grouped.get(label) ?? [];
      if (entry.time && !times.includes(entry.time)) times.push(entry.time);
      grouped.set(label, times);
    }
    return [...grouped].map(([label, times]) => [label, times.join(", ")].filter(Boolean).join(" · ")).join("; ");
  }
  if (!side.days.includes(day)) return "—";
  const times = side.dayTimes[day] ?? [];
  return times.length ? times.join("; ") : "No time recorded";
}

export function scheduleRowSummary(rows, day, totals) {
  const noun = (count) => `barangay${count === 1 ? "" : "s"}`;
  if (!day || day === "all") {
    const withSchedule = rows.filter((row) => row.dumping.entries.length || row.collection.entries.length).length;
    const dumping = rows.filter((row) => row.dumping.entries.length).length;
    const collection = rows.filter((row) => row.collection.entries.length).length;
    return `${withSchedule} confirmed ${noun(withSchedule)} with a schedule · ${dumping} dumping · ${collection} collection`;
  }
  const label = SCHEDULE_DAY_OPTIONS.find(({ code }) => code === day)?.label ?? day;
  return `${rows.length} confirmed ${noun(rows.length)} on ${label} · ${totals[day]?.dumping ?? 0} dumping · ${totals[day]?.collection ?? 0} collection`;
}
