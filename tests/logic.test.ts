import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { parseCsv, placesFromCsv } from "../src/lib/csv"
import { destinationForCity } from "../src/lib/destinations"
import { haversineKm } from "../src/lib/geo"
import { placeMatches, rankPairs } from "../src/lib/match"
import { seedWorkspace } from "../src/lib/seed"

describe("distancias y pares", () => {
  it("mide un grado de longitud en el ecuador cerca de 111 km", () => {
    const km = haversineKm(0, 0, 0, 1)
    assert.ok(Math.abs(km - 111.19) < 0.3)
  })

  it("deja las clínicas de Tifa en las coordenadas confirmadas", () => {
    const seed = seedWorkspace()
    const cvz = seed.places.find((place) => place.id === "tifa-cvz-ces")
    const unal = seed.places.find((place) => place.id === "tifa-unal-bogota")
    assert.equal(cvz?.lat, 6.14496)
    assert.equal(cvz?.lng, -75.56156)
    assert.equal(cvz?.locationConfidence, "confirmada")
    assert.equal(unal?.lat, 4.6387)
    assert.equal(unal?.lng, -74.0852)
  })

  it("ordena los pares de menor a mayor y deja fuera lo que no tiene punto", () => {
    const seed = seedWorkspace()
    const pairs = rankPairs(seed.people, seed.places)
    assert.ok(pairs.length > 8)
    for (let index = 1; index < pairs.length; index += 1) {
      assert.ok(pairs[index].km >= pairs[index - 1].km - 1e-9)
    }
    assert.ok(pairs.every((pair) => pair.a.personId === "joshua" && pair.b.personId === "tifa"))
    assert.ok(pairs[0].km < 20)
    const unpinned = seed.places.filter((place) => place.lat == null)
    assert.ok(unpinned.length > 40)
    for (const place of seed.places) {
      if (place.lat == null || place.lng == null) continue
      const country = destinationForCity(place.city)?.country
      if (country === "CL") {
        assert.ok(place.lat < -17 && place.lat > -56, place.id)
        assert.ok(place.lng < -66 && place.lng > -76, place.id)
      } else {
        assert.ok(place.lat > -5 && place.lat < 13, place.id)
        assert.ok(place.lng < -66 && place.lng > -80, place.id)
      }
    }
    const chile = seed.places.filter((place) => place.id.startsWith("cl-"))
    assert.equal(chile.length, 133)
    assert.ok(!chile.some((place) => /joshua|tifa/i.test(`${place.name} ${place.notes} ${place.foreignNote}`)))
  })

  it("respeta la distancia máxima", () => {
    const seed = seedWorkspace()
    const people = seed.people.map((person) => ({ ...person, maxDistanceKm: 1, cities: ["Medellín", "Bogotá"] }))
    assert.equal(rankPairs(people, seed.places).length, 0)
  })

  it("esconde un estudio de diseño gráfico para Joshua", () => {
    const seed = seedWorkspace()
    const joshua = seed.people.find((person) => person.id === "joshua")
    const base = seed.places.find((place) => place.personId === "joshua")
    assert.ok(joshua && base)
    const graphic = {
      ...base,
      id: "grafico",
      name: "Estudio",
      category: "Agencia de diseño gráfico",
      stack: "",
      fit: 3,
    }
    assert.equal(placeMatches(joshua, graphic).ok, false)
  })

  it("lee un CSV con comas entre comillas", () => {
    const rows = parseCsv('nombre,notas\n"A, B","línea ""dos"""\n')
    assert.equal(rows[0]?.nombre, "A, B")
    assert.equal(rows[0]?.notas, 'línea "dos"')
    const places = placesFromCsv("persona,nombre,ciudad,lat,lng\ntifa,Clínica,Bogotá,4.6,-74.1\n", "joshua")
    assert.equal(places[0]?.personId, "tifa")
    assert.equal(places[0]?.lat, 4.6)
    const research = placesFromCsv("empresa,encaje,ciudad,direccion\nEjemplo,3,Medellín,sin calle\n", "tifa")
    assert.equal(research[0]?.personId, "joshua")
    assert.equal(research[0]?.lat, null)
  })
})
