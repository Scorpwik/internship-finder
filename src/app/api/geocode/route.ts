interface Hit {
  lat: number
  lng: number
  label: string
  source: "Nominatim" | "ArcGIS"
}

const lastCall = { at: 0 }

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.replace(/[\u0000-\u001F]/g, "").trim()
  if (!query || query.length < 3) {
    return Response.json({ error: "Escribe una dirección más completa." }, { status: 400 })
  }
  if (query.length > 180) {
    return Response.json({ error: "La búsqueda es demasiado larga." }, { status: 400 })
  }
  const wait = 1100 - (Date.now() - lastCall.at)
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
  lastCall.at = Date.now()

  const nominatim = await fromNominatim(query)
  if (nominatim.length > 0) return Response.json({ source: "Nominatim", results: nominatim })
  const arcgis = await fromArcGis(query)
  if (arcgis.length > 0) {
    return Response.json({
      source: "ArcGIS",
      note: "Nominatim no respondió. Estos puntos vienen de ArcGIS y pueden caer sobre la calle, no sobre el edificio.",
      results: arcgis,
    })
  }
  return Response.json({ error: "No encontré esa dirección. Prueba con ciudad y país, o marca el punto en el mapa.", results: [] }, { status: 404 })
}

async function fromNominatim(query: string): Promise<Hit[]> {
  const endpoint = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(query)}`
  try {
    const response = await fetch(endpoint, {
      headers: {
        "User-Agent": "PlanetaPasantias/1.0 (plan de pasantias; uso educativo)",
        "Accept-Language": "es",
      },
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) return []
    const data = (await response.json()) as { lat?: string; lon?: string; display_name?: string }[]
    return data.flatMap((item) => {
      const lat = Number(item.lat)
      const lng = Number(item.lon)
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return []
      return [{ lat, lng, label: item.display_name || query, source: "Nominatim" as const }]
    })
  } catch {
    return []
  }
}

async function fromArcGis(query: string): Promise<Hit[]> {
  const endpoint = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?f=json&maxLocations=5&singleLine=${encodeURIComponent(query)}`
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(8000) })
    if (!response.ok) return []
    const data = (await response.json()) as {
      candidates?: { address?: string; location?: { x?: number; y?: number } }[]
    }
    return (data.candidates ?? []).flatMap((item) => {
      const lat = item.location?.y
      const lng = item.location?.x
      if (lat == null || lng == null) return []
      return [{ lat, lng, label: item.address || query, source: "ArcGIS" as const }]
    })
  } catch {
    return []
  }
}
