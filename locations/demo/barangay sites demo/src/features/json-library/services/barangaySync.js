import { createId } from "./reviewRepository.js";

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonicalize(value[key])]));
  }
  return value;
}

function comparableBarangay(barangay) {
  const { id, updatedAt, ...content } = barangay;
  return JSON.stringify(canonicalize(content));
}

function validImportedTimestamp(barangay, exportedAt) {
  const candidate = barangay?.updatedAt || exportedAt;
  return typeof candidate === "string" && !Number.isNaN(new Date(candidate).getTime()) ? candidate : "";
}

// Builds a schemaVersion 1 review export that keeps only the chosen barangays.
// It stays importable through the normal Add JSON flow as well as the merge flow.
export function buildSelectiveReviewExport(review, selectedNames, exportedAt = new Date().toISOString()) {
  const names = new Set((selectedNames ?? []).map((name) => String(name ?? "").trim()).filter(Boolean));
  const barangays = (review?.barangays ?? []).filter((barangay) => names.has(barangay.name));
  if (barangays.length === 0) throw new Error("Select at least one barangay to export.");
  const selectedIds = new Set(barangays.map((barangay) => barangay.id));
  const selectedNamesSet = new Set(barangays.map((barangay) => barangay.name));
  const activityLog = (review?.activityLog ?? []).filter((entry) =>
    entry.barangayId === "all" || selectedIds.has(entry.barangayId) || selectedNamesSet.has(entry.barangayName));
  return {
    ...review,
    barangays,
    activityLog,
    exportedAt,
    partialExport: true,
    exportedBarangayNames: barangays.map((barangay) => barangay.name),
  };
}

export function previewBarangayMerge(localBarangays, importedReview) {
  const localByName = new Map((localBarangays ?? []).map((barangay) => [barangay.name, barangay]));
  const exportedAt = typeof importedReview?.exportedAt === "string" ? importedReview.exportedAt : "";
  const items = (importedReview?.barangays ?? []).map((incoming) => {
    const local = localByName.get(incoming.name) ?? null;
    if (!local) {
      return { name: incoming.name, status: "new", localNewer: false, recommended: true, incoming, local: null };
    }
    if (comparableBarangay(local) === comparableBarangay(incoming)) {
      return { name: incoming.name, status: "unchanged", localNewer: false, recommended: false, incoming, local };
    }
    const importedTimestamp = validImportedTimestamp(incoming, exportedAt);
    const localNewer = Boolean(
      local.updatedAt && importedTimestamp &&
      new Date(local.updatedAt).getTime() > new Date(importedTimestamp).getTime(),
    );
    return {
      name: incoming.name,
      status: "update",
      localNewer,
      recommended: !localNewer,
      incoming,
      local,
      importedUpdatedAt: importedTimestamp,
      localUpdatedAt: local.updatedAt ?? "",
    };
  });
  const counts = {
    new: items.filter((item) => item.status === "new").length,
    update: items.filter((item) => item.status === "update").length,
    unchanged: items.filter((item) => item.status === "unchanged").length,
    newerLocal: items.filter((item) => item.localNewer).length,
  };
  return { items, counts };
}

export function mergeImportedReview(currentReview, importedReview, fileName, selectedNames, timestamp = new Date().toISOString()) {
  const allowed = new Set((selectedNames ?? []).map((name) => String(name ?? "").trim()).filter(Boolean));
  const importedByName = new Map(
    (importedReview?.barangays ?? [])
      .filter((barangay) => allowed.has(barangay.name))
      .map((barangay) => [barangay.name, barangay]),
  );
  const existingIds = new Set((currentReview?.barangays ?? []).map((barangay) => barangay.id));
  const mergedNames = [];
  let added = 0;
  let updated = 0;
  let unchanged = 0;

  const barangays = (currentReview?.barangays ?? []).map((local) => {
    const incoming = importedByName.get(local.name);
    if (!incoming) return local;
    importedByName.delete(local.name);
    if (comparableBarangay(local) === comparableBarangay(incoming)) {
      unchanged += 1;
      return local;
    }
    updated += 1;
    mergedNames.push(local.name);
    return { ...incoming, id: local.id, updatedAt: timestamp };
  });

  for (const incoming of importedByName.values()) {
    let id = incoming.id;
    if (existingIds.has(id)) id = createId("barangay");
    existingIds.add(id);
    added += 1;
    mergedNames.push(incoming.name);
    barangays.push({ ...incoming, id, updatedAt: timestamp });
  }

  const changed = added + updated;
  const summary = { added, updated, unchanged, changed, mergedNames };
  if (changed === 0) return { review: currentReview, summary };

  const entry = {
    id: createId("activity"),
    timestamp,
    action: "Synced imported barangays",
    itemType: "Sync import",
    itemName: fileName || "Imported review JSON",
    barangayId: "all",
    barangayName: mergedNames.length === 1 ? mergedNames[0] : "Multiple barangays",
    details: `${updated} updated, ${added} added${unchanged ? `, ${unchanged} already up to date` : ""}; other local barangays kept unchanged`,
  };
  return {
    review: {
      ...currentReview,
      updatedAt: timestamp,
      barangays,
      activityLog: [entry, ...(currentReview?.activityLog ?? [])].slice(0, 500),
    },
    summary,
  };
}
