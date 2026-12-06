"use client"

import dynamic from "next/dynamic"
import { useEffect, useMemo, useState } from "react"
import { FilterFields, matchOptions, useFilters, useMatchOptions } from "@/components/filters"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { formatKm } from "@/lib/format"
import { nearestPartner, placeMatches, rankPairs, textHits } from "@/lib/match"
import { useWorkspace } from "@/lib/workspace"
import type { Person, Place } from "@/lib/types"
import type { GlobeArc, GlobePin } from "@/components/globe-scene"

const GlobeScene = dynamic(() => import("@/components/globe-scene"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-muted-foreground">Encendiendo el planeta…</div>,
})

const CityMap = dynamic(() => import("@/components/city-map"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-muted-foreground">Abriendo el mapa…</div>,
})

export function PlanetScreen() {
  const { workspace } = useWorkspace()
  const filters = useFilters()
  const options = useMatchOptions()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [surface, setSurface] = useState<"globe" | "map">("globe")
  const [altitude, setAltitude] = useState(1.65)
  const [view, setView] = useState({ lat: 5.4, lng: -74.85 })
  const [focus, setFocus] = useState<{ lat: number; lng: number; altitude: number; key: number } | null>(null)

  useEffect(() => {
    const id = window.sessionStorage.getItem("planeta.focus")
    if (!id) return
    window.sessionStorage.removeItem("planeta.focus")
    const place = workspace.places.find((item) => item.id === id)
    const handle = window.setTimeout(() => {
      setSelectedId(id)
      if (place?.lat != null && place.lng != null) {
        setFocus({ lat: place.lat, lng: place.lng, altitude: 0.32, key: Date.now() })
        setView({ lat: place.lat, lng: place.lng })
      }
    }, 0)
    return () => window.clearTimeout(handle)
  }, [workspace.places])

  const visible = useMemo(() => {
    return workspace.places.filter((place) => {
      if (filters.who !== "ambos" && place.personId !== filters.who) return false
      const person = workspace.people.find((item) => item.id === place.personId)
      if (!person) return false
      return placeMatches(person, place, options).ok && textHits(place, filters.query)
    })
  }, [filters.query, filters.who, options, workspace.people, workspace.places])

  const pairs = useMemo(
    () => rankPairs(workspace.people, visible, options).slice(0, 5),
    [options, visible, workspace.people],
  )

  const selected = visible.find((place) => place.id === selectedId) ?? null
  const partner = selected ? nearestPartner(selected, workspace.people, visible, options) : null

  const pins = useMemo<GlobePin[]>(() => {
    const close = altitude < 0.85
    if (close) {
      return visible.flatMap((place) => {
        if (place.lat == null || place.lng == null) return []
        const near = nearestPartner(place, workspace.people, visible, options)
        const person = workspace.people.find((item) => item.id === place.personId)
        const far = Boolean(near && person && overMax(workspace.people, near.km))
        return [{
          id: place.id,
          lat: place.lat,
          lng: place.lng,
          color: far ? dim(place.personId) : (person?.color ?? "#fff"),
          radius: place.id === selectedId ? 0.62 : place.personId === "tifa" ? 0.5 : 0.28 + place.fit * 0.06,
          name: place.name,
          city: place.city,
          personId: place.personId,
        }]
      })
    }
    const groups = new Map<string, Place[]>()
    for (const place of visible) {
      if (place.lat == null || place.lng == null) continue
      const key = `${place.personId}|${place.city}`
      groups.set(key, [...(groups.get(key) ?? []), place])
    }
    return [...groups.entries()].flatMap(([key, places]) => {
      const [personId, city] = key.split("|")
      const person = workspace.people.find((item) => item.id === personId)
      const lat = places.reduce((sum, place) => sum + (place.lat ?? 0), 0) / places.length
      const lng = places.reduce((sum, place) => sum + (place.lng ?? 0), 0) / places.length
      return [{
        id: `cluster-${key}`,
        lat,
        lng,
        color: person?.color ?? "#fff",
        radius: 0.55,
        name: `${city} · ${places.length}`,
        city: city ?? "",
        personId: personId === "tifa" ? "tifa" : "joshua",
      }]
    })
  }, [altitude, options, selectedId, visible, workspace.people])

  const arcs: GlobeArc[] = pairs.flatMap((pair) => {
    if (pair.a.lat == null || pair.b.lat == null || pair.a.lng == null || pair.b.lng == null) return []
    return [{
      id: pair.id,
      startLat: pair.a.lat,
      startLng: pair.a.lng,
      endLat: pair.b.lat,
      endLng: pair.b.lng,
      km: pair.km,
      active: selected != null && (selected.id === pair.a.id || selected.id === pair.b.id),
    }]
  })

  function choose(id: string) {
    if (id.startsWith("cluster-")) {
      const pin = pins.find((item) => item.id === id)
      if (!pin) return
      setFocus({ lat: pin.lat, lng: pin.lng, altitude: 0.34, key: Date.now() })
      setAltitude(0.34)
      return
    }
    setSelectedId(id)
    const place = visible.find((item) => item.id === id)
    if (place?.lat != null && place.lng != null) {
      setView({ lat: place.lat, lng: place.lng })
      if (surface === "globe") setFocus({ lat: place.lat, lng: place.lng, altitude: 0.28, key: Date.now() })
    }
  }

  const pinnedCount = visible.filter((place) => place.lat != null).length
  const hiddenCount = workspace.places.length - visible.length

  return (
    <div className="flex h-full min-h-0">
      <aside className="glass hidden w-[340px] shrink-0 flex-col border-y-0 border-l-0 lg:flex">
        <div className="border-b border-white/10 px-4 py-4">
          <p className="font-serif text-3xl leading-none">El mapa</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {pinnedCount} en el planeta · {hiddenCount} fuera de los filtros
          </p>
        </div>
        <div className="border-b border-white/10 px-4 py-4">
          <FilterFields />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
          <PlaceList places={visible} people={workspace.people} selectedId={selectedId} onSelect={choose} options={options} />
        </div>
      </aside>
      <section className="relative min-h-0 min-w-0 flex-1">
        <div className="absolute top-3 right-3 left-3 z-10 flex flex-wrap items-center gap-2 lg:left-auto">
          <div className="glass flex rounded-full p-1 text-xs">
            <button type="button" className={`rounded-full px-3 py-1.5 ${surface === "globe" ? "bg-white/15" : ""}`} onClick={() => setSurface("globe")} aria-pressed={surface === "globe"}>Planeta</button>
            <button type="button" className={`rounded-full px-3 py-1.5 ${surface === "map" ? "bg-white/15" : ""}`} onClick={() => { const point = selected?.lat != null ? selected : visible.find((place) => place.lat != null); if (point?.lat != null && point.lng != null) setView({ lat: point.lat, lng: point.lng }); setSurface("map") }} aria-pressed={surface === "map"}>Mapa</button>
          </div>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="secondary" className="h-9 lg:hidden">Filtros y lista</Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[min(100%,380px)] overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Filtros</SheetTitle>
              </SheetHeader>
              <div className="px-4 pb-6">
                <FilterFields />
                <div className="mt-4">
                  <PlaceList places={visible} people={workspace.people} selectedId={selectedId} onSelect={choose} options={options} />
                </div>
              </div>
            </SheetContent>
          </Sheet>
          <p className="glass hidden rounded-full px-3 py-1.5 text-xs text-muted-foreground sm:block">
            Acerca el planeta para bajar a la ciudad
          </p>
        </div>
        {surface === "globe" ? (
          <GlobeScene
            pins={pins}
            arcs={arcs}
            onSelect={choose}
            focus={focus}
            onAltitude={(next, lat, lng) => {
              setAltitude(next)
              setView({ lat, lng })
              if (next < 0.11) setSurface("map")
            }}
          />
        ) : (
          <CityMap
            places={visible.flatMap((place) => {
              if (place.lat == null || place.lng == null) return []
              const person = workspace.people.find((item) => item.id === place.personId)
              const near = nearestPartner(place, workspace.people, visible, options)
              const far = Boolean(near && overMax(workspace.people, near.km))
              return [{ id: place.id, lat: place.lat, lng: place.lng, color: far ? dim(place.personId) : (person?.color ?? "#fff"), dim: far }]
            })}
            selectedId={selectedId}
            onSelect={choose}
            center={view}
            zoom={12}
            entryKey={`${view.lat.toFixed(2)}-${view.lng.toFixed(2)}`}
            link={
              selected?.lat != null && selected.lng != null && partner
                ? { from: [selected.lng, selected.lat], to: [partner.place.lng!, partner.place.lat!] }
                : null
            }
            onLeave={() => setSurface("globe")}
          />
        )}
        {selected ? (
          <article className="glass absolute inset-x-3 bottom-3 rounded-3xl p-4 sm:max-w-md">
            <p className="text-xs tracking-wide uppercase" style={{ color: personColor(workspace.people, selected.personId) }}>
              {selected.personId === "joshua" ? "Joshua" : "Tifa"} · {selected.city}
            </p>
            <h2 className="font-serif text-2xl leading-tight">{selected.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{selected.category}</p>
            {partner ? (
              <p className="mt-3 text-sm">
                A <strong>{formatKm(partner.km)}</strong> en línea recta de {partner.place.name}
                {overMax(workspace.people, partner.km) ? " · más lejos que el máximo" : ""}
              </p>
            ) : null}
            {selected.locationConfidence === "por-confirmar" ? (
              <p className="mt-2 text-xs text-muted-foreground">Ubicación por confirmar</p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              {selected.careerUrl ? (
                <a className="text-sm underline underline-offset-4" href={selected.careerUrl} target="_blank" rel="noreferrer">
                  {selected.careerLabel || "Ver empleo"}
                </a>
              ) : null}
              {selected.website ? (
                <a className="text-sm text-muted-foreground underline underline-offset-4" href={selected.website} target="_blank" rel="noreferrer">
                  Sitio
                </a>
              ) : null}
            </div>
          </article>
        ) : (
          <p className="glass absolute bottom-3 left-3 hidden rounded-full px-3 py-1.5 text-xs text-muted-foreground sm:block">
            Cian es Joshua. Coral es Tifa. Los arcos unen los pares más cercanos.
          </p>
        )}
      </section>
    </div>
  )
}

function PlaceList({
  places,
  people,
  selectedId,
  onSelect,
  options,
}: {
  places: Place[]
  people: Person[]
  selectedId: string | null
  onSelect: (id: string) => void
  options: ReturnType<typeof matchOptions>
}) {
  const { workspace } = useWorkspace()
  if (places.length === 0) {
    return <p className="px-2 py-6 text-sm text-muted-foreground">Ningún lugar pasa estos filtros.</p>
  }
  return (
    <ul className="space-y-1">
      {places.map((place) => {
        const partner = place.lat == null ? null : nearestPartner(place, workspace.people, places, options)
        const person = people.find((item) => item.id === place.personId)
        return (
          <li key={place.id}>
            <button
              type="button"
              onClick={() => onSelect(place.id)}
              className={`w-full rounded-2xl px-3 py-2.5 text-left ${selectedId === place.id ? "bg-white/10" : "hover:bg-white/5"}`}
            >
              <span className="flex items-start gap-2">
                <span className="mt-1 size-2 shrink-0 rounded-full" style={{ background: person?.color }} />
                <span>
                  <span className="block text-sm">{place.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {place.city}
                    {place.lat == null ? " · sin ubicación" : ""}
                    {partner ? ` · ${formatKm(partner.km)}` : ""}
                    {place.locationConfidence === "por-confirmar" ? " · por confirmar" : ""}
                  </span>
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function overMax(people: Person[], km: number): boolean {
  return people.some((person) => km > person.maxDistanceKm)
}

function dim(personId: Place["personId"]): string {
  return personId === "tifa" ? "#6d4b3d" : "#245868"
}

function personColor(people: Person[], id: Place["personId"]): string {
  return people.find((person) => person.id === id)?.color ?? "#fff"
}
