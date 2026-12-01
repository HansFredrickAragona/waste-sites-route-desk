import { ALL_BARANGAYS, DAYS, getAreasForCell } from "./scheduleModel.js";

function label(value) {
  return String(value ?? "").normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

export function getCalendarAreas(driver, day, selectedBarangay = ALL_BARANGAYS) {
  const areas = getAreasForCell(driver, day);
  return selectedBarangay === ALL_BARANGAYS ? areas
    : areas.filter((area) => label(area.barangay) === label(selectedBarangay));
}

export function getAssignedBarangays(drivers) {
  const names = new Map();
  for (const driver of drivers) for (const day of DAYS) for (const area of getAreasForCell(driver, day)) {
    if (label(area.barangay)) names.set(label(area.barangay), area.barangay.trim());
  }
  return [...names.values()].sort((a, b) => a.localeCompare(b));
}

export function driverMatchesBarangay(driver, barangay) {
  return barangay === ALL_BARANGAYS || DAYS.some((day) => getCalendarAreas(driver, day, barangay).length > 0);
}
