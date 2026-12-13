/** Approximate great-circle distance between coordinates in decimal degrees. */
export function straightLineDistanceKm(fromLat: number, fromLon: number, toLat: number, toLon: number) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latDelta = radians(toLat - fromLat);
  const lonDelta = radians(toLon - fromLon);
  const value = Math.sin(latDelta / 2) ** 2
    + Math.cos(radians(fromLat)) * Math.cos(radians(toLat)) * Math.sin(lonDelta / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(value)));
}
