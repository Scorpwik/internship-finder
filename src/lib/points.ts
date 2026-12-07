import { ANCHORS, CATALOG, NEIGHBORHOODS } from "./housing"
import type { PersonId, Place, UserListing } from "./types"

export interface NamedPoint {
  id: string
  name: string
  city: string
  lat: number
  lng: number
  personId: PersonId | "ambos"
  kind: "lugar" | "ancla" | "barrio" | "vivienda"
}

export function collectPoints(places: Place[], listings: UserListing[]): NamedPoint[] {
  const fromPlaces: NamedPoint[] = places.flatMap((place) => {
    if (place.lat == null || place.lng == null) return []
    return [{
      id: place.id,
      name: place.name,
      city: place.city,
      lat: place.lat,
      lng: place.lng,
      personId: place.personId,
      kind: "lugar" as const,
    }]
  })
  const anchors: NamedPoint[] = ANCHORS.map((item) => ({
    id: item.id,
    name: item.name,
    city: item.destinationId,
    lat: item.lat,
    lng: item.lng,
    personId: item.personId,
    kind: "ancla" as const,
  }))
  const areas: NamedPoint[] = NEIGHBORHOODS.map((item) => ({
    id: item.id,
    name: item.name,
    city: item.destinationId,
    lat: item.lat,
    lng: item.lng,
    personId: "ambos" as const,
    kind: "barrio" as const,
  }))
  const homes: NamedPoint[] = listings.flatMap((item) => {
    if (item.lat == null || item.lng == null) return []
    return [{
      id: item.id,
      name: item.title,
      city: item.neighborhood || item.destinationId,
      lat: item.lat,
      lng: item.lng,
      personId: item.personId,
      kind: "vivienda" as const,
    }]
  })
  const researched: NamedPoint[] = CATALOG.flatMap((item) => {
    if (item.lat == null || item.lng == null || item.kind === "nota") return []
    return [{
      id: item.id,
      name: item.title,
      city: item.neighborhood || item.destinationId,
      lat: item.lat,
      lng: item.lng,
      personId: item.personId,
      kind: "vivienda" as const,
    }]
  })
  return [...fromPlaces, ...anchors, ...areas, ...homes, ...researched]
}

export function findPoint(points: NamedPoint[], id: string): NamedPoint | null {
  return points.find((item) => item.id === id) ?? null
}
