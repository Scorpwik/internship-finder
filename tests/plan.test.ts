import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { destinationForCity } from "../src/lib/destinations"
import { rankHousingPairs } from "../src/lib/housing"
import { PAPERS } from "../src/lib/papers"
import { normalizePlan } from "../src/lib/plan"
import type { UserListing } from "../src/lib/types"

describe("destinos y papeles", () => {
  it("reconoce Medellín, Bogotá y Santiago", () => {
    assert.equal(destinationForCity("Envigado")?.id, "medellin")
    assert.equal(destinationForCity("Bogotá")?.id, "bogota")
    assert.equal(destinationForCity("Ñuñoa")?.id, "santiago")
    assert.equal(destinationForCity("Quito"), null)
  })

  it("no repite ids de casillas", () => {
    const ids = PAPERS.flatMap((route) => route.steps.map((step) => step.id))
    assert.equal(new Set(ids).size, ids.length)
    assert.ok(ids.length > 10)
  })

  it("conserva un avance viejo al normalizar", () => {
    const plan = normalizePlan({
      destinationId: "santiago",
      checks: { "pasem-horas": true },
      notes: {},
      costs: [],
      timeline: [],
      listings: [],
      comparisons: [],
    })
    assert.equal(plan.destinationId, "santiago")
    assert.equal(plan.checks["pasem-horas"], true)
    assert.ok(plan.costs.length > 0)
  })

  it("ordena una pareja de avisos por cercanía", () => {
    const near = listing("a", "joshua", 6.15, -75.56)
    const far = listing("b", "joshua", 6.3, -75.6)
    const home = listing("c", "tifa", 6.145, -75.562)
    const ranked = rankHousingPairs([far, near, home], "medellin", { lat: 6.2, lng: -75.56 }, { lat: 6.14496, lng: -75.56156 })
    assert.equal(ranked[0]?.a.id, "a")
    assert.ok(ranked[0]!.betweenKm < ranked[1]!.betweenKm)
  })
})

function listing(id: string, personId: "joshua" | "tifa", lat: number, lng: number): UserListing {
  return {
    id,
    destinationId: "medellin",
    personId,
    title: id,
    neighborhood: "Envigado",
    priceCop: 1000000,
    url: "https://example.com",
    lat,
    lng,
    furnished: "no-se",
    note: "",
  }
}
