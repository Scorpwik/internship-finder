import raw from "../../data/seed.json"
import chilePlaces from "../../data/chile/places.json"
import { emptyPlan, normalizePlan } from "./plan"
import type { Person, PersonId, Place, PlaceType, Workspace } from "./types"

export function seedWorkspace(): Workspace {
  const base = structuredClone(raw) as Workspace
  const extra = (Array.isArray(chilePlaces) ? chilePlaces : []) as Place[]
  return {
    ...base,
    places: extra.length > 0 ? [...base.places, ...extra] : base.places,
    plan: emptyPlan(),
  }
}

export function blankPlace(personId: PersonId, type?: PlaceType): Place {
  const now = new Date().toISOString()
  return {
    id: `custom-${crypto.randomUUID()}`,
    personId,
    name: "",
    type: type ?? (personId === "tifa" ? "hospital" : "empresa"),
    category: "",
    city: personId === "tifa" ? "Medellín" : "Medellín",
    zone: "",
    address: "",
    lat: null,
    lng: null,
    pinPrecision: null,
    locationConfidence: "por-confirmar",
    locationSource: "",
    website: "",
    careerUrl: "",
    careerLabel: "",
    stack: "",
    foreignNote: "",
    fit: 2,
    notes: "",
    modalities: personId === "tifa" ? ["presencial"] : ["hibrido", "presencial"],
    compensation: "por-confirmar",
    languages: ["Español"],
    durationWeeksMin: personId === "tifa" ? 4 : null,
    durationWeeksMax: personId === "tifa" ? 8 : null,
    deadline: null,
    status: "interesado",
    requirements: "",
    listedDistanceKm: null,
    listedDistancePobladoKm: null,
    programClosed: false,
    remotePossible: false,
    species: personId === "tifa" ? ["pequeños"] : [],
    universityHospital: personId === "tifa",
    supervisesVet: personId === "tifa",
    sourceId: "manual",
    updatedAt: now,
  }
}

export function isWorkspace(value: unknown): value is Workspace {
  if (!value || typeof value !== "object") return false
  const record = value as Partial<Workspace>
  return record.version === 1 && Array.isArray(record.people) && Array.isArray(record.places)
}

export function normalizeWorkspace(input: Workspace): Workspace {
  const seed = seedWorkspace()
  const people = seed.people.map((seedPerson) => {
    const current = input.people.find((person) => person.id === seedPerson.id)
    if (!current) return seedPerson
    return {
      ...seedPerson,
      ...current,
      skills: current.skills ?? seedPerson.skills,
      excludes: current.excludes ?? seedPerson.excludes,
      cities: mergeCities(seedPerson.cities, current.cities),
      modalities: current.modalities?.length ? current.modalities : seedPerson.modalities,
      languages: current.languages ?? seedPerson.languages,
      species: current.species ?? seedPerson.species,
      maxDistanceKm: clampDistance(current.maxDistanceKm, seedPerson.maxDistanceKm),
    }
  })
  const places = mergePlaces(seed.places, input.places.filter((place) => place && typeof place.id === "string" && place.personId))
  return {
    version: 1,
    passcodeHash: typeof input.passcodeHash === "string" ? input.passcodeHash : null,
    people,
    places,
    updatedAt: input.updatedAt || new Date().toISOString(),
    plan: normalizePlan(input.plan),
  }
}

function mergeCities(seedCities: string[], current: string[] | undefined): string[] {
  const list = [...(current ?? [])]
  for (const city of seedCities) {
    if (!list.some((item) => item.toLowerCase() === city.toLowerCase())) list.push(city)
  }
  return list
}

function mergePlaces(seedPlaces: Place[], current: Place[]): Place[] {
  const ids = new Set(current.map((place) => place.id))
  const extra = seedPlaces.filter((place) => place.id.startsWith("cl-") && !ids.has(place.id))
  return extra.length > 0 ? [...current, ...extra] : current
}

function clampDistance(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.min(2000, Math.max(1, value))
}

export function personById(people: Person[], id: PersonId): Person {
  const person = people.find((item) => item.id === id)
  if (!person) throw new Error(`Falta la persona ${id}`)
  return person
}
