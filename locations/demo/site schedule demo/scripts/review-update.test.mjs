import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseScheduleFile, createScheduleExport } from '../src/data/scheduleEdits.js';
import { reviewedScheduleText } from '../src/data/reviewSchedules.js';
import { buildScheduleModel } from '../src/data/scheduleModel.js';
import { getAvailableReviewedPins } from '../src/data/reviewPinMatching.js';

const update = { confirmed_barangay_count: 50, pending_assignments: [{ barangay: 'Irisan' }] };
const imported = parseScheduleFile({ schedule: [], confirmed_site_update: update });
assert.deepEqual(imported.confirmedSiteUpdate, update);
const exported = createScheduleExport({ version: 'v8', basedOn: 'v7', schedule: [], mapFeatures: [], confirmedSiteUpdate: imported.confirmedSiteUpdate });
assert.deepEqual(parseScheduleFile(exported).confirmedSiteUpdate, update);
assert.deepEqual(parseScheduleFile([]).schedule, []);
const retainedLine = { id: 'retained-line', feature_type: 'firing_line', coordinates: [[16, 120], [17, 120]] };
assert.deepEqual(parseScheduleFile(createScheduleExport({ version: 'v8', basedOn: 'v7', schedule: [], mapFeatures: [retainedLine] })).mapFeatures, [retainedLine]);
const pin = { site_name: 'Reviewed', review_pin_id: 'pin-1', manual_override: true, latitude: 16, longitude: 120,
  schedule: [{ 'pick-up': [{ day: 'Monday', time: '5:00 AM' }, { day: 'Thursday' }], 'drop-off': { day: 'Everyday', time: '7 PM' } }] };
assert.equal(reviewedScheduleText(pin, 'pick-up', 'Monday'), 'Monday 5:00 AM');
assert.equal(reviewedScheduleText(pin, 'pick-up', 'Thursday'), 'Thursday');
assert.equal(reviewedScheduleText(pin, 'drop-off'), 'Everyday 7 PM');
const model = buildScheduleModel([{ driver: { name: 'A' }, schedule: [{ day: 'Monday', area: {
  name: 'Route', details: [{ barangay: 'Test', 'pick up time': 'OLD TIME', sites: [pin] }],
} }] }], { barangays: ['Test'], sites: [] });
assert.equal(model.drivers[0].days.Monday[0].areas[0].sites[0].pickupTime, 'Monday 5:00 AM');
assert.equal(model.drivers[0].days.Monday[0].areas[0].sites[0].barangayConfirmed, false);
const confirmedModel = buildScheduleModel([{ driver: 'A', schedule: [{ day: 'Monday', area: {
  name: 'Route', details: [{ barangay: 'Test', sites: [{ ...pin, review: { is_brgy_confirmed: false } },
    { ...pin, barangay: 'Other', review: { is_brgy_confirmed: true } }] }],
} }] }], { barangays: ['Test', 'Other'], sites: [] }, 'v7', {}, [{ name: 'Test' }]);
const confirmationSites = confirmedModel.drivers[0].days.Monday[0].areas[0].sites;
assert.equal(confirmationSites[0].barangayConfirmed, true);
assert.equal(confirmationSites[1].barangayConfirmed, false);
console.log('Review update import/export preservation passed');

const reviewedBarangays = [{ name: 'Test', pins: [{ id: 'corrected', name: 'Corrected Camp site',
  sourceNames: ['Old wrong pin'],
  latitude: 16.4, longitude: 120.6, sourceStatus: 'active', review: { is_brgy_confirmed: true },
  schedule: [{ 'pick-up': [{ day: 'Friday', time: '6 AM' }] }], remarks: 'Corrected location' }] }];
const referenceModel = buildScheduleModel([{ driver: 'A', schedule: [{ day: 'Tuesday', area: {
  name: 'Route', details: [{ barangay: 'Test', sites: [{ site_name: 'Old wrong pin' }] },
    { barangay: 'Other', sites: [{ site_name: 'Old unconfirmed pin' }] }],
} }] }], { barangays: ['Test', 'Other'], sites: [] }, 'v6', {}, reviewedBarangays);
const referenceAreas = referenceModel.drivers[0].days.Tuesday[0].areas;
assert.equal(referenceAreas[0].sites[0].siteName, 'Corrected Camp site');
assert.equal(referenceAreas[0].sites[0].barangayConfirmed, true);
assert.equal(referenceAreas[0].sites[0].isBarangayReference, true);
assert.equal(referenceAreas[1].sites.length, 1);
assert.equal(referenceAreas[1].sites[0].siteName, 'Old unconfirmed pin');

