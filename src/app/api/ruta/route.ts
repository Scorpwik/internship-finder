import { flightMinutes, haversineKm, walkingMinutes } from "@/lib/geo"
import type { TravelEstimate } from "@/lib/types"

export async function GET(request: Request) {
  const url = new URL(request.url)
  const from = parsePair(url.searchParams.get("from"))
  const to = parsePair(url.searchParams.get("to"))
  if (!from || !to) {
    return Response.json({ error: "Coordenadas inválidas." }, { status: 400 })
  }
  const km = haversineKm(from.lat, from.lng, to.lat, to.lng)
  const body: TravelEstimate = {
    km,
    driving: null,
    walking: walkingMinutes(km) == null ? null : { minutes: walkingMinutes(km)!, source: "estimado" },
    flight: flightMinutes(km) == null ? null : { minutes: flightMinutes(km)!, source: "estimado" },
    note: "Tiempos estimados. No son un itinerario ni un compromiso de ruta.",
  }
  if (km >= 0.4 && km <= 450) {
    const endpoint = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`
    try {
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(8000) })
      if (response.ok) {
        const data = (await response.json()) as {
          routes?: { duration?: number; distance?: number }[]
        }
        const route = data.routes?.[0]
        if (route?.duration && route.distance) {
          body.driving = {
            minutes: Math.round(route.duration / 60),
            km: route.distance / 1000,
            source: "OSRM",
          }
        }
      }
    } catch {
      body.note = "OSRM no respondió. La distancia en línea recta sí está calculada. El tiempo, si aparece, es un estimado."
    }
  }
  return Response.json(body)
}

function parsePair(value: string | null): { lat: number; lng: number } | null {
  if (!value) return null
  const [latRaw, lngRaw] = value.split(",")
  const lat = Number(latRaw)
  const lng = Number(lngRaw)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
  return { lat, lng }
}
