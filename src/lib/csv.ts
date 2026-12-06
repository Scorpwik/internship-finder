import type { PersonId, Place, PlaceType } from "./types"

export function parseCsv(text: string): Record<string, string>[] {
  const rows = splitRows(text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n"))
  if (rows.length === 0) return []
  const headers = rows[0].map((header) => header.trim())
  return rows.slice(1).filter((row) => row.some((cell) => cell.trim())).map((row) => {
    const record: Record<string, string> = {}
    headers.forEach((header, index) => {
      record[header] = row[index] ?? ""
    })
    return record
  })
}

export function placesFromCsv(text: string, fallbackPerson: PersonId): Place[] {
  const rows = parseCsv(text)
  if (rows.length === 0) return []
  const headers = Object.keys(rows[0])
  if (headers.includes("empresa") && headers.includes("encaje")) {
    return rows.map((row) => fromResearch(row))
  }
  return rows.map((row) => fromApp(row, fallbackPerson))
}

function fromResearch(row: Record<string, string>): Place {
  const cityRaw = row.ciudad?.trim() || "Por confirmar"
  const remote = /remoto|nearshore/i.test(cityRaw)
  const lat = finite(row.lat)
  const lng = finite(row.lng)
  return base({
    personId: "joshua",
    name: row.empresa?.trim() || "Sin nombre",
    type: "empresa",
    category: row.tipo?.trim() || "",
    city: remote ? "Remoto" : cityRaw,
    zone: row.zona?.trim() || "",
    address: row.direccion?.trim() || "",
    lat,
    lng,
    website: row.web?.trim() || "",
    careerUrl: row.enlace_empleo?.trim() || "",
    careerLabel: row.tipo_enlace?.trim() || "",
    stack: row.stack?.trim() || "",
    foreignNote: row.remoto_extranjero?.trim() || "",
    fit: Number(row.encaje) || 1,
    notes: row.notas?.trim() || "",
    modalities: remote ? ["remoto"] : ["presencial"],
    requirements: [row.tipo, row.remoto_extranjero].filter(Boolean).join(" "),
    locationSource: row.fuente_ubicacion?.trim() || "Importado desde CSV",
    sourceId: `${cityRaw}-${row.n || ""}`,
  })
}

function fromApp(row: Record<string, string>, fallbackPerson: PersonId): Place {
  const personId: PersonId = /tifa/i.test(row.persona || "") ? "tifa" : /joshua/i.test(row.persona || "") ? "joshua" : fallbackPerson
  const modalities = (row.modalidad || "")
    .split(/[,|]/)
    .map((item) => item.trim().toLowerCase())
    .filter((item): item is "presencial" | "hibrido" | "remoto" =>
      item === "presencial" || item === "hibrido" || item === "remoto",
    )
  return base({
    personId,
    name: row.nombre?.trim() || "Sin nombre",
    type: asType(row.tipo),
    category: row.tipo?.trim() || "",
    city: row.ciudad?.trim() || "Por confirmar",
    zone: "",
    address: row.direccion?.trim() || "",
    lat: finite(row.lat),
    lng: finite(row.lng),
    website: row.web?.trim() || "",
    careerUrl: row.enlace_empleo?.trim() || "",
    careerLabel: row.etiqueta_empleo?.trim() || "",
    stack: row.stack?.trim() || "",
    foreignNote: "",
    fit: Number(row.encaje) || 2,
    notes: row.notas?.trim() || "",
    modalities: modalities.length ? modalities : ["presencial"],
    requirements: row.requisitos?.trim() || "",
    locationSource: "Importado desde CSV",
    sourceId: "csv",
    compensation: asPay(row.pago),
    confidence: row.confianza_ubicacion === "confirmada" ? "confirmada" : "por-confirmar",
    deadline: row.fecha_limite?.trim() || null,
    durationWeeksMin: finite(row.duracion_semanas_min),
    durationWeeksMax: finite(row.duracion_semanas_max),
    status: asStatus(row.estado),
    species: (row.especie || "").split(/[,|]/).map((item) => item.trim()).filter(Boolean),
    universityHospital: /^(1|si|sí|true)$/i.test(row.hospital_universitario || ""),
    languages: (row.idiomas || "Español").split(/[,|]/).map((item) => item.trim()).filter(Boolean),
  })
}

function base(input: {
  personId: PersonId
  name: string
  type: PlaceType
  category: string
  city: string
  zone: string
  address: string
  lat: number | null
  lng: number | null
  website: string
  careerUrl: string
  careerLabel: string
  stack: string
  foreignNote: string
  fit: number
  notes: string
  modalities: Place["modalities"]
  requirements: string
  locationSource: string
  sourceId: string
  compensation?: Place["compensation"]
  confidence?: Place["locationConfidence"]
  deadline?: string | null
  durationWeeksMin?: number | null
  durationWeeksMax?: number | null
  status?: Place["status"]
  species?: string[]
  universityHospital?: boolean
  languages?: string[]
}): Place {
  const now = new Date().toISOString()
  const point = input.lat != null && input.lng != null
  return {
    id: `import-${cryptoId()}`,
    personId: input.personId,
    name: input.name,
    type: input.type,
    category: input.category,
    city: input.city,
    zone: input.zone,
    address: input.address,
    lat: point ? input.lat : null,
    lng: point ? input.lng : null,
    pinPrecision: point ? "calle" : null,
    locationConfidence: input.confidence ?? "por-confirmar",
    locationSource: input.locationSource,
    website: input.website,
    careerUrl: input.careerUrl,
    careerLabel: input.careerLabel,
    stack: input.stack,
    foreignNote: input.foreignNote,
    fit: input.fit,
    notes: input.notes,
    modalities: input.modalities,
    compensation: input.compensation ?? "por-confirmar",
    languages: input.languages ?? ["Español"],
    durationWeeksMin: input.durationWeeksMin ?? null,
    durationWeeksMax: input.durationWeeksMax ?? null,
    deadline: input.deadline ?? null,
    status: input.status ?? "interesado",
    requirements: input.requirements,
    listedDistanceKm: null,
    listedDistancePobladoKm: null,
    programClosed: /cerrad/i.test(input.notes),
    remotePossible: /posible remoto/i.test(input.foreignNote),
    species: input.species ?? [],
    universityHospital: input.universityHospital ?? false,
    supervisesVet: input.personId === "tifa",
    sourceId: input.sourceId,
    updatedAt: now,
  }
}

function splitRows(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"'
          i += 1
        } else {
          quoted = false
        }
      } else {
        cell += char
      }
      continue
    }
    if (char === '"') {
      quoted = true
    } else if (char === ",") {
      row.push(cell)
      cell = ""
    } else if (char === "\n") {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ""
    } else {
      cell += char
    }
  }
  if (cell.length || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}

function finite(value: string | undefined): number | null {
  if (!value || !value.trim()) return null
  const number = Number(value.replace(",", "."))
  return Number.isFinite(number) ? number : null
}

function asType(value: string | undefined): PlaceType {
  const folded = (value || "").toLowerCase()
  if (folded.includes("hospital") || folded.includes("clínica") || folded.includes("clinica")) return "hospital"
  if (folded.includes("universidad")) return "universidad"
  if (folded.includes("centro")) return "centro"
  if (folded.includes("empresa") || folded.includes("software")) return "empresa"
  if (["empresa", "universidad", "hospital", "centro", "otro"].includes(folded)) return folded as PlaceType
  return "otro"
}

function asPay(value: string | undefined): Place["compensation"] {
  const folded = (value || "").toLowerCase()
  if (folded.includes("no-pag") || folded.includes("no pag")) return "no-pagada"
  if (folded.startsWith("pag")) return "pagada"
  return "por-confirmar"
}

function asStatus(value: string | undefined): Place["status"] {
  const folded = (value || "").toLowerCase()
  if (folded.includes("aplic")) return "aplicado"
  if (folded.includes("acept")) return "aceptado"
  if (folded.includes("descart")) return "descartado"
  return "interesado"
}

function cryptoId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}
