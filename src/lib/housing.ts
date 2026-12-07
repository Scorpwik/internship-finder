import catalogData from "../../data/housing/catalog.json"
import { haversineKm } from "./geo"
import { countryOfDestination } from "./destinations"
import type { PersonId, UserListing } from "./types"

export interface MapAnchor {
  id: string
  destinationId: string
  personId: PersonId | "ambos"
  name: string
  lat: number
  lng: number
  note: string
}

export interface SearchLink {
  label: string
  url: string
  checked: string
}

export interface NeighborhoodHint {
  id: string
  destinationId: string
  name: string
  lat: number
  lng: number
  note: string
}

/** Reference points already used by the app, or neighborhood centers from Nominatim on 2026-12-07. Not apartments. */
export const ANCHORS: MapAnchor[] = [
  {
    id: "anchor-cvz",
    destinationId: "medellin",
    personId: "tifa",
    name: "Centro de Veterinaria y Zootecnia CES",
    lat: 6.14496,
    lng: -75.56156,
    note: "Coordenada ya guardada en los lugares del proyecto para el CVZ (Envigado). No es un arriendo.",
  },
  {
    id: "anchor-poblado",
    destinationId: "medellin",
    personId: "ambos",
    name: "El Poblado (centro del barrio)",
    lat: 6.20062,
    lng: -75.56368,
    note: "Centro aproximado del barrio según Nominatim el 2026-12-07. No es la sede ni un apartamento.",
  },
  {
    id: "anchor-unal",
    destinationId: "bogota",
    personId: "tifa",
    name: "Clínica de pequeños animales, UNAL",
    lat: 4.6387,
    lng: -74.0852,
    note: "Coordenada ya guardada en los lugares del proyecto. No es un arriendo.",
  },
  {
    id: "anchor-santiago",
    destinationId: "santiago",
    personId: "ambos",
    name: "Santiago (centro de referencia)",
    lat: -33.4377,
    lng: -70.65107,
    note: "Centro de la ciudad según Nominatim el 2026-12-07. No es un arriendo.",
  },
  {
    id: "anchor-santiago-vet",
    destinationId: "santiago",
    personId: "tifa",
    name: "Hospital veterinario de referencia en Santiago",
    lat: -33.434,
    lng: -70.589,
    note: "Coordenada aproximada del hospital de Bilbao, tomada del paquete de Chile (2026-12-06). No es la puerta del edificio.",
  },
  {
    id: "anchor-valparaiso",
    destinationId: "valparaiso",
    personId: "ambos",
    name: "Viña del Mar (centro de referencia)",
    lat: -33.0243,
    lng: -71.5518,
    note: "Centroide de las filas de Viña del Mar en el paquete de Chile (2026-12-06). Coordenadas aproximadas.",
  },
  {
    id: "anchor-concepcion",
    destinationId: "concepcion",
    personId: "tifa",
    name: "Referencia veterinaria en Concepción",
    lat: -36.7249,
    lng: -73.1168,
    note: "Coordenada aproximada de una sede veterinaria del paquete de Chile (2026-12-06).",
  },
  {
    id: "anchor-valdivia",
    destinationId: "valdivia",
    personId: "tifa",
    name: "Hospital veterinario UACh, Valdivia",
    lat: -39.8,
    lng: -73.253,
    note: "Coordenada aproximada del paquete de Chile (2026-12-06). No es un arriendo.",
  },
]

export const NEIGHBORHOODS: NeighborhoodHint[] = [
  { id: "barrio-envigado", destinationId: "medellin", name: "Envigado", lat: 6.17013, lng: -75.58741, note: "Centro aproximado. Nominatim, 2026-12-07. Sin precio." },
  { id: "barrio-sabaneta", destinationId: "medellin", name: "Sabaneta", lat: 6.15153, lng: -75.61537, note: "Centro aproximado. Nominatim, 2026-12-07. Sin precio." },
  { id: "barrio-laureles", destinationId: "medellin", name: "Laureles", lat: 6.242, lng: -75.59583, note: "Centro aproximado. Nominatim, 2026-12-07. Sin precio." },
  { id: "barrio-teusaquillo", destinationId: "bogota", name: "Teusaquillo", lat: 4.62867, lng: -74.0753, note: "Centro aproximado. Nominatim, 2026-12-07. Sin precio." },
  { id: "barrio-chapinero", destinationId: "bogota", name: "Chapinero", lat: 4.63659, lng: -74.06502, note: "Centro aproximado. Nominatim, 2026-12-07. Sin precio." },
  { id: "barrio-soledad", destinationId: "bogota", name: "La Soledad", lat: 4.62494, lng: -74.07353, note: "Centro aproximado. Nominatim, 2026-12-07. Sin precio." },
  { id: "barrio-nunoa", destinationId: "santiago", name: "Ñuñoa", lat: -33.45432, lng: -70.59364, note: "Centro aproximado. Nominatim, 2026-12-07. Sin precio. Providencia no se muestra: la búsqueda devolvió un punto en Maipú." },
]

