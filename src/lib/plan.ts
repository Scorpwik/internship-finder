import type { Comparison, CostLine, PlanState, TimelineItem, UserListing } from "./types"

export function emptyPlan(): PlanState {
  return {
    destinationId: "todas",
    checks: {},
    notes: {},
    costs: [
      { id: "pasajes", label: "Pasajes", amount: "", currency: "USD" },
      { id: "seguro", label: "Seguro de salud", amount: "", currency: "USD" },
      { id: "arriendo", label: "Arriendo de los dos", amount: "", currency: "COP" },
      { id: "comida", label: "Comida y transporte", amount: "", currency: "COP" },
    ],
    timeline: [
      { id: "preaprobacion", title: "Preaprobación antes de empezar (Perfil A)", date: "", scope: "perfil-a" },
      { id: "seguro-fecha", title: "Seguro de salud vigente para el viaje", date: "", scope: "ambos" },
      { id: "llegada", title: "Llegada al destino", date: "", scope: "ambos" },
    ],
    listings: [],
    comparisons: [],
  }
}

export function normalizePlan(value: PlanState | undefined): PlanState {
  const base = emptyPlan()
  if (!value || typeof value !== "object") return base
  return {
    destinationId: typeof value.destinationId === "string" ? value.destinationId : base.destinationId,
    checks: recordOfBool(value.checks),
    notes: recordOfString(value.notes),
    costs: normalizeCosts(value.costs, base.costs),
    timeline: normalizeTimeline(value.timeline, base.timeline),
    listings: normalizeListings(value.listings),
    comparisons: normalizeComparisons(value.comparisons),
  }
}

function recordOfBool(value: unknown): Record<string, boolean> {
  if (!value || typeof value !== "object") return {}
  const out: Record<string, boolean> = {}
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === "boolean") out[key] = item
  }
  return out
}

function recordOfString(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {}
  const out: Record<string, string> = {}
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === "string") out[key] = item.slice(0, 500)
  }
  return out
}

function normalizeCosts(value: unknown, fallback: CostLine[]): CostLine[] {
  if (!Array.isArray(value)) return fallback
  const parsed = value.flatMap((item) => {
    if (!item || typeof item !== "object") return []
    const row = item as Partial<CostLine>
    if (typeof row.id !== "string" || typeof row.label !== "string") return []
    return [{
      id: row.id,
      label: row.label.slice(0, 80),
      amount: typeof row.amount === "string" ? row.amount.slice(0, 24) : "",
      currency: typeof row.currency === "string" ? row.currency.slice(0, 8) : "COP",
    }]
  })
  return parsed.length > 0 ? parsed.slice(0, 20) : fallback
}

function normalizeTimeline(value: unknown, fallback: TimelineItem[]): TimelineItem[] {
  if (!Array.isArray(value)) return fallback
  const parsed = value.flatMap((item) => {
    if (!item || typeof item !== "object") return []
    const row = item as Partial<TimelineItem>
    if (typeof row.id !== "string" || typeof row.title !== "string") return []
    return [{
      id: row.id,
      title: row.title.slice(0, 120),
      date: typeof row.date === "string" ? row.date.slice(0, 10) : "",
      scope: typeof row.scope === "string" ? row.scope.slice(0, 40) : "ambos",
    }]
  })
  return parsed.length > 0 ? parsed.slice(0, 40) : fallback
}

function normalizeListings(value: unknown): UserListing[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return []
    const row = item as Partial<UserListing>
    if (typeof row.id !== "string" || typeof row.title !== "string") return []
    if (row.personId !== "joshua" && row.personId !== "tifa") return []
    return [{
      id: row.id,
      destinationId: typeof row.destinationId === "string" ? row.destinationId : "medellin",
      personId: row.personId,
      title: row.title.slice(0, 120),
      neighborhood: typeof row.neighborhood === "string" ? row.neighborhood.slice(0, 80) : "",
      priceCop: typeof row.priceCop === "number" && Number.isFinite(row.priceCop) ? row.priceCop : null,
      currency: row.currency === "CLP" || row.currency === "COP" ? row.currency : undefined,
      priceUsd: typeof row.priceUsd === "number" && Number.isFinite(row.priceUsd) ? row.priceUsd : null,
      url: typeof row.url === "string" ? row.url.slice(0, 400) : "",
      lat: finite(row.lat),
      lng: finite(row.lng),
      furnished: row.furnished === "si" || row.furnished === "no" || row.furnished === "no-se" ? row.furnished : "no-se",
      note: typeof row.note === "string" ? row.note.slice(0, 240) : "",
    }]
  }).slice(0, 40)
}

function normalizeComparisons(value: unknown): Comparison[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return []
    const row = item as Partial<Comparison>
    if (typeof row.id !== "string" || typeof row.fromId !== "string" || typeof row.toId !== "string") return []
    if (typeof row.km !== "number" || !Number.isFinite(row.km)) return []
    return [{
      id: row.id,
      fromId: row.fromId,
      toId: row.toId,
      fromName: typeof row.fromName === "string" ? row.fromName.slice(0, 120) : "Punto",
      toName: typeof row.toName === "string" ? row.toName.slice(0, 120) : "Punto",
      km: row.km,
      drivingMinutes: typeof row.drivingMinutes === "number" && Number.isFinite(row.drivingMinutes) ? row.drivingMinutes : null,
      createdAt: typeof row.createdAt === "string" ? row.createdAt : new Date().toISOString(),
    }]
  }).slice(0, 12)
}

function finite(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}
