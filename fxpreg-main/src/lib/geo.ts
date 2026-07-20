export interface OfficePoint {
  lat: number
  lon: number
}

// Fast Haversine distance in km
export function distanceKm(a: OfficePoint, b: OfficePoint): number {
  const toRad = (deg: number) => deg * Math.PI / 180
  const dLat = toRad(b.lat - a.lat)
  const dLon = toRad(b.lon - a.lon)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  
  const h = Math.sin(dLat/2)**2 + Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLon/2)**2
  return 6371 * 2 * Math.asin(Math.sqrt(h))
}

// Get nearest offices (fast for < 10,000 offices)
export function nearestOffices<T extends OfficePoint>(
  origin: OfficePoint,
  offices: T[],
  limit = 10
): (T & { distanceKm: number })[] {
  return offices
    .map(o => ({ ...o, distanceKm: distanceKm(origin, o) }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit)
}
