function label(value) {
  return String(value ?? "").normalize("NFKC").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function linePlace(name) {
  return label(String(name ?? "")
    .replace(/^\s*(?:firing\s*line|house\s*[- ]*to\s*[- ]*house|house\s*[- ]*house)\s*:?\s*/i, "")
    .replace(/^\s*(?:before|after)\s+/i, "")
    .replace(/\b(?:subdivision|subdv|subd|village|main|road|rd)\b\.?/gi, ""));
}

// Sector labels are the evidence here. Never turn a barangay match, proximity,
// or a hull around its collection pins into a driver-sector boundary.
export function getSectorFiringLines(drivers, barangays, driverId, day) {
  const matches = [];
  for (const barangay of barangays ?? []) {
    for (const line of barangay.firingLines ?? []) {
      if (!Array.isArray(line.coordinates) || line.coordinates.length < 2 || line.coordinates.some((p) =>
        !Array.isArray(p) || p.length < 2 || !Number.isFinite(p[0]) || !Number.isFinite(p[1]) ||
        p[0] < -90 || p[0] > 90 || p[1] < -180 || p[1] > 180)) continue;
      const place = linePlace(line.name);
      if (place.length < 4 || place === label(barangay.name)) continue;
      const candidates = drivers.flatMap((driver) => Object.entries(driver.days).flatMap(([routeDay, entries]) =>
        entries.flatMap((entry) => entry.areas.filter((area) => label(area.barangay) === label(barangay.name) &&
          label(area.sourceAreaName || area.areaName).includes(place))
          .map((area) => ({ driver, day: routeDay, area })))));
      if (new Set(candidates.map((candidate) => candidate.driver.id)).size !== 1) continue;
      const cellAreas = candidates.filter((candidate) => candidate.driver.id === driverId && candidate.day === day);
      if (cellAreas.length === 0) continue;
      matches.push({ ...line, id: `barangay-reference-${line.id}`, source_line_id: line.id,
        feature_type: "firing_line", reference_only: true, barangay: barangay.name,
        area_ids: cellAreas.map(({ area }) => area.id),
        match_note: "Saved line place matches the original route-sector label; geometry is not an official sector boundary.",
      });
    }
  }
  return matches;
}
