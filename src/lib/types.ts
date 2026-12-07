export type PersonId = "joshua" | "tifa"

export type PlaceType = "empresa" | "universidad" | "hospital" | "centro" | "otro"

export type Modality = "presencial" | "hibrido" | "remoto"

export type Compensation = "pagada" | "no-pagada" | "por-confirmar"

export type PlaceStatus = "interesado" | "aplicado" | "aceptado" | "descartado"

export type Confidence = "confirmada" | "por-confirmar"

export type PinPrecision = "punto" | "calle" | null

export interface Person {
  id: PersonId
  name: string
  color: string
  headline: string
  university: string
  baseCity: string
  field: string
  skills: string[]
  excludes: string[]
  placementType: string
  durationWeeks: number
  allowSplit: boolean
  splitWeeks: number | null
  startDate: string | null
  endDate: string | null
  cities: string[]
  modalities: Modality[]
  compensation: "pagada" | "no-pagada" | "cualquiera"
  languages: string[]
  maxDistanceKm: number
  species: string[]
  wantsUniversityHospital: boolean
  notes: string
  updatedAt: string
}

export interface Place {
  id: string
  personId: PersonId
  name: string
  type: PlaceType
  category: string
  city: string
  zone: string
  address: string
  lat: number | null
  lng: number | null
  pinPrecision: PinPrecision
  locationConfidence: Confidence
  locationSource: string
  website: string
  careerUrl: string
  careerLabel: string
  stack: string
  foreignNote: string
  fit: number
  notes: string
  modalities: Modality[]
  compensation: Compensation
  languages: string[]
  durationWeeksMin: number | null
  durationWeeksMax: number | null
  deadline: string | null
  status: PlaceStatus
  requirements: string
  listedDistanceKm: number | null
  listedDistancePobladoKm: number | null
  programClosed: boolean
  remotePossible: boolean
  species: string[]
  universityHospital: boolean
  supervisesVet: boolean
  sourceId: string
  updatedAt: string
}

export type CountryCode = "CO" | "CL"

export interface CostLine {
  id: string
  label: string
  amount: string
  currency: string
}

export interface TimelineItem {
  id: string
  title: string
  date: string
  scope: string
}

export interface UserListing {
  id: string
  destinationId: string
  personId: PersonId
  title: string
  neighborhood: string
  priceCop: number | null
  currency?: "COP" | "CLP"
  priceUsd?: number | null
  url: string
  lat: number | null
  lng: number | null
  furnished: "si" | "no" | "no-se"
  note: string
}

export interface Comparison {
  id: string
  fromId: string
  toId: string
  fromName: string
  toName: string
  km: number
  drivingMinutes: number | null
  createdAt: string
}

export interface PlanState {
  destinationId: string
  checks: Record<string, boolean>
  notes: Record<string, string>
  costs: CostLine[]
  timeline: TimelineItem[]
  listings: UserListing[]
  comparisons: Comparison[]
}

export interface Workspace {
  version: 1
  passcodeHash: string | null
  people: Person[]
  places: Place[]
  updatedAt: string
  plan?: PlanState
}

export interface MatchOptions {
  showDiscarded?: boolean
  minFit?: number
  onlyNext?: boolean
  hideDesign?: boolean
  hideClosed?: boolean
}

export interface RankedPair {
  id: string
  a: Place
  b: Place
  km: number
  warnings: string[]
}

export interface TravelEstimate {
  km: number
  driving: { minutes: number; km: number; source: "OSRM" } | null
  walking: { minutes: number; source: "estimado" } | null
  flight: { minutes: number; source: "estimado" } | null
  note: string
}
