"use client"

import { useEffect, useMemo, useState } from "react"
import { CityChips, useCityParam } from "@/components/city-filter"
import { formatKm } from "@/lib/format"
import { haversineKm } from "@/lib/geo"
import type { Offer, OffersPayload } from "@/lib/offers"
import { placeMatchesDestination } from "@/lib/destinations"
import { useWorkspace } from "@/lib/workspace"

const SEEN_KEY = "planeta.ofertas.vistas"

export function OffersScreen() {
  const { workspace } = useWorkspace()
  const [payload, setPayload] = useState<OffersPayload | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [level, setLevel] = useState<"practica" | "junior" | "web" | "todas">("practica")
  const [remoteOnly, setRemoteOnly] = useState(false)
  const [stack, setStack] = useState("")
  const [seen, setSeen] = useState<string[]>([])
  const { ciudad: destinationId } = useCityParam()

  useEffect(() => {
    const stored = window.localStorage.getItem(SEEN_KEY)
    if (stored) {
      try {
        const parsed: unknown = JSON.parse(stored)
        if (Array.isArray(parsed)) setSeen(parsed.filter((item) => typeof item === "string"))
      } catch {
        /* ignore */
      }
    }
    void fetch("/api/ofertas")
      .then(async (response) => {
        if (!response.ok) throw new Error("El listado no respondió.")
        return response.json() as Promise<OffersPayload>
      })
      .then((data) => {
        setPayload(data)
        const previous = new Set(storedIds())
        const fresh = data.offers.filter((offer) => !previous.has(offer.id))
        if (fresh.length > 0 && "Notification" in window && Notification.permission === "granted" && document.visibilityState === "visible") {
          new Notification("Planeta", { body: `${fresh.length} oferta${fresh.length === 1 ? "" : "s"} nueva${fresh.length === 1 ? "" : "s"}.` })
        }
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "No se pudo cargar."))
  }, [])

  function markSeen() {
    if (!payload) return
    const ids = payload.offers.map((offer) => offer.id)
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(ids))
    setSeen(ids)
  }

  const filtered = useMemo(() => {
    return (payload?.offers ?? []).filter((offer) => {
      if (level !== "todas" && offer.level !== level) return false
      if (remoteOnly && !offer.remote) return false
      if (destinationId !== "todas" && offer.destinationId && offer.destinationId !== destinationId && !offer.remote) return false
      if (stack && !`${offer.title} ${offer.company}`.toLowerCase().includes(stack.toLowerCase())) return false
      return true
    })
  }, [destinationId, level, payload?.offers, remoteOnly, stack])

  const other = workspace.places.filter((place) => place.personId === "tifa" && place.lat != null && placeMatchesDestination(place.city, destinationId))

  return (
    <div className="h-full overflow-y-auto px-4 py-6 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-4">
        <header className="sticky top-0 z-10 -mx-4 border-b border-white/10 bg-[#070910]/90 px-4 py-3 backdrop-blur">
          <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">Ofertas en vivo</p>
          <h1 className="mt-1 font-serif text-4xl">Avisos públicos</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {payload ? `Actualizado ${ago(payload.updatedAt)}.` : "Buscando avisos…"} Si una fuente falla, las demás siguen.
          </p>
          <div className="mt-3"><CityChips /></div>
        </header>
        <div className="flex flex-wrap gap-2">
          {(["practica", "junior", "web", "todas"] as const).map((item) => (
            <button key={item} type="button" aria-pressed={level === item} onClick={() => setLevel(item)} className={`min-h-10 rounded-full px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#9fdfff] ${level === item ? "bg-white/15" : "text-muted-foreground"}`}>
              {item === "practica" ? "Práctica" : item === "junior" ? "Junior" : item === "web" ? "Web" : "Todas"}
            </button>
          ))}
          <label className="flex min-h-10 items-center gap-2 text-sm">
            <input type="checkbox" checked={remoteOnly} onChange={(event) => setRemoteOnly(event.target.checked)} />
            Remoto
          </label>
          <input value={stack} onChange={(event) => setStack(event.target.value)} placeholder="Stack o empresa" aria-label="Filtrar por stack o empresa" className="h-10 rounded-full border border-white/15 bg-transparent px-3 text-sm" />
          <button type="button" className="min-h-10 text-sm underline" onClick={markSeen}>Marcar vistas</button>
          <button
            type="button"
            className="min-h-10 text-sm underline"
            onClick={() => {
              if (!("Notification" in window)) return
              void Notification.requestPermission()
            }}
          >
            Avisarme en este navegador
          </button>
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <ul className="space-y-2 text-xs text-muted-foreground">
          {(payload?.sources ?? []).map((source) => (
            <li key={source.id}>{source.ok ? "En línea" : "No respondió"} · {source.label}: {source.count}. {source.note}</li>
          ))}
        </ul>
        {filtered.length === 0 ? (
          <p className="rounded-3xl border border-white/10 p-4 text-sm">
            No hay avisos con este filtro ahora. Prueba «Web» o «Todas». Un tablero vacío no significa que no existan prácticas: solo que esta descarga no trajo ese título.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((offer) => (
              <li key={offer.id} className="glass rounded-3xl p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {!seen.includes(offer.id) ? <span className="rounded-full bg-[#9fdfff]/20 px-2 py-0.5 text-[#9fdfff]">Nuevo</span> : null}
                  <span className="text-muted-foreground">{offer.source}</span>
                  <span>{offer.level === "practica" ? "Práctica" : offer.level === "junior" ? "Junior" : "Web"}</span>
                  {offer.remote ? <span>Remoto</span> : null}
                </div>
                <h2 className="mt-1 font-serif text-2xl leading-tight">{offer.title}</h2>
                <p className="text-sm">{offer.company}{offer.city ? ` · ${offer.city}` : ""}</p>
                <p className="mt-1 text-xs text-muted-foreground">{distanceNote(offer, other)}</p>
                {offer.url ? <a className="mt-2 inline-flex min-h-10 items-center text-sm underline" href={offer.url} target="_blank" rel="noreferrer">Abrir aviso</a> : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function storedIds(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(SEEN_KEY) ?? "[]")
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : []
  } catch {
    return []
  }
}

function ago(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000))
  if (minutes < 1) return "hace un momento"
  if (minutes < 60) return `hace ${minutes} min`
  const hours = Math.round(minutes / 60)
  if (hours < 48) return `hace ${hours} h`
  return `hace ${Math.round(hours / 24)} días`
}

function distanceNote(offer: Offer, places: { name: string; lat: number | null; lng: number | null }[]): string {
  if (offer.lat == null || offer.lng == null) return "Sin ciudad reconocida: no se dibuja en el planeta. El punto, cuando hay ciudad, es el centro urbano, no la oficina."
  let best: { name: string; km: number } | null = null
  for (const place of places) {
    if (place.lat == null || place.lng == null) continue
    const km = haversineKm(offer.lat, offer.lng, place.lat, place.lng)
    if (!best || km < best.km) best = { name: place.name, km }
  }
  if (!best) return "Centro de la ciudad. Todavía no hay un lugar del otro perfil en este destino para medir la distancia."
  return `Centro de la ciudad, a ${formatKm(best.km)} en línea recta de ${best.name}.`
}
