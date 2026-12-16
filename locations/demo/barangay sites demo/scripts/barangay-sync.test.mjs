import assert from "node:assert/strict";
import test from "node:test";
import {
  buildSelectiveReviewExport,
  mergeImportedReview,
  previewBarangayMerge,
} from "../src/features/json-library/services/barangaySync.js";
import { normalizeReviewData } from "../src/features/json-library/services/reviewRepository.js";

function barangay(name, overrides = {}) {
  return {
    id: `barangay-${name.toLowerCase()}`,
    name,
    puroks: ["Purok 1"],
    notes: "",
    confirmed: false,
    confirmationContact: null,
    updatedAt: "2026-12-01T08:00:00.000Z",
    pins: [{ id: `${name.toLowerCase()}-pin-1`, name: `${name} Site 1`, latitude: 16.4, longitude: 120.6, schedule: [], notes: "" }],
    firingLines: [],
    ...overrides,
  };
}

function review(barangays, activityLog = []) {
  return {
    schemaVersion: 1,
    source: "locations/data/jsons/barangays/barangay_sites_v2.json",
    jsonSource: { name: "barangay_sites_v2.json", kind: "Bundled source" },
    barangays,
    activityLog,
  };
}

test("selective export keeps only chosen barangays and their activity", () => {
  const source = review([
    barangay("Alpha"),
    barangay("Beta", { confirmed: true }),
    barangay("Gamma"),
  ], [
    { id: "a1", barangayId: "barangay-alpha", barangayName: "Alpha", action: "Updated collection-site pin", timestamp: "2026-12-02T00:00:00.000Z" },
    { id: "a2", barangayId: "barangay-beta", barangayName: "Beta", action: "Confirmed barangay information", timestamp: "2026-12-02T00:00:00.000Z" },
    { id: "a3", barangayId: "all", barangayName: "JSON library", action: "Added JSON to review library", timestamp: "2026-12-01T00:00:00.000Z" },
  ]);
  const original = structuredClone(source);

  const exported = buildSelectiveReviewExport(source, ["Alpha", "Beta"], "2026-12-16T10:00:00.000Z");

  assert.deepEqual(exported.barangays.map((item) => item.name), ["Alpha", "Beta"]);
  assert.deepEqual(exported.activityLog.map((entry) => entry.id), ["a1", "a2", "a3"]);
  assert.equal(exported.partialExport, true);
  assert.deepEqual(exported.exportedBarangayNames, ["Alpha", "Beta"]);
  assert.equal(exported.exportedAt, "2026-12-16T10:00:00.000Z");
  assert.deepEqual(source, original, "Exporting must not mutate the active review");
  assert.throws(() => buildSelectiveReviewExport(source, ["Missing"]), /Select at least one barangay/);

  const normalized = normalizeReviewData(JSON.parse(JSON.stringify(exported)));
  assert.equal(normalized.partialExport, true);
  assert.deepEqual(normalized.barangays.map((item) => item.name), ["Alpha", "Beta"]);
});

test("merge preview distinguishes new, update, unchanged, and newer local edits", () => {
  const local = review([
    barangay("Alpha"),
    barangay("Beta", { notes: "Local note", updatedAt: "2026-12-15T09:00:00.000Z" }),
    barangay("Gamma"),
  ]);
  const incoming = review([
    barangay("Alpha", { confirmed: true, updatedAt: "2026-12-14T09:00:00.000Z" }),
    barangay("Beta", { notes: "Imported older note", updatedAt: "2026-12-14T09:00:00.000Z" }),
    barangay("Gamma", { updatedAt: "2026-12-14T09:00:00.000Z" }),
    barangay("Delta"),
  ]);
  incoming.exportedAt = "2026-12-14T10:00:00.000Z";

  const preview = previewBarangayMerge(local.barangays, incoming);
  const byName = Object.fromEntries(preview.items.map((item) => [item.name, item]));

  assert.equal(byName.Alpha.status, "update");
  assert.equal(byName.Alpha.localNewer, false);
  assert.equal(byName.Alpha.recommended, true);
  assert.equal(byName.Beta.status, "update");
  assert.equal(byName.Beta.localNewer, true, "A local edit newer than the import is flagged");
  assert.equal(byName.Beta.recommended, false, "Newer local edits are unchecked by default");
  assert.equal(byName.Gamma.status, "unchanged");
  assert.equal(byName.Delta.status, "new");
  assert.deepEqual(preview.counts, { new: 1, update: 2, unchanged: 1, newerLocal: 1 });
});

