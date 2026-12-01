function label(value) {
  return typeof value === "string" ? value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase() : "";
}

export function getAvailableReviewedPins(barangays, barangayName, existingSites = []) {
  const barangay = (barangays ?? []).find((item) => label(item.name) === label(barangayName));
  return (barangay?.pins ?? []).filter((pin) => pin.review?.is_brgy_confirmed === true &&
    pin.sourceStatus !== "removed" && !/^removed\b/i.test(pin.statusType ?? "") &&
    Number.isFinite(pin.latitude) && Number.isFinite(pin.longitude) &&
    pin.latitude >= -90 && pin.latitude <= 90 && pin.longitude >= -180 && pin.longitude <= 180 &&
    !existingSites.some((site) => site.review_pin_id === pin.id));
}

export function matchReviewedPin(original, pins) {
  if (!Array.isArray(pins)) return null;
  const identity = original.review_pin_id || original.id;
  const name = label(original.site_name);
  const strategies = [
    (pin) => Boolean(identity) && pin.id === identity,
    (pin) => Boolean(name) && (pin.sourceNames ?? []).some((source) => label(source) === name),
    (pin) => Boolean(name) && label(pin.name || pin.site_name) === name,
    (pin) => original.latitude != null && original.longitude != null && original.latitude !== "" && original.longitude !== ""
      && Number.isFinite(Number(original.latitude)) && Number.isFinite(Number(original.longitude))
      && pin.latitude != null && pin.longitude != null
      && Number(original.latitude) === Number(pin.latitude) && Number(original.longitude) === Number(pin.longitude),
  ];
  for (const strategy of strategies) {
    const matches = pins.filter(strategy);
    if (matches.length === 1) return matches[0];
    if (matches.length > 1) return null;
  }
  return null;
}
