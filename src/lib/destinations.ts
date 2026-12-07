import type { CountryCode } from "./types"

export interface Destination {
  id: string
  country: CountryCode
  countryName: string
  city: string
  lat: number
  lng: number
  /** City names that belong to this metro area, as they appear on places. */
  cities: string[]
}

export const DESTINATIONS: Destination[] = [
  {
    id: "medellin",
    country: "CO",
    countryName: "Colombia",
    city: "Medellín",
    lat: 6.2442,
    lng: -75.5812,
    cities: ["medellín", "medellin", "envigado", "sabaneta", "itagüí", "itagui", "bello", "la estrella"],
  },
  {
    id: "bogota",
    country: "CO",
    countryName: "Colombia",
    city: "Bogotá",
    lat: 4.711,
    lng: -74.0721,
    cities: ["bogotá", "bogota"],
  },
  {
    id: "santiago",
    country: "CL",
    countryName: "Chile",
    city: "Santiago",
    lat: -33.4377,
    lng: -70.65107,
    cities: ["santiago", "providencia", "ñuñoa", "nunoa", "las condes", "vitacura", "la reina", "macul", "independencia", "san miguel", "la cisterna", "estación central", "estacion central"],
  },
  {
    id: "valparaiso",
    country: "CL",
    countryName: "Chile",
    city: "Valparaíso y Viña del Mar",
    lat: -33.0243,
    lng: -71.5518,
    cities: ["valparaíso", "valparaiso", "viña del mar", "vina del mar", "quilpué", "quilpue"],
  },
  {
    id: "concepcion",
    country: "CL",
    countryName: "Chile",
    city: "Concepción",
    lat: -36.84435,
    lng: -73.0765,
    cities: ["concepción", "concepcion"],
  },
  {
    id: "valdivia",
    country: "CL",
    countryName: "Chile",
    city: "Valdivia",
    lat: -39.8,
    lng: -73.253,
    cities: ["valdivia"],
  },
  {
    id: "chile-otras",
    country: "CL",
    countryName: "Chile",
    city: "Otras ciudades de Chile",
    lat: -38.71943,
    lng: -72.5303,
    cities: ["temuco", "puerto montt", "chillán", "chillan", "rancagua", "chiloé", "chiloe", "chile (ciudad no indicada)"],
  },
]

export function destinationById(id: string): Destination | null {
  return DESTINATIONS.find((item) => item.id === id) ?? null
}

export function destinationForCity(city: string): Destination | null {
  const key = city.trim().toLowerCase()
  if (!key) return null
  return DESTINATIONS.find((item) => item.cities.some((name) => key.includes(name))) ?? null
}

export function placeMatchesDestination(city: string, destinationId: string): boolean {
  if (destinationId === "todas") return true
  return destinationForCity(city)?.id === destinationId
}

export function countryOfDestination(id: string): CountryCode | null {
  return destinationById(id)?.country ?? null
}
