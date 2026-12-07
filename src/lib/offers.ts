export type OfferLevel = "practica" | "junior" | "web"

export interface Offer {
  id: string
  source: string
  title: string
  company: string
  url: string
  city: string | null
  country: string | null
  remote: boolean
  level: OfferLevel
  publishedAt: string | null
  lat: number | null
  lng: number | null
  destinationId: string | null
}

export interface SourceReport {
  id: string
  label: string
  ok: boolean
  count: number
  note: string
}

export interface OffersPayload {
  updatedAt: string
  offers: Offer[]
  sources: SourceReport[]
}

export function offerLevel(title: string): OfferLevel {
  if (/practic|intern|pasant|aprendiz|trainee|apprent/i.test(title)) return "practica"
  if (/\bjunior\b|\bjr\b|estudiante/i.test(title)) return "junior"
  return "web"
}

export function isWebTitle(title: string): boolean {
  return /front|fullstack|full-stack|full stack|react|next\.?js|typescript|web|software|desarroll/i.test(title)
}

const CITY_POINTS: { test: RegExp; destinationId: string; city: string; lat: number; lng: number; country: string }[] = [
  { test: /medell[ií]n|envigado|sabaneta/i, destinationId: "medellin", city: "Medellín", lat: 6.2442, lng: -75.5812, country: "Colombia" },
  { test: /bogot[aá]/i, destinationId: "bogota", city: "Bogotá", lat: 4.711, lng: -74.0721, country: "Colombia" },
  { test: /valpara[ií]so|viña del mar|vina del mar|quilpu[eé]/i, destinationId: "valparaiso", city: "Valparaíso", lat: -33.0243, lng: -71.5518, country: "Chile" },
  { test: /concepci[oó]n/i, destinationId: "concepcion", city: "Concepción", lat: -36.84435, lng: -73.0765, country: "Chile" },
  { test: /valdivia/i, destinationId: "valdivia", city: "Valdivia", lat: -39.8, lng: -73.253, country: "Chile" },
  { test: /santiago|chile/i, destinationId: "santiago", city: "Santiago", lat: -33.4377, lng: -70.65107, country: "Chile" },
]

export function locateOffer(text: string, remote: boolean): Pick<Offer, "city" | "country" | "lat" | "lng" | "destinationId" | "remote"> {
  for (const item of CITY_POINTS) {
    if (item.test.test(text)) {
      return { city: item.city, country: item.country, lat: item.lat, lng: item.lng, destinationId: item.destinationId, remote }
    }
  }
  if (remote) return { city: null, country: null, lat: null, lng: null, destinationId: null, remote: true }
  return { city: null, country: null, lat: null, lng: null, destinationId: null, remote: false }
}
