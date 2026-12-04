// Approximate Baguio City extent used to clamp the driver/site map viewport.
// This is a pan/zoom limit, not an official administrative boundary dataset.
export const BAGUIO_CITY_MAX_BOUNDS = [
  [16.34, 120.52],
  [16.47, 120.67],
];

export const BAGUIO_CITY_MAP_OPTIONS = {
  maxBounds: BAGUIO_CITY_MAX_BOUNDS,
  maxBoundsViscosity: 1,
  minZoom: 13,
};
