import { isWebTitle, locateOffer, offerLevel, type Offer, type OffersPayload, type SourceReport } from "./offers"

const FRESH = { cache: "no-store" as const }
const CACHED = { next: { revalidate: 86400, tags: ["ofertas"] } }

export async function loadOffers(fresh = false): Promise<OffersPayload> {
  const init = fresh ? FRESH : CACHED
  const [board, remote, addi, btg, endava, globant] = await Promise.all([
    safe("getonbrd", "Get on Board", () => fromGetOnBoard(init)),
    safe("remotive", "Remotive", () => fromRemotive(init)),
    safe("ashby-addi", "Ashby · Addi", () => fromAshby(init)),
    safe("greenhouse-btg", "Greenhouse · BTG Pactual", () => fromGreenhouse(init)),
    safe("smartrecruiters-endava", "SmartRecruiters · Endava", () => fromSmartRecruiters(init)),
    safe("workable-globant", "Workable · Globant", () => fromWorkable(init)),
  ])
  const sources = [board, remote, addi, btg, endava, globant]
  const seen = new Set<string>()
  const offers: Offer[] = []
  for (const source of sources) {
    for (const offer of source.offers) {
      if (seen.has(offer.id)) continue
      seen.add(offer.id)
      offers.push(offer)
    }
  }
  offers.sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
  return { updatedAt: new Date().toISOString(), offers: offers.slice(0, 80), sources: sources.map(({ report }) => report) }
}

async function safe(
  id: string,
  label: string,
  run: () => Promise<Offer[]>,
): Promise<{ report: SourceReport; offers: Offer[] }> {
  try {
    const offers = await run()
    return { offers, report: { id, label, ok: true, count: offers.length, note: offers.length ? "Respuesta pública." : "El tablero respondió, sin avisos de este filtro." } }
  } catch (error) {
    const note = error instanceof Error ? error.message : "No respondió."
    return { offers: [], report: { id, label, ok: false, count: 0, note } }
  }
}

async function fromGetOnBoard(init: RequestInit): Promise<Offer[]> {
  const queries = ["practicante desarrollo", "junior frontend", "react"]
  const pages = await Promise.all(queries.map((query) => getJson(
    `https://www.getonbrd.com/api/v0/search/jobs?query=${encodeURIComponent(query)}&per_page=15&page=1&expand[]=company`,
    { ...init, headers: { Accept: "application/json" } },
  )))
  const offers: Offer[] = []
  for (const page of pages) {
    const rows = asList(page, "data")
    for (const row of rows) {
      const attributes = record(row.attributes)
      const title = text(attributes.title)
      const companyNode = record(record(attributes.company).data)
      const companyAttr = record(companyNode.attributes)
      const company = text(companyAttr.name) || "Empresa"
      const countries = Array.isArray(attributes.countries) ? attributes.countries.map((item) => String(item)) : []
      const remote = attributes.remote === true || countries.includes("Remote")
      const countryBlob = `${countries.join(" ")} ${text(companyAttr.country)}`
      const keepCountry = /colombia|chile|\bco\b|\bcl\b|remote/i.test(countryBlob) || remote
      const level = offerLevel(title)
      if (!keepCountry) continue
      if (level === "web" && !isWebTitle(title)) continue
      const where = locateOffer(`${title} ${countries.join(" ")} ${company}`, remote)
      const id = text(row.id) || title
      offers.push({
        id: `gob-${id}`,
        source: "Get on Board",
        title,
        company,
        url: text(record(row.links).public_url) || `https://www.getonbrd.com/jobs/${id}`,
        publishedAt: epoch(attributes.published_at),
        level,
        ...where,
        remote,
      })
    }
  }
  return offers
}

async function fromRemotive(init: RequestInit): Promise<Offer[]> {
  const page = await getJson("https://remotive.com/api/remote-jobs?category=software-dev", init)
  return asList(page, "jobs").flatMap((row) => {
    const title = text(row.title)
    const level = offerLevel(title)
    if (level === "web" && !isWebTitle(title)) return []
    const location = text(row.candidate_required_location)
    const where = locateOffer(`${title} ${location}`, true)
    return [{
      id: `remotive-${text(row.id) || title}`,
      source: "Remotive",
      title,
      company: text(row.company_name) || "Empresa",
      url: text(row.url),
      publishedAt: text(row.publication_date) || null,
      level,
      ...where,
      remote: true,
      country: where.country ?? (location || null),
    }]
  })
}

