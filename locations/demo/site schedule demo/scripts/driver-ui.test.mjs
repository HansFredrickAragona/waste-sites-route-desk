import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { buildScheduleModel, ALL_BARANGAYS } from "../src/data/scheduleModel.js";
import { getAssignedBarangays, getCalendarAreas, driverMatchesBarangay } from "../src/data/barangayScheduleFilter.js";

const server = await createServer({ root: fileURLToPath(new URL("..", import.meta.url)), server: { middlewareMode: true } });
try {
  const { default: Tools } = await server.ssrLoadModule("/src/components/MapEditingTools.jsx");
  const line = { id: "line", feature_type: "firing_line", name: "Hidden line", coordinates: [[16, 120], [17, 120]] };
  const area = { id: "area", feature_type: "bounded_area", name: "Kept area", coordinates: [[16, 120], [17, 120], [17, 121]] };
  assert.equal(renderToStaticMarkup(React.createElement(Tools, { firingLines: [line] })), "");
  const html = renderToStaticMarkup(React.createElement(Tools, { firingLines: [line, area] }));
  assert.ok(html.includes("Kept area"));
  assert.ok(!html.includes("Hidden line"));
  assert.ok(!html.includes("Add nodes"));
  const { default: Update } = await server.ssrLoadModule("/src/components/ConfirmedSiteUpdate.jsx");
  const updateHtml = renderToStaticMarkup(React.createElement(Update, { update: {
    confirmed_barangay_count: 50, reviewed_site_count: 310, assigned_unique_site_count: 159,
    pending_assignments: [{ kind: "firing_line", name: "Hidden pending line" }, { kind: "site", name: "Kept pending site" }],
  } }));
  assert.ok(updateHtml.includes("50 confirmed barangays"));
  assert.ok(!updateHtml.includes("Hidden pending line"));
  assert.ok(!updateHtml.includes("Assignment review"));
  const { default: Picker } = await server.ssrLoadModule("/src/components/ConfirmedPinPicker.jsx");
  const pickerHtml = renderToStaticMarkup(React.createElement(Picker, { pins: [{ id: 'p', name: 'Existing confirmed site' }], area: { id: 'a', barangay: 'Camp 7' } }));
  assert.ok(pickerHtml.includes('Existing confirmed site'));
  assert.ok(pickerHtml.includes('Add selected pin to this route'));
  assert.ok(!pickerHtml.includes('Latitude'));
  const source = JSON.parse(readFileSync(new URL('../public/data/schedules/driver_schedule_v6.json', import.meta.url), 'utf8'));
  const model = buildScheduleModel(source, { sites: [], barangays: [] });
  const matching = model.drivers.filter((driver) => driverMatchesBarangay(driver, 'Camp 7'));
  assert.equal(matching.length, 5);
  assert.ok(matching.some((driver) => /dacwag/i.test(driver.name)));
  assert.ok(getAssignedBarangays(model.drivers).includes('Camp 7'));
  const { default: Weekly } = await server.ssrLoadModule('/src/components/WeeklySchedule.jsx');
  const calendarHtml = renderToStaticMarkup(React.createElement(Weekly, { drivers: model.drivers, selectedBarangay: 'Camp 7' }));
  assert.ok(calendarHtml.includes('5 drivers matching Camp 7'));
  assert.ok(calendarHtml.includes('DACWAG ERIC'));
  assert.ok(!calendarHtml.includes('BLANTE CHRISTOPHER'));
  for (const driver of matching) for (const day of Object.keys(driver.days)) {
    assert.ok(getCalendarAreas(driver, day, 'Camp 7').every((area) => area.barangay === 'Camp 7'));
  }
  const synthetic = { id: 'empty', days: { Monday: [{ areas: [{ barangay: 'Recorded', sites: [], mapBarangays: ['Alias'] }] }] } };
  assert.ok(driverMatchesBarangay(synthetic, 'Recorded')); // Assignments need not have mapped pins.
  assert.ok(!driverMatchesBarangay(synthetic, 'Alias')); // Coordinate aliases are not assignments.
  assert.equal(getCalendarAreas(synthetic, 'Monday', ALL_BARANGAYS).length, 1);
  assert.ok(!driverMatchesBarangay(synthetic, 'Missing'));
  console.log("Driver UI rendering: old line editor removed; confirmed-pin picker and bounded-area data retained");
  console.log('Calendar barangay filter: 5 Camp 7 drivers; unrelated days/aliases excluded; empty-site assignments retained');
} finally {
  await server.close();
}
