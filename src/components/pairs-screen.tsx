"use client"

import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { FilterFields, useMatchOptions } from "@/components/filters"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatKm, formatMinutes } from "@/lib/format"
import { rankPairs } from "@/lib/match"
import type { TravelEstimate } from "@/lib/types"
import { useWorkspace } from "@/lib/workspace"

const routeCache = new Map<string, TravelEstimate>()

export function PairsScreen() {
  const router = useRouter()
  const { workspace } = useWorkspace()
  const options = useMatchOptions()
  const pairs = useMemo(() => rankPairs(workspace.people, workspace.places, options), [options, workspace.people, workspace.places])
  const [routes, setRoutes] = useState<Record<string, TravelEstimate>>({})
  const unpinned = workspace.places.filter((place) => place.lat == null).length

  useEffect(() => {
    let cancel = false
    const pending = pairs.slice(0, 8).filter((pair) => !routeCache.has(pair.id))
    void (async () => {
      for (const pair of pending) {
        if (cancel || pair.a.lat == null || pair.b.lat == null || pair.a.lng == null || pair.b.lng == null) return
        try {
          const response = await fetch(
            `/api/ruta?from=${pair.a.lat},${pair.a.lng}&to=${pair.b.lat},${pair.b.lng}`,
          )
          if (!response.ok) continue
          const data = (await response.json()) as TravelEstimate
          routeCache.set(pair.id, data)
          if (!cancel) setRoutes((current) => ({ ...current, [pair.id]: data }))
        } catch {
          /* a failed estimate just leaves the straight-line distance */
        }
      }
      if (!cancel) {
        const cached: Record<string, TravelEstimate> = {}
        for (const pair of pairs.slice(0, 8)) {
          const hit = routeCache.get(pair.id)
          if (hit) cached[pair.id] = hit
        }
        setRoutes((current) => ({ ...cached, ...current }))
      }
    })()
    return () => {
      cancel = true
    }
  }, [pairs])

  const best = pairs[0]

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col gap-4 overflow-y-auto px-4 py-5">
      <header>
        <p className="text-xs tracking-[0.2em] text-muted-foreground uppercase">Verano 2027</p>
        <h1 className="font-serif text-4xl">Pares más cercanos</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Cada fila es un lugar de Joshua y uno de Tifa que pasan sus requisitos, ordenados por distancia en línea recta.
          Los tiempos de viaje son estimados. {unpinned} lugares siguen sin coordenadas y no entran en este ranking.
        </p>
      </header>
      <div className="glass rounded-3xl p-4">
        <FilterFields />
      </div>
      {best ? (
        <article className="glass rounded-3xl p-5">
          <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">El más cercano ahora</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-serif text-3xl leading-tight">
              <span style={{ color: "#5ce1ff" }}>{best.a.name}</span>
              <span className="text-muted-foreground"> y </span>
              <span style={{ color: "#ff9a6e" }}>{best.b.name}</span>
            </h2>
            <p className="font-serif text-4xl">{formatKm(best.km)}</p>
          </div>
          <TravelLine travel={routes[best.id]} />
        </article>
      ) : (
        <p className="glass rounded-3xl p-5 text-sm text-muted-foreground">
          Ningún par cabe en la distancia máxima. Sube los kilómetros de Joshua o de Tifa para incluir la otra ciudad.
        </p>
      )}
      <ol className="space-y-3 pb-8">
        {pairs.map((pair, index) => (
          <li key={pair.id} className="glass rounded-3xl p-4">
            <div className="flex items-start gap-3">
              <span className="font-serif text-2xl text-muted-foreground">{index + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-base">
                    <span style={{ color: "#5ce1ff" }}>{pair.a.name}</span>
                    <span className="text-muted-foreground"> · {pair.a.city}</span>
                    <span className="text-muted-foreground"> → </span>
                    <span style={{ color: "#ff9a6e" }}>{pair.b.name}</span>
                    <span className="text-muted-foreground"> · {pair.b.city}</span>
                  </p>
                  <p className="font-serif text-2xl">{formatKm(pair.km)}</p>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[linear-gradient(90deg,#5ce1ff,#ff9a6e)]"
                    style={{ width: `${Math.max(8, 100 - (pair.km / (pairs[pairs.length - 1]?.km || 1)) * 100)}%` }}
                  />
                </div>
                <TravelLine travel={routes[pair.id]} pending={index < 8} />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {pair.a.stack ? <Badge variant="secondary">{pair.a.stack}</Badge> : null}
                  {pair.a.fit >= 3 ? <Badge variant="outline">Encaje alto</Badge> : null}
                  {pair.warnings.slice(0, 3).map((warning) => (
                    <Badge key={warning} variant="outline">{warning}</Badge>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    className="h-9"
                    onClick={() => {
                      window.sessionStorage.setItem("planeta.focus", pair.a.id)
                      router.push("/")
                    }}
                  >
                    Ver en el planeta
                  </Button>
                  {pair.a.careerUrl ? (
                    <a className="inline-flex h-9 items-center text-sm underline underline-offset-4" href={pair.a.careerUrl} target="_blank" rel="noreferrer">
                      Empleo de Joshua
                    </a>
                  ) : null}
                  {pair.b.careerUrl ? (
                    <a className="inline-flex h-9 items-center text-sm underline underline-offset-4" href={pair.b.careerUrl} target="_blank" rel="noreferrer">
                      Ficha de Tifa
                    </a>
                  ) : null
                  }
                </div>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

function TravelLine({ travel, pending = true }: { travel?: TravelEstimate; pending?: boolean }) {
  if (!travel) {
    return pending ? <p className="mt-2 text-xs text-muted-foreground">Calculando tiempo estimado…</p> : null
  }
  const bits = [
    travel.driving ? `${formatMinutes(travel.driving.minutes)} en carro · estimado OSRM (${formatKm(travel.driving.km)} por vía)` : null,
    travel.walking ? `${formatMinutes(travel.walking.minutes)} a pie · estimado` : null,
    travel.flight ? `${formatMinutes(travel.flight.minutes)} en vuelo · estimado, no es un itinerario` : null,
  ].filter(Boolean)
  return <p className="mt-2 text-xs text-muted-foreground">{bits.join(" · ") || travel.note}</p>
}
