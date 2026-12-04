// Approximate Baguio City extent. The map is clamped to this box so panning and
// zooming out cannot leave the city area. This is a viewport limit only; it is
// not an official administrative boundary dataset.
export const BAGUIO_CITY_MAX_BOUNDS = [
  [16.34, 120.52],
  [16.47, 120.67],
];

export const BAGUIO_CITY_MAP_OPTIONS = {
  maxBounds: BAGUIO_CITY_MAX_BOUNDS,
  maxBoundsViscosity: 1,
  minZoom: 13,
};
