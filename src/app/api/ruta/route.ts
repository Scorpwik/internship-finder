import { estimateTravel } from "@/lib/osrm"

export async function GET(request: Request) {
  const url = new URL(request.url)
  const from = parsePair(url.searchParams.get("from"))
  const to = parsePair(url.searchParams.get("to"))
  if (!from || !to) {
    return Response.json({ error: "Coordenadas inválidas." }, { status: 400 })
  }
  return Response.json(await estimateTravel(from, to))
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
