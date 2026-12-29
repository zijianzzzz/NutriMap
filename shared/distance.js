'use strict';

const EARTH_RADIUS_KM = 6371.0088;
const RAD = Math.PI / 180;

// MySQL DECIMAL columns and HTML inputs both arrive as strings.
// Keep missing values distinct from the equator and prime meridian.
function coordinate(value, limit) {
  if (value == null) return null;
  if (typeof value === 'string') {
    value = value.trim();
    if (!value) return null;
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value)) return NaN;
    value = Number(value);
  }
  return Number.isFinite(value) && Math.abs(value) <= limit ? value : NaN;
}

function parseOrigin(latitude, longitude) {
  const lat = coordinate(latitude, 90);
  const lon = coordinate(longitude, 180);
  if (lat === null && lon === null) return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new RangeError('Enter both latitude (−90 to 90) and longitude (−180 to 180), or leave both blank.');
  }
  return { latitude: lat, longitude: lon };
}

// Haversine great-circle distance, not road distance. Clamp rounding errors
// near opposite points on the globe before evaluating the square roots.
function distanceKm(origin, store) {
  const lat = coordinate(store.latitude, 90);
  const lon = coordinate(store.longitude, 180);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  const dLat = (lat - origin.latitude) * RAD;
  const dLon = ((lon - origin.longitude) % 360) * RAD;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(origin.latitude * RAD) * Math.cos(lat * RAD) * Math.sin(dLon / 2) ** 2;
  const h = Math.min(1, Math.max(0, a));
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function rankStores(stores, origin) {
  if (!origin) return stores;
  // Sort fresh rows at full precision. Equal distances retain the input order.
  return stores.map(store => ({ ...store, distance_km: distanceKm(origin, store) }))
    .sort((a, b) => {
      if (a.distance_km === null) return b.distance_km === null ? 0 : 1;
      if (b.distance_km === null) return -1;
      return a.distance_km - b.distance_km;
    });
}

module.exports = { parseOrigin, rankStores };