async function fromAshby(init: RequestInit): Promise<Offer[]> {
  const page = await getJson("https://api.ashbyhq.com/posting-api/job-board/addi", init)
  return asList(page, "jobs").flatMap((row) => {
    const title = text(row.title)
    const level = offerLevel(title)
    if (level === "web") return []
    const location = text(row.location)
    const where = locateOffer(`${title} ${location}`, row.isRemote === true)
    return [{
      id: `addi-${text(row.id) || title}`,
      source: "Ashby · Addi",
      title,
      company: "Addi",
      url: text(row.jobUrl) || text(row.applyUrl),
      publishedAt: text(row.publishedAt) || null,
      level,
      ...where,
      remote: row.isRemote === true,
    }]
  })
}

async function fromGreenhouse(init: RequestInit): Promise<Offer[]> {
  const page = await getJson("https://boards-api.greenhouse.io/v1/boards/btgpactual/jobs", init)
  return asList(page, "jobs").flatMap((row) => {
    const title = text(row.title)
    const level = offerLevel(title)
    const location = text(record(row.location).name)
    const blob = `${title} ${location}`
    if (!isWebTitle(title) && level !== "practica") return []
    if (location && !/colombia|medell[ií]n|bogot[aá]|chile|santiago|remote|remoto|latam/i.test(blob)) return []
    const where = locateOffer(blob, /remote|remoto/i.test(blob))
    return [{
      id: `btg-${text(row.id) || title}`,
      source: "Greenhouse · BTG Pactual",
      title,
      company: "BTG Pactual",
      url: text(row.absolute_url),
      publishedAt: text(row.updated_at) || null,
      level,
      ...where,
    }]
  })
}

async function fromSmartRecruiters(init: RequestInit): Promise<Offer[]> {
  const page = await getJson("https://api.smartrecruiters.com/v1/companies/Endava/postings?limit=100", init)
  return asList(page, "content").flatMap((row) => {
    const title = text(row.name)
    const level = offerLevel(title)
    const location = record(row.location)
    const city = text(location.city) || text(record(location.region).name) || ""
    const country = text(location.country) || ""
    const blob = `${title} ${city} ${country}`
    if (level === "web" && !isWebTitle(title)) return []
    if (!/colombia|chile|remote|latam|latin|worldwide/i.test(blob)) return []
    const where = locateOffer(blob, /remote/i.test(blob))
    const id = text(row.id)
    return [{
      id: `endava-${id || title}`,
      source: "SmartRecruiters · Endava",
      title,
      company: "Endava",
      url: id ? `https://jobs.smartrecruiters.com/Endava/${id}` : "",
      publishedAt: text(row.releasedDate) || null,
      level,
      ...where,
      city: where.city ?? (city || null),
      country: where.country ?? (country || null),
    }]
  })
}

async function fromWorkable(init: RequestInit): Promise<Offer[]> {
  const page = await getJson("https://apply.workable.com/api/v1/widget/accounts/globant", init)
  const jobs = asList(page, "jobs")
  return jobs.flatMap((row) => {
    const title = text(row.title)
    const level = offerLevel(title)
    if (level === "web") return []
    const where = locateOffer(`${title} ${text(row.city) || text(row.country)}`, /remote/i.test(title))
    return [{
      id: `globant-${text(row.shortcode) || title}`,
      source: "Workable · Globant",
      title,
      company: "Globant",
      url: text(row.url) || text(row.application_url),
      publishedAt: text(row.published_on) || null,
      level,
      ...where,
    }]
  })
}

async function getJson(url: string, init: RequestInit): Promise<Record<string, unknown>> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(12000) })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const data: unknown = await response.json()
  if (!data || typeof data !== "object") throw new Error("Respuesta vacía")
  return data as Record<string, unknown>
}

function asList(page: Record<string, unknown>, key: string): Record<string, unknown>[] {
  const value = page[key]
  if (!Array.isArray(value)) return []
  return value.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? value as Record<string, unknown> : {}
}

function text(value: unknown): string {
  return typeof value === "string" ? value : typeof value === "number" ? String(value) : ""
}

function epoch(value: unknown): string | null {
  const stamp = typeof value === "number" ? value : Number(value)
  if (!Number.isFinite(stamp) || stamp < 1_000_000_000) return null
  return new Date(stamp * 1000).toISOString()
}
