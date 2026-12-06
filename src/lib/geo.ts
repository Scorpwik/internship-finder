/** Great-circle distance in kilometres. */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const radius = 6371
  const a1 = toRad(lat1)
  const a2 = toRad(lat2)
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a1) * Math.cos(a2) * Math.sin(dLng / 2) ** 2
  return 2 * radius * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function flightMinutes(km: number): number | null {
  if (km < 180) return null
  return Math.round((km / 750) * 60 + 90)
}

export function walkingMinutes(km: number): number | null {
  if (km <= 0 || km > 2.5) return null
  return Math.max(1, Math.round((km / 4.5) * 60))
}

export function arcAltitude(km: number): number {
  if (km < 25) return 0.06
  if (km < 80) return 0.1
  return 0.22
}

function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180
}