const actualCatalog = JSON.parse(readFileSync(new URL('../public/data/maps/confirmed_barangay_sites_nov26.json', import.meta.url), 'utf8'));
const actualV6 = JSON.parse(readFileSync(new URL('../public/data/schedules/driver_schedule_v6.json', import.meta.url), 'utf8'));
const actualModel = buildScheduleModel(actualV6, { barangays: actualCatalog.barangays.map((b) => b.name), sites: [] }, 'v6', {}, actualCatalog.barangays);
const dacwag = actualModel.drivers.find((driver) => /dacwag/i.test(driver.name) && /eric/i.test(driver.name));
assert.ok(dacwag, 'Dacwag Eric must exist');
const camp7 = actualCatalog.barangays.find((b) => b.name === 'Camp 7');
const campAreas = dacwag.days.Tuesday.flatMap((entry) => entry.areas).filter((area) => area.barangay === 'Camp 7');
assert.ok(campAreas.length > 0, 'Dacwag Tuesday must reference Camp 7');
for (const area of campAreas) {
  const originalDacwag = actualV6.find((driver) => /dacwag/i.test(driver.driver.name) && /eric/i.test(driver.driver.name));
  const originalArea = originalDacwag.schedule.find((entry) => entry.day === 'Tuesday').area.details.find((detail) => detail.barangay === 'Camp 7');
  assert.equal(area.sites.length, 7);
  assert.deepEqual(area.sites.map((site) => site.original_schedule_site.site_name), originalArea.sites.map((site) => site.site_name));
  assert.ok(area.sites.every((site) => site.barangayConfirmed && site.isBarangayReference));
  for (const [index, site] of area.sites.entries()) {
    const corrected = camp7.pins.find((pin) => pin.id === site.review_pin_id);
    assert.ok(corrected);
    assert.equal(site.siteName, corrected.name);
    assert.equal(site.latitude, Number(corrected.latitude));
    assert.deepEqual(site.schedule, corrected.schedule);
  }
}
const baselineModel = buildScheduleModel(actualV6, { barangays: actualCatalog.barangays.map((b) => b.name), sites: [] });
function routeStructure(model) {
  return model.drivers.map((driver) => ({ name: driver.name, type: driver.type, truck: driver.truck,
    days: Object.fromEntries(Object.entries(driver.days).map(([day, entries]) => [day, entries.map((entry) => ({
      time: entry.time, areaName: entry.areaName, areas: entry.areas.map((area) => ({
        barangay: area.barangay, areaName: area.areaName, sourceRef: area.sourceRef,
        pickupTime: area.pickupTime, siteCount: area.sites.length,
      })),
    }))])),
  }));
}
assert.deepEqual(routeStructure(actualModel), routeStructure(baselineModel));
console.log('Dacwag Eric Tuesday: exactly 7 original stops updated; all driver/day/area site counts preserved');
const choicePin = { id: 'ok', name: 'Allowed', latitude: 16, longitude: 120, review: { is_brgy_confirmed: true } };
const choiceData = [{ name: 'Test', pins: [choicePin,
  { ...choicePin, id: 'unconfirmed', review: { is_brgy_confirmed: false } },
  { ...choicePin, id: 'removed', sourceStatus: 'removed' },
  { ...choicePin, id: 'removed-status', statusType: 'Removed collection point' },
  { ...choicePin, id: 'invalid', latitude: 999 },
] }];
assert.deepEqual(getAvailableReviewedPins(choiceData, 'Test').map((pin) => pin.id), ['ok']);
assert.equal(getAvailableReviewedPins(choiceData, 'Other').length, 0);
assert.equal(getAvailableReviewedPins(choiceData, 'Test', [{ review_pin_id: 'ok' }]).length, 0);
console.log('Pin picker: only confirmed, active, valid pins in selected barangay; duplicates rejected');
