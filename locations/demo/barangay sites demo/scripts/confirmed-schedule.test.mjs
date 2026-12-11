import assert from "node:assert/strict";
import test from "node:test";
import {
  confirmedScheduleRows,
  confirmedScheduleTotals,
  filterScheduleRows,
  filterScheduleSideRows,
  scheduleCellText,
  scheduleDayCodesForSummary,
  scheduleSideSummary,
} from "../src/features/dashboard/confirmedSchedule.js";

test("summary day parser expands Everyday, Daily, compact and combined days", () => {
  assert.deepEqual(scheduleDayCodesForSummary("Everyday"), ["MON", "TUES", "WED", "THURS", "FRI", "SAT", "SUN"]);
  assert.deepEqual(scheduleDayCodesForSummary("Daily"), ["MON", "TUES", "WED", "THURS", "FRI", "SAT", "SUN"]);
  assert.deepEqual(scheduleDayCodesForSummary("MWF"), ["MON", "WED", "FRI"]);
  assert.deepEqual(scheduleDayCodesForSummary("TTH"), ["TUES", "THURS"]);
  assert.deepEqual(scheduleDayCodesForSummary("Thursday and Friday"), ["THURS", "FRI"]);
  assert.deepEqual(scheduleDayCodesForSummary(["Monday", "Saturday"]), ["MON", "SAT"]);
  assert.deepEqual(scheduleDayCodesForSummary("Unknown"), []);
  assert.deepEqual(scheduleDayCodesForSummary(""), []);
});

function makeBarangay(name, { confirmed = true, schedule, lines = [] } = {}) {
  return {
    id: name.toLowerCase(),
    name,
    confirmed,
    pins: [{ id: `${name}-pin`, sourceStatus: "active", schedule }],
    firingLines: lines,
  };
}

test("rows count confirmed pins and firing lines once per barangay per day", () => {
  const rows = confirmedScheduleRows([
    makeBarangay("Alpha", {
      schedule: [
        { "drop-off": { day: "Monday", time: "6:00 AM" } },
        { "pick-up": { day: "Everyday", time: "5:00 AM - 7:00 AM" } },
      ],
      lines: [{ id: "line-1", schedule: [{ "drop-off": { day: "Monday", time: "8:00 AM" } }] }],
    }),
    makeBarangay("Beta", {
      schedule: [{ "pick-up": { day: "Thursday and Friday", time: "4:00 PM" } }],
    }),
    makeBarangay("Gamma", {
      confirmed: false,
      schedule: [{ "drop-off": { day: "Monday", time: "6:00 AM" } }],
    }),
  ]);

  assert.deepEqual(rows.map((row) => row.barangay.name), ["Alpha", "Beta"]);
  const totals = confirmedScheduleTotals(rows);
  assert.equal(totals.MON.dumping, 1, "Alpha counts once even with a pin and a firing line");
  assert.equal(totals.MON.collection, 1);
  assert.equal(totals.THURS.collection, 2, "Alpha Everyday plus Beta Thursday");
  assert.equal(totals.FRI.collection, 2, "Alpha Everyday plus Beta Friday");
  assert.equal(totals.SUN.collection, 1, "Everyday reaches Sunday");
});

test("removed pins are excluded and day filtering keeps either column", () => {
  const removed = makeBarangay("Removed", {
    schedule: [{ "drop-off": { day: "Monday", time: "6:00 AM" } }],
  });
  removed.pins[0].sourceStatus = "removed";
  const rows = confirmedScheduleRows([
    removed,
    makeBarangay("DumpOnly", { schedule: [{ "drop-off": { day: "Tuesday", time: "7:00 AM" } }] }),
    makeBarangay("PickOnly", { schedule: [{ "pick-up": { day: "Tuesday", time: "8:00 AM" } }] }),
    makeBarangay("Unscheduled", { schedule: [] }),
  ]);

  assert.deepEqual(rows.map((row) => row.barangay.name), ["DumpOnly", "PickOnly", "Removed", "Unscheduled"]);
  const removedRow = rows.find((row) => row.barangay.name === "Removed");
  assert.equal(removedRow.dumping.entries.length, 0, "A removed pin contributes no schedule");
  assert.equal(confirmedScheduleTotals(rows).MON.dumping, 0);
  assert.deepEqual(filterScheduleRows(rows, "TUES").map((row) => row.barangay.name), ["DumpOnly", "PickOnly"]);
  assert.equal(filterScheduleRows(rows, "all").length, 4, "All days keeps confirmed barangays without a schedule");
});

test("detail cells dedupe repeated site schedules and separate missing days from missing times", () => {
  const rows = confirmedScheduleRows([
    makeBarangay("Guisad", {
      schedule: [
        { "drop-off": { day: "Wednesday", time: "7:00 PM" } },
        { "pick-up": { day: "Thursday", time: "" } },
      ],
      lines: [
        { id: "line-1", schedule: [{ "pick-up": { day: "Thursday", time: "" } }] },
        { id: "line-2", schedule: [{ "pick-up": { day: "Thursday", time: "" } }] },
      ],
    }),
  ]);
  const [row] = rows;

  assert.equal(scheduleCellText(row.collection, "all"), "Thursday");
  assert.equal(scheduleCellText(row.collection, "THURS"), "No time recorded");
  assert.equal(scheduleCellText(row.dumping, "THURS"), "—", "No dumping schedule that day is em dash, not no-time");
  assert.equal(scheduleCellText(row.dumping, "all"), "Wednesday · 7:00 PM");
});

test("detail side tabs filter to dumping or collection rows", () => {
  const rows = confirmedScheduleRows([
    makeBarangay("DumpOnly", { schedule: [{ "drop-off": { day: "Tuesday", time: "7:00 AM" } }] }),
    makeBarangay("PickOnly", { schedule: [{ "pick-up": { day: "Tuesday", time: "8:00 AM" } }] }),
    makeBarangay("Both", {
      schedule: [
        { "drop-off": { day: "Wednesday", time: "6:00 AM" } },
        { "pick-up": { day: "Tuesday", time: "9:00 AM" } },
      ],
    }),
    makeBarangay("Unscheduled", { schedule: [] }),
  ]);

  assert.deepEqual(filterScheduleSideRows(rows, "TUES", "dumping").map((row) => row.barangay.name), ["DumpOnly"]);
  assert.deepEqual(filterScheduleSideRows(rows, "TUES", "collection").map((row) => row.barangay.name), ["Both", "PickOnly"]);
  assert.deepEqual(filterScheduleSideRows(rows, "WED", "dumping").map((row) => row.barangay.name), ["Both"]);
  assert.deepEqual(filterScheduleSideRows(rows, "all", "dumping").map((row) => row.barangay.name), ["Both", "DumpOnly"]);
  assert.equal(filterScheduleSideRows(rows, "all", "collection").length, 2, "All days keeps only rows with that side schedule");
  assert.equal(scheduleSideSummary(filterScheduleSideRows(rows, "TUES", "collection"), "TUES", "collection"), "2 confirmed barangays with collection on Tuesday");
  assert.equal(scheduleSideSummary(filterScheduleSideRows(rows, "all", "dumping"), "all", "dumping"), "2 confirmed barangays with a dumping schedule");
});
