/** Calcul de distance haversine en km */
export function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

/** Estimation ETA en minutes (vitesse moyenne 30km/h en ville) */
export function estimateETA(distanceKm, avgSpeedKmh = 30) {
  if (!distanceKm || distanceKm <= 0) return 0;
  return Math.round((distanceKm / avgSpeedKmh) * 60);
}