test("merge applies selected barangays only, preserves local ids, and logs the sync", () => {
  const local = review([
    barangay("Alpha", { pins: [barangay("Alpha").pins[0], { id: "alpha-pin-2", name: "Second site", latitude: 16.41, longitude: 120.61 }] }),
    barangay("Beta", { notes: "Keep this local note", updatedAt: "2026-12-15T09:00:00.000Z" }),
    barangay("Gamma"),
  ]);
  const incoming = review([
    barangay("Alpha", { confirmed: true, pins: [barangay("Alpha").pins[0]], updatedAt: "2026-12-14T09:00:00.000Z" }),
    barangay("Beta", { notes: "Imported older note", updatedAt: "2026-12-14T09:00:00.000Z" }),
    barangay("Delta", { id: "different-id-delta" }),
  ]);
  incoming.exportedAt = "2026-12-14T10:00:00.000Z";

  const { review: merged, summary } = mergeImportedReview(
    local,
    incoming,
    "phone-sync.json",
    ["Alpha", "Delta"],
    "2026-12-16T12:00:00.000Z",
  );
  const byName = Object.fromEntries(merged.barangays.map((item) => [item.name, item]));

  assert.deepEqual(summary, {
    added: 1,
    updated: 1,
    unchanged: 0,
    changed: 2,
    mergedNames: ["Alpha", "Delta"],
  });
  assert.equal(byName.Alpha.id, "barangay-alpha", "Matched barangay keeps its local id");
  assert.equal(byName.Alpha.confirmed, true);
  assert.equal(byName.Alpha.pins.length, 1, "Imported deletions inside a merged barangay are applied");
  assert.equal(byName.Beta.notes, "Keep this local note", "Unselected barangay is untouched");
  assert.equal(byName.Gamma.notes, "");
  assert.equal(byName.Delta.name, "Delta");
  assert.equal(merged.barangays.length, 4);
  assert.equal(merged.activityLog[0].action, "Synced imported barangays");
  assert.match(merged.activityLog[0].details, /1 updated, 1 added/);
  assert.equal(local.barangays.find((item) => item.name === "Alpha").pins.length, 2, "Local review object is not mutated");
});

test("merging an identical selection does not change or log anything", () => {
  const local = review([barangay("Alpha"), barangay("Beta")]);
  const incoming = review([barangay("Alpha"), barangay("Beta")]);
  const { review: merged, summary } = mergeImportedReview(local, incoming, "same.json", ["Alpha"]);

  assert.equal(summary.changed, 0);
  assert.equal(summary.unchanged, 1);
  assert.equal(merged, local);
  assert.equal(merged.activityLog.length, 0);
});

test("round trip from device export to another device merges only the chosen interviews", () => {
  const desktop = review([
    barangay("Alpha"),
    barangay("Beta"),
    barangay("Gamma"),
  ]);
  const phone = structuredClone(desktop);
  phone.barangays.find((item) => item.name === "Alpha").notes = "Interviewed on phone";
  phone.barangays.find((item) => item.name === "Alpha").confirmed = true;
  phone.barangays.find((item) => item.name === "Beta").notes = "Also edited on phone";
  phone.barangays.find((item) => item.name === "Alpha").updatedAt = "2026-12-15T15:00:00.000Z";
  phone.barangays.find((item) => item.name === "Beta").updatedAt = "2026-12-15T15:00:00.000Z";
  phone.barangays.find((item) => item.name === "Gamma").notes = "Edited separately";

  const partial = buildSelectiveReviewExport(phone, ["Alpha"], "2026-12-15T16:00:00.000Z");
  const imported = normalizeReviewData(JSON.parse(JSON.stringify(partial)));
  const preview = previewBarangayMerge(desktop.barangays, imported);
  assert.deepEqual(preview.items.map((item) => [item.name, item.status]), [["Alpha", "update"]]);

  const { review: synced } = mergeImportedReview(desktop, imported, "phone.json", ["Alpha"], "2026-12-16T08:00:00.000Z");
  const syncedByName = Object.fromEntries(synced.barangays.map((item) => [item.name, item]));

  assert.equal(syncedByName.Alpha.notes, "Interviewed on phone");
  assert.equal(syncedByName.Alpha.confirmed, true);
  assert.equal(syncedByName.Beta.notes, "", "Beta stayed on the phone and was not exported");
  assert.equal(syncedByName.Gamma.notes, "", "Unrelated local edits are kept");
  assert.equal(synced.barangays.length, 3);
});
