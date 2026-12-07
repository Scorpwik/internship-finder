import { flightMinutes, haversineKm, walkingMinutes } from "./geo"
import type { TravelEstimate } from "./types"

export async function estimateTravel(from: { lat: number; lng: number }, to: { lat: number; lng: number }): Promise<TravelEstimate> {
  const km = haversineKm(from.lat, from.lng, to.lat, to.lng)
  const walk = walkingMinutes(km)
  const flight = flightMinutes(km)
  const body: TravelEstimate = {
    km,
    driving: null,
    walking: walk == null ? null : { minutes: walk, source: "estimado" },
    flight: flight == null ? null : { minutes: flight, source: "estimado" },
    note: "Tiempos estimados. No son un itinerario ni un compromiso de ruta.",
  }
  if (km < 0.4 || km > 450) return body
  const endpoint = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(8000) })
    if (!response.ok) return body
    const data = (await response.json()) as { routes?: { duration?: number; distance?: number }[] }
    const route = data.routes?.[0]
    if (route?.duration && route.distance) {
      body.driving = { minutes: Math.round(route.duration / 60), km: route.distance / 1000, source: "OSRM" }
    }
  } catch {
    body.note = "OSRM no respondió. La distancia en línea recta sí está calculada. El tiempo, si aparece, es un estimado."
  }
  return body
}
