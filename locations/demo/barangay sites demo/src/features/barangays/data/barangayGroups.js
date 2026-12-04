import { hasMapCoordinates } from "../../../shared/utils/reviewFormatting.js";
import { assignedCluster } from "./clusterColors.js";

// The overview map now groups barangays by review category instead of draft
// proximity clusters. Bida Barangays keeps its existing meaning: barangays
// without a draft-cluster assignment. Categories overlap, so a Bida barangay
// is still included in Confirmed or Unconfirmed.
export const BARANGAY_GROUPS = [
  { id: "bida", name: "Bida Barangays", color: "#7c5cbf" },
  { id: "confirmed", name: "Confirmed", color: "#2f8a57" },
  { id: "unconfirmed", name: "Unconfirmed", color: "#d9822b" },
];

export function isBidaBarangay(barangay) {
  return !assignedCluster(barangay.name);
}

export function inBarangayGroup(barangay, groupId) {
  if (groupId === "bida") return isBidaBarangay(barangay);
  if (groupId === "confirmed") return Boolean(barangay.confirmed);
  if (groupId === "unconfirmed") return !barangay.confirmed;
  return true;
}

export function barangayGroup(barangay) {
  if (isBidaBarangay(barangay)) return BARANGAY_GROUPS[0];
  return barangay.confirmed ? BARANGAY_GROUPS[1] : BARANGAY_GROUPS[2];
}

export function barangayGroupName(barangay) {
  return barangayGroup(barangay).name;
}

export function barangayGroupColor(barangay) {
  return barangayGroup(barangay).color;
}

export function buildBarangayGroupSummaries(barangays) {
  return BARANGAY_GROUPS.map((group) => {
    const items = barangays.filter((barangay) => inBarangayGroup(barangay, group.id));
    return {
      id: group.id,
      name: group.name,
      color: group.color,
      barangays: [...items].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
      barangayCount: items.length,
      siteCount: items.reduce((sum, item) => sum + item.pins.length, 0),
      mappedCount: items.reduce((sum, item) => sum + item.pins.filter(hasMapCoordinates).length, 0),
      confirmedCount: items.filter((item) => item.confirmed).length,
    };
  });
}
