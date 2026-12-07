"use client"

import { useMemo } from "react"
import { usePathname, useRouter } from "next/navigation"
import { CityChips, useCityParam } from "@/components/city-filter"
import { ProfilesScreen } from "@/components/profiles-screen"
import { formatKm } from "@/lib/format"
import { DESTINATIONS, destinationForCity, placeMatchesDestination } from "@/lib/destinations"
import { nearestPartner, placeMatches, rankPairs, textHits } from "@/lib/match"
import { useWorkspace } from "@/lib/workspace"
import type { PersonId, Place } from "@/lib/types"

type Vista = "lugares" | "pares" | "perfiles"

export function OportunidadesScreen() {
  const { workspace, updatePerson } = useWorkspace()
  const { ciudad, setCiudad, params } = useCityParam()
  const router = useRouter()
  const pathname = usePathname()
  const vista = (params.get("vista") as Vista) || "lugares"
  const quien = params.get("quien") || "ambos"
  const tipo = params.get("tipo") || "todas"
  const estado = params.get("estado") || "todas"
  const pais = params.get("pais") || "todas"
  const query = params.get("q") || ""
  const maxKm = clampKm(params.get("km"))

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString())
    const clear = value === "" || value === "todas" || (key === "vista" && value === "lugares") || (key === "km" && value === "40")
    if (clear) next.delete(key)
    else next.set(key, value)
    const text = next.toString()
    router.replace(text ? `${pathname}?${text}` : pathname, { scroll: false })
  }

  const people = useMemo(
    () => workspace.people.map((person) => ({ ...person, maxDistanceKm: maxKm })),
    [maxKm, workspace.people],
  )

  const cities = DESTINATIONS.filter((item) => pais === "todas" || item.country === pais)
  const cityActive = ciudad === "todas" || cities.some((item) => item.id === ciudad) ? ciudad : "todas"
  const types = useMemo(() => {
    const found = new Set(workspace.places.map((place) => place.category).filter(Boolean))
    return [...found].sort((a, b) => a.localeCompare(b, "es"))
  }, [workspace.places])

  const rows = useMemo(() => {
    return workspace.places.filter((place) => {
      if (!matchesPais(place, pais)) return false
      if (!placeMatchesDestination(place.city, cityActive)) return false
      if (quien !== "ambos" && place.personId !== quien) return false
      if (tipo !== "todas" && place.category !== tipo) return false
      if (estado === "abierta" && place.programClosed) return false
      if (estado === "vencida" && !place.programClosed) return false
      if (!textHits(place, query)) return false
      const person = people.find((item) => item.id === place.personId)
      if (!person) return false
      return placeMatches(person, place, { hideClosed: false, showDiscarded: true }).ok
    })
  }, [cityActive, estado, pais, people, query, quien, tipo, workspace.places])

  const sorted = useMemo(() => {
    return [...rows].sort((left, right) => {
      const leftKm = nearestPartner(left, people, rows)?.km ?? 9999
      const rightKm = nearestPartner(right, people, rows)?.km ?? 9999
      return leftKm - rightKm || left.name.localeCompare(right.name, "es")
    })
  }, [people, rows])

  const pairs = useMemo(
    () => rankPairs(people, rows).slice(0, 24),
    [people, rows],
  )

  return (
    <div className="grid h-full min-h-0 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <aside className="overflow-y-auto border-b border-white/10 p-4 lg:border-r lg:border-b-0">
        <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">Filtros</p>
        <label className="mt-3 block text-sm">
          Buscar
          <input value={query} onChange={(event) => setParam("q", event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-transparent px-3" aria-label="Buscar oportunidades" />
        </label>
        <fieldset className="mt-4">
          <legend className="text-sm">Vista</legend>
          <div className="mt-2 flex flex-wrap gap-1">
            {([
              ["lugares", "Lugares"],
              ["pares", "Pares"],
              ["perfiles", "Perfiles"],
            ] as const).map(([id, label]) => (
              <FilterChip key={id} on={vista === id} onClick={() => setParam("vista", id)}>{label}</FilterChip>
            ))}
          </div>
        </fieldset>
        <fieldset className="mt-4">
          <legend className="text-sm">Perfil</legend>
          <div className="mt-2 flex flex-wrap gap-1">
            <FilterChip on={quien === "joshua"} onClick={() => setParam("quien", "joshua")}>Perfil A · desarrollo</FilterChip>
            <FilterChip on={quien === "tifa"} onClick={() => setParam("quien", "tifa")}>Perfil B · veterinaria</FilterChip>
            <FilterChip on={quien === "ambos"} onClick={() => setParam("quien", "ambos")}>Los dos</FilterChip>
          </div>
        </fieldset>
        <fieldset className="mt-4">
          <legend className="text-sm">País</legend>
          <div className="mt-2 flex flex-wrap gap-1">
            <FilterChip on={pais === "todas"} onClick={() => setParam("pais", "todas")}>Todos</FilterChip>
            <FilterChip on={pais === "CO"} onClick={() => setParam("pais", "CO")}>Colombia</FilterChip>
            <FilterChip on={pais === "CL"} onClick={() => setParam("pais", "CL")}>Chile</FilterChip>
          </div>
        </fieldset>
        <div className="mt-4">
          <p className="text-sm">Ciudad</p>
          <div className="mt-2 flex flex-wrap gap-1">
            <FilterChip on={cityActive === "todas"} onClick={() => setCiudad("todas")}>Todas</FilterChip>
            {cities.map((item) => (
              <FilterChip key={item.id} on={cityActive === item.id} onClick={() => setCiudad(item.id)}>{item.city}</FilterChip>
            ))}
          </div>
        </div>
        <label className="mt-4 block text-sm">
          Tipo
          <select value={tipo} onChange={(event) => setParam("tipo", event.target.value)} className="mt-1 h-10 w-full rounded-xl border border-white/15 bg-transparent px-2" aria-label="Tipo de oportunidad">
            <option value="todas">Todos</option>
            {types.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <fieldset className="mt-4">
          <legend className="text-sm">Estado</legend>
          <div className="mt-2 flex flex-wrap gap-1">
            <FilterChip on={estado === "todas"} onClick={() => setParam("estado", "todas")}>Todos</FilterChip>
            <FilterChip on={estado === "abierta"} onClick={() => setParam("estado", "abierta")}>Abierta</FilterChip>
            <FilterChip on={estado === "vencida"} onClick={() => setParam("estado", "vencida")}>Vencida</FilterChip>
          </div>
        </fieldset>
        <label className="mt-4 block text-sm">
          Distancia máxima: {maxKm} km
          <input
            type="range"
            min={5}
            max={500}
            step={5}
            value={maxKm}
            aria-label="Distancia máxima"
            onChange={(event) => {
              const value = clampKm(event.target.value)
              setParam("km", String(value))
              for (const person of workspace.people) updatePerson(person.id, { maxDistanceKm: value })
            }}
            className="mt-2 w-full"
          />
        </label>
      </aside>
      <div className="min-h-0 overflow-y-auto p-4">
        <header className="sticky top-0 z-10 -mx-4 mb-4 border-b border-white/10 bg-[#070910]/90 px-4 py-3 backdrop-blur">
          <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">Oportunidades</p>
          <h1 className="font-serif text-3xl">Lugares, pares y perfiles</h1>
          <p className="mt-1 text-sm text-muted-foreground">{sorted.length} lugares en esta vista. Los pares se ordenan por distancia.</p>
          <div className="mt-2 lg:hidden"><CityChips /></div>
        </header>
        {vista === "perfiles" ? <ProfilesScreen /> : null}
        {vista === "pares" ? (
          pairs.length === 0 ? (
            <Empty text="Ningún par cabe en esta ciudad y esta distancia. Prueba otra ciudad o sube los kilómetros." />
          ) : (
            <ul className="grid gap-3 xl:grid-cols-2">
              {pairs.map((pair) => (
                <li key={pair.id} className="rounded-3xl border border-white/10 p-4">
                  <p className="font-serif text-3xl">{formatKm(pair.km)}</p>
                  <p className="mt-2 text-sm"><Role id="joshua" /> {pair.a.name}</p>
                  <p className="text-xs text-muted-foreground">{pair.a.city} · {pair.a.category}</p>
                  <p className="mt-2 text-sm"><Role id="tifa" /> {pair.b.name}</p>
                  <p className="text-xs text-muted-foreground">{pair.b.city} · {pair.b.category}</p>
                  {pair.a.locationConfidence === "por-confirmar" || pair.b.locationConfidence === "por-confirmar" ? (
                    <p className="mt-2 text-xs text-amber-100">Coordenadas aproximadas</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )
        ) : null}
        {vista === "lugares" ? (
          sorted.length === 0 ? (
            <Empty text="No hay lugares con estos filtros. Quita el tipo o cambia la ciudad." />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {sorted.map((place) => {
                const near = nearestPartner(place, people, rows)
                return (
                  <li key={place.id} className="flex flex-col rounded-3xl border border-white/10 p-4">
                    <div className="flex flex-wrap gap-1.5">
                      <Role id={place.personId} />
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs">{place.category || "Lugar"}</span>
                      {place.programClosed ? <span className="rounded-full bg-amber-200/15 px-2 py-0.5 text-xs text-amber-100">Vencida</span> : <span className="rounded-full bg-emerald-200/10 px-2 py-0.5 text-xs">Abierta</span>}
                    </div>
                    <h2 className="mt-2 font-serif text-2xl leading-tight">{place.name}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{place.city}{place.zone ? ` · ${place.zone}` : ""}</p>
                    {near ? <p className="mt-2 text-sm">{formatKm(near.km)} del otro perfil</p> : <p className="mt-2 text-sm text-muted-foreground">Sin par dentro de la distancia</p>}
                    {place.foreignNote ? <p className="mt-1 text-xs text-amber-100">{place.foreignNote}</p> : null}
                    {place.locationConfidence === "por-confirmar" ? <p className="mt-1 text-xs text-muted-foreground">Coordenadas aproximadas</p> : null}
                    {place.careerUrl ? <a className="mt-auto inline-flex min-h-10 items-center pt-2 text-sm underline" href={place.careerUrl} target="_blank" rel="noreferrer">Fuente</a> : null}
                  </li>
                )
              })}
            </ul>
          )
        ) : null}
      </div>
    </div>
  )
}

function Role({ id }: { id: PersonId }) {
  const vet = id === "tifa"
  return (
    <span className="rounded-full px-2 py-0.5 text-xs" style={{ color: vet ? "#ff9a6e" : "#5ce1ff", background: "rgb(255 255 255 / 8%)" }}>
      {vet ? "Perfil B" : "Perfil A"}
    </span>
  )
}

function FilterChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`min-h-10 rounded-full border px-3 text-sm ${on ? "border-[#9fdfff] bg-white/10" : "border-white/15 text-muted-foreground"}`}>
      {children}
    </button>
  )
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-3xl border border-dashed border-white/15 p-6 text-sm text-muted-foreground">{text}</p>
}

function matchesPais(place: Place, pais: string): boolean {
  if (pais === "todas") return true
  return destinationForCity(place.city)?.country === pais
}

function clampKm(value: string | null): number {
  const number = Number(value ?? 40)
  if (!Number.isFinite(number)) return 40
  return Math.min(500, Math.max(5, number))
}
