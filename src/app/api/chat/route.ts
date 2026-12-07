import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  toUIMessageStream,
  tool,
  type UIMessage,
} from "ai"
import { z } from "zod"
import { rankHousingPairs, HOUSING_NOTE, SEARCH_LINKS } from "@/lib/housing"
import { loadOffers } from "@/lib/offers-server"
import { findSteps, GLOSSARY } from "@/lib/papers"

export const maxDuration = 30

const hits = new Map<string, number[]>()

export async function POST(request: Request) {
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) {
    return Response.json(
      { error: "El asistente no está configurado. En Vercel usa el inicio de sesión OIDC. En local puedes poner AI_GATEWAY_API_KEY." },
      { status: 503 },
    )
  }
  if (limited(request)) {
    return Response.json({ error: "Demasiadas preguntas seguidas. Espera un momento." }, { status: 429 })
  }

  const body = (await request.json()) as { messages?: UIMessage[]; context?: ChatContext }
  const messages = Array.isArray(body.messages) ? body.messages : []
  const context = body.context ?? emptyContext()
  const model = standardModel(process.env.AI_GATEWAY_MODEL)

  const result = streamText({
    model,
    reasoning: "none",
    system: [
      "Eres el asistente de Planeta, una app en español para comparar prácticas de dos perfiles.",
      "Responde en español, con frases cortas.",
      "Solo afirmas lo que devuelven las herramientas o el contexto. Si no está, di que no consta.",
      "No inventes precios, visas, teléfonos ni empresas.",
      "No das asesoría legal. Si preguntan por papeles, resume la ficha y recuerda el aviso.",
      "Cuando tracen una línea, di la distancia y que la línea queda en el planeta.",
    ].join("\n"),
    messages: await convertToModelMessages(messages),
    stopWhen: isStepCount(4),
    tools: {
      buscar_ofertas: tool({
        description: "Busca ofertas en vivo ya descargadas (práctica, junior o web) por texto, ciudad o remoto.",
        inputSchema: z.object({
          texto: z.string().default(""),
          soloRemoto: z.boolean().default(false),
          nivel: z.enum(["practica", "junior", "web", "cualquiera"]).default("cualquiera"),
        }),
        execute: async ({ texto, soloRemoto, nivel }) => {
          const payload = await loadOffers(false)
          const needle = texto.toLowerCase()
          const offers = payload.offers.filter((offer) => {
            if (soloRemoto && !offer.remote) return false
            if (nivel !== "cualquiera" && offer.level !== nivel) return false
            if (!needle) return true
            return `${offer.title} ${offer.company} ${offer.city ?? ""}`.toLowerCase().includes(needle)
          }).slice(0, 8)
          return { actualizado: payload.updatedAt, fuentes: payload.sources, ofertas: offers, aviso: offers.length ? null : "No hay ofertas con ese filtro en la última descarga." }
        },
      }),
      buscar_lugares: tool({
        description: "Busca lugares guardados en el tablero (empresas, clínicas, universidades).",
        inputSchema: z.object({ texto: z.string() }),
        execute: async ({ texto }) => {
          const needle = texto.toLowerCase()
          const places = context.places.filter((place) => `${place.name} ${place.city}`.toLowerCase().includes(needle)).slice(0, 8)
          return { lugares: places, aviso: places.length ? null : "Ese nombre no está en los lugares cargados." }
        },
      }),
      papeles: tool({
        description: "Busca un trámite o una palabra del glosario en las fichas de papeles.",
        inputSchema: z.object({ texto: z.string() }),
        execute: async ({ texto }) => {
          const steps = findSteps(texto).map((item) => ({
            ruta: item.route,
            titulo: item.step.title,
            detalle: item.step.detail,
            fuentes: item.step.claims.map((claim) => ({ texto: claim.text, marca: claim.badge, url: claim.sourceUrl ?? null })),
          }))
          const glossary = GLOSSARY.filter((item) => `${item.term} ${item.plain}`.toLowerCase().includes(texto.toLowerCase()))
          return { fichas: steps, glosario: glossary, aviso: steps.length || glossary.length ? "Información de la app, no asesoría legal." : "Esa palabra no está en las fichas." }
        },
      }),
      vivienda: tool({
        description: "Sugiere parejas de alojamientos que la persona agregó y recuerda que no hay precios inventados.",
        inputSchema: z.object({ destino: z.string().default("todas") }),
        execute: async ({ destino }) => {
          const workA = context.anchors.find((item) => item.personId === "joshua" && (destino === "todas" || item.destinationId === destino)) ?? null
          const workB = context.anchors.find((item) => item.personId === "tifa" && (destino === "todas" || item.destinationId === destino)) ?? null
          const pairs = rankHousingPairs(context.listings, destino, workA, workB).slice(0, 5).map((pair) => ({
            a: pair.a.title,
            b: pair.b.title,
            entreKm: Math.round(pair.betweenKm * 10) / 10,
            costoCop: pair.costCop,
          }))
          return {
            nota: HOUSING_NOTE,
            parejas: pairs,
            busquedas: SEARCH_LINKS[destino] ?? Object.values(SEARCH_LINKS).flat(),
            aviso: pairs.length ? null : "Todavía no hay dos alojamientos con coordenadas, uno por perfil.",
          }
        },
      }),
      trazar: tool({
        description: "Pide a la app dibujar una línea entre dos puntos ya conocidos, por id.",
        inputSchema: z.object({
          fromId: z.string(),
          toId: z.string(),
        }),
      }),
    },
  })

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  })
}

/** Gemini 2.5 Flash Lite en tarifa estándar. Admite herramientas y no es la variante -fast. */
const DEFAULT_MODEL = "google/gemini-2.5-flash-lite"

function standardModel(requested: string | undefined): string {
  const id = requested?.trim() || DEFAULT_MODEL
  return id.endsWith("-fast") ? id.slice(0, -"-fast".length) : id
}

function limited(request: Request): boolean {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local"
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((stamp) => now - stamp < 10 * 60 * 1000)
  if (recent.length >= 15) {
    hits.set(ip, recent)
    return true
  }
  recent.push(now)
  hits.set(ip, recent)
  return false
}

interface ChatContext {
  places: { id: string; name: string; city: string; lat: number | null; lng: number | null; personId: "joshua" | "tifa" }[]
  listings: import("@/lib/types").UserListing[]
  anchors: { id: string; name: string; destinationId: string; personId: string; lat: number; lng: number }[]
}

function emptyContext(): ChatContext {
  return { places: [], listings: [], anchors: [] }
}
