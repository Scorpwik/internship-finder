import { haversineKm } from "./geo"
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
    note: "Centro de la ciudad según Nominatim el 2026-12-07. No es una clínica ni un apartamento. El listado veterinario de Chile aún no está cargado.",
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

export interface HousingPair {
  a: UserListing
  b: UserListing
  betweenKm: number
  aToWorkKm: number | null
  bToWorkKm: number | null
  costCop: number | null
}

export function rankHousingPairs(
  listings: UserListing[],
  destinationId: string,
  workA: { lat: number; lng: number } | null,
  workB: { lat: number; lng: number } | null,
): HousingPair[] {
  const mine = listings.filter((item) => destinationId === "todas" || item.destinationId === destinationId)
  const groupA = mine.filter((item) => item.personId === "joshua" && item.lat != null && item.lng != null)
  const groupB = mine.filter((item) => item.personId === "tifa" && item.lat != null && item.lng != null)
  const pairs: HousingPair[] = []
  for (const a of groupA) {
    for (const b of groupB) {
      pairs.push({
        a,
        b,
        betweenKm: haversineKm(a.lat!, a.lng!, b.lat!, b.lng!),
        aToWorkKm: workA ? haversineKm(a.lat!, a.lng!, workA.lat, workA.lng) : null,
        bToWorkKm: workB ? haversineKm(b.lat!, b.lng!, workB.lat, workB.lng) : null,
        costCop: a.priceCop != null && b.priceCop != null ? a.priceCop + b.priceCop : null,
      })
    }
  }
  return pairs.sort((left, right) => score(left) - score(right))
}

function score(pair: HousingPair): number {
  const work = (pair.aToWorkKm ?? 30) + (pair.bToWorkKm ?? 30)
  return pair.betweenKm * 2 + work
}

export const HOUSING_NOTE =
  "No hay arriendos verificados con precio en esta versión. Los puntos del mapa son centros de barrio o sedes de referencia, no apartamentos. El precio aparece solo si lo agregas tú, con el enlace del aviso."