export const SEARCH_LINKS: Record<string, SearchLink[]> = {
  medellin: [
    { label: "Fincaraíz · arriendo en Medellín", url: "https://www.fincaraiz.com.co/arriendo/apartamentos/medellin/antioquia", checked: "2026-12-07" },
    { label: "Metrocuadrado · arriendo en Medellín", url: "https://www.metrocuadrado.com/apartamento/arriendo/medellin/", checked: "2026-12-07" },
    { label: "Ciencuadras · arriendo en Bogotá (abre el buscador; cambia la ciudad)", url: "https://www.ciencuadras.com/arriendo/bogota", checked: "2026-12-07" },
    { label: "Airbnb · estadías en Medellín", url: "https://www.airbnb.com/s/Medellin--Colombia/homes", checked: "2026-12-07" },
  ],
  bogota: [
    { label: "Fincaraíz · arriendo en Medellín (cambia la ciudad en el sitio)", url: "https://www.fincaraiz.com.co/arriendo/apartamentos/medellin/antioquia", checked: "2026-12-07" },
    { label: "Ciencuadras · arriendo en Bogotá", url: "https://www.ciencuadras.com/arriendo/bogota", checked: "2026-12-07" },
    { label: "Metrocuadrado · arriendo en Medellín (cambia la ciudad)", url: "https://www.metrocuadrado.com/apartamento/arriendo/medellin/", checked: "2026-12-07" },
    { label: "Airbnb · estadías en Medellín (busca Bogotá en el sitio)", url: "https://www.airbnb.com/s/Medellin--Colombia/homes", checked: "2026-12-07" },
  ],
  santiago: [
    { label: "Portal Inmobiliario · arriendo en Santiago", url: "https://www.portalinmobiliario.com/arriendo/departamento/santiago-metropolitana", checked: "2026-12-07" },
    { label: "Airbnb · estadías en Santiago", url: "https://www.airbnb.com.co/s/Santiago--Chile/homes", checked: "2026-12-07" },
  ],
}

export type CatalogKind = "mediana" | "aviso" | "residencia" | "pieza" | "coliving" | "nota"

export interface CatalogHome {
  id: string
  destinationId: string
  personId: PersonId | "ambos"
  title: string
  neighborhood: string
  kind: CatalogKind
  priceLocal: number | null
  priceMin: number | null
  priceMax: number | null
  currency: "COP" | "CLP"
  priceUsd: number | null
  url: string
  lat: number | null
  lng: number | null
  furnished: string
  checked: string
  source: string
  approximate: boolean
  warning: string
  excludeFromRank: boolean
  note: string
}

export const CATALOG: CatalogHome[] = catalogData as CatalogHome[]

export interface RankableHome {
  id: string
  destinationId: string
  personId: PersonId | "ambos"
  title: string
  neighborhood: string
  priceLocal: number | null
  currency: "COP" | "CLP"
  priceUsd: number | null
  url: string
  lat: number | null
  lng: number | null
  note: string
}

export interface HousingPair {
  a: RankableHome
  b: RankableHome
  betweenKm: number
  aToWorkKm: number | null
  bToWorkKm: number | null
  costLocal: number | null
  currency: "COP" | "CLP" | null
}

export function rankHousingPairs(
  listings: UserListing[],
  destinationId: string,
  workA: { lat: number; lng: number } | null,
  workB: { lat: number; lng: number } | null,
): HousingPair[] {
  const pool = [
    ...listings
      .filter((item) => destinationId === "todas" || item.destinationId === destinationId)
      .map(fromListing),
    ...CATALOG
      .filter((item) => !item.excludeFromRank && item.lat != null && item.lng != null)
      .filter((item) => destinationId === "todas" || item.destinationId === destinationId)
      .map(fromCatalog),
  ]
  const groupA = pool.filter((item) => item.personId === "joshua" || item.personId === "ambos")
  const groupB = pool.filter((item) => item.personId === "tifa" || item.personId === "ambos")
  const best = new Map<string, HousingPair>()
  for (const a of groupA) {
    for (const b of groupB) {
      if (a.id === b.id || a.lat == null || b.lat == null || a.lng == null || b.lng == null) continue
      const pair: HousingPair = {
        a,
        b,
        betweenKm: haversineKm(a.lat, a.lng, b.lat, b.lng),
        aToWorkKm: workA ? haversineKm(a.lat, a.lng, workA.lat, workA.lng) : null,
        bToWorkKm: workB ? haversineKm(b.lat, b.lng, workB.lat, workB.lng) : null,
        costLocal: a.priceLocal != null && b.priceLocal != null && a.currency === b.currency ? a.priceLocal + b.priceLocal : null,
        currency: a.currency === b.currency ? a.currency : null,
      }
      const key = [a.id, b.id].sort().join("|")
      const previous = best.get(key)
      if (!previous || score(pair) < score(previous)) best.set(key, pair)
    }
  }
  return [...best.values()].sort((left, right) => score(left) - score(right))
}

function fromListing(item: UserListing): RankableHome {
  const currency = item.currency ?? (countryOfDestination(item.destinationId) === "CL" ? "CLP" : "COP")
  return {
    id: item.id,
    destinationId: item.destinationId,
    personId: item.personId,
    title: item.title,
    neighborhood: item.neighborhood,
    priceLocal: item.priceCop,
    currency,
    priceUsd: item.priceUsd ?? null,
    url: item.url,
    lat: item.lat,
    lng: item.lng,
    note: item.note,
  }
}

function fromCatalog(item: CatalogHome): RankableHome {
  return {
    id: item.id,
    destinationId: item.destinationId,
    personId: item.personId,
    title: item.title,
    neighborhood: item.neighborhood,
    priceLocal: item.priceLocal,
    currency: item.currency,
    priceUsd: item.priceUsd,
    url: item.url,
    lat: item.lat,
    lng: item.lng,
    note: item.warning,
  }
}

function score(pair: HousingPair): number {
  const work = (pair.aToWorkKm ?? 30) + (pair.bToWorkKm ?? 30)
  return pair.betweenKm * 2 + work
}

export const HOUSING_NOTE =
  "Los precios son de publicación o medianas de avisos, con la fecha en que se leyeron. No son contratos firmados. Las coordenadas de barrio son aproximadas. El USD aparece solo cuando la fuente lo traía: en Chile no hay tasa de cambio en el paquete, así que ahí se muestra solo el peso chileno. Un aviso marcado se enseña aparte y no entra en el orden."
