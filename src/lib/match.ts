import { haversineKm } from "./geo"
import { fold, isRemoteCity } from "./text"
import type { MatchOptions, Person, Place, RankedPair } from "./types"

export function placeMatches(
  person: Person,
  place: Place,
  options: MatchOptions = {},
): { ok: boolean; warnings: string[] } {
  const warnings: string[] = []
  if (place.personId !== person.id) return { ok: false, warnings }
  if (place.status === "descartado" && !options.showDiscarded) return { ok: false, warnings }
  if (place.fit < (options.minFit ?? 1)) return { ok: false, warnings }
  if (options.hideClosed && place.programClosed) return { ok: false, warnings }
  if (options.onlyNext && !/next\.?js/i.test(place.stack)) return { ok: false, warnings }
  if (options.hideDesign && isDesignHeavy(place)) return { ok: false, warnings }

  if (isRemoteCity(place.city)) {
    if (!person.modalities.includes("remoto")) return { ok: false, warnings }
  } else if (
    person.cities.length > 0 &&
    !person.cities.some((city) => fold(city) === fold(place.city))
  ) {
    return { ok: false, warnings }
  }

  if (place.modalities.length > 0 && person.modalities.length > 0) {
    const overlaps = place.modalities.some((mode) => person.modalities.includes(mode))
    if (!overlaps) return { ok: false, warnings }
  }

  if (person.compensation === "pagada" && place.compensation === "no-pagada") {
    return { ok: false, warnings }
  }
  if (person.compensation === "no-pagada" && place.compensation === "pagada") {
    return { ok: false, warnings }
  }

  if (mentionsExcluded(person, place)) return { ok: false, warnings }

  if (place.compensation === "por-confirmar") warnings.push("Pago por confirmar")
  if (place.locationConfidence === "por-confirmar") warnings.push("Ubicación por confirmar")
  if (place.pinPrecision === "calle") warnings.push("Punto sobre la calle, no en el edificio")
  if (/no confirmado/i.test(place.foreignNote)) warnings.push("Extranjero o remoto: no confirmado")
  if (place.programClosed) warnings.push("Convocatoria cerrada")
  if (place.remotePossible) warnings.push("Posible remoto, no confirmado")
  if (person.wantsUniversityHospital && !place.universityHospital) {
    warnings.push("No figura como hospital universitario")
  }
  if (
    person.id === "tifa" &&
    (place.type === "hospital" || place.type === "universidad" || place.type === "centro") &&
    !place.supervisesVet
  ) {
    warnings.push("Falta confirmar que hay un veterinario a cargo")
  }
  if (!durationFits(person, place)) warnings.push("La duración publicada no calza")
  return { ok: true, warnings }
}

export function rankPairs(
  people: Person[],
  places: Place[],
  options: MatchOptions = {},
): RankedPair[] {
  const joshua = people.find((person) => person.id === "joshua")
  const tifa = people.find((person) => person.id === "tifa")
  if (!joshua || !tifa) return []

  const left = places.filter(
    (place) => placeMatches(joshua, place, options).ok && hasPoint(place),
  )
  const right = places.filter(
    (place) => placeMatches(tifa, place, options).ok && hasPoint(place),
  )
  const pairs: RankedPair[] = []
  for (const a of left) {
    for (const b of right) {
      const km = haversineKm(a.lat!, a.lng!, b.lat!, b.lng!)
      if (km > joshua.maxDistanceKm || km > tifa.maxDistanceKm) continue
      pairs.push({
        id: `${a.id}__${b.id}`,
        a,
        b,
        km,
        warnings: unique([
          ...placeMatches(joshua, a, options).warnings,
          ...placeMatches(tifa, b, options).warnings,
        ]),
      })
    }
  }
  pairs.sort((a, b) => a.km - b.km || b.a.fit + b.b.fit - (a.a.fit + a.b.fit))
  return pairs
}

export function nearestPartner(
  place: Place,
  people: Person[],
  places: Place[],
  options: MatchOptions = {},
): { place: Place; km: number } | null {
  const other = people.find((person) => person.id !== place.personId)
  if (!other || !hasPoint(place)) return null
  let best: { place: Place; km: number } | null = null
  for (const candidate of places) {
    if (!placeMatches(other, candidate, options).ok || !hasPoint(candidate)) continue
    const km = haversineKm(place.lat!, place.lng!, candidate.lat!, candidate.lng!)
    if (!best || km < best.km) best = { place: candidate, km }
  }
  return best
}

export function textHits(place: Place, query: string): boolean {
  const needle = fold(query)
  if (!needle) return true
  return fold(
    [
      place.name,
      place.city,
      place.zone,
      place.category,
      place.stack,
      place.address,
      place.notes,
      place.careerLabel,
    ].join(" "),
  ).includes(needle)
}

function durationFits(person: Person, place: Place): boolean {
  if (place.durationWeeksMin == null) return true
  const max = place.durationWeeksMax ?? place.durationWeeksMin
  const spans = (weeks: number) => weeks >= place.durationWeeksMin! && weeks <= max
  if (spans(person.durationWeeks)) return true
  return person.allowSplit && person.splitWeeks != null && spans(person.splitWeeks)
}

function isDesignHeavy(place: Place): boolean {
  const text = fold(`${place.category} ${place.name}`)
  const design = /diseno grafico|agencia de diseno|estudio de diseno|agencia creativa/.test(text)
  const builds = /desarrollo|software|producto|web|app|next|tecnolog/.test(text)
  return design && !builds
}

function mentionsExcluded(person: Person, place: Place): boolean {
  return person.excludes.some((item) => {
    const folded = fold(item)
    if (folded.includes("grafico")) return isDesignHeavy(place)
    return fold(`${place.category} ${place.name}`).includes(folded)
  })
}

function hasPoint(place: Place): boolean {
  return place.lat != null && place.lng != null && Number.isFinite(place.lat) && Number.isFinite(place.lng)
}

function unique(values: string[]): string[] {
  return [...new Set(values)]
}
