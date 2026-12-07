"use client"

import { createContext, useContext, useMemo, useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { useWorkspace } from "@/lib/workspace"
import type { MatchOptions, PersonId } from "@/lib/types"

export type Who = "ambos" | PersonId

interface FilterState extends MatchOptions {
  query: string
  who: Who
  setQuery: (value: string) => void
  setWho: (value: Who) => void
  setMinFit: (value: number) => void
  setOnlyNext: (value: boolean) => void
  setHideDesign: (value: boolean) => void
  setHideClosed: (value: boolean) => void
  setShowDiscarded: (value: boolean) => void
}

const FilterContext = createContext<FilterState | null>(null)

export function FiltersProvider({ children }: { children: React.ReactNode }) {
  const [query, setQuery] = useState("")
  const [who, setWho] = useState<Who>("ambos")
  const [minFit, setMinFit] = useState(1)
  const [onlyNext, setOnlyNext] = useState(false)
  const [hideDesign, setHideDesign] = useState(false)
  const [hideClosed, setHideClosed] = useState(false)
  const [showDiscarded, setShowDiscarded] = useState(false)
  const value: FilterState = {
    query,
    who,
    minFit,
    onlyNext,
    hideDesign,
    hideClosed,
    showDiscarded,
    setQuery,
    setWho,
    setMinFit,
    setOnlyNext,
    setHideDesign,
    setHideClosed,
    setShowDiscarded,
  }
  return <FilterContext.Provider value={value}>{children}</FilterContext.Provider>
}

export function useFilters(): FilterState {
  const value = useContext(FilterContext)
  if (!value) throw new Error("useFilters tiene que vivir dentro de FiltersProvider")
  return value
}

export function useMatchOptions(): MatchOptions {
  const { minFit, onlyNext, hideDesign, hideClosed, showDiscarded } = useFilters()
  return useMemo(
    () => ({ minFit, onlyNext, hideDesign, hideClosed, showDiscarded }),
    [minFit, onlyNext, hideDesign, hideClosed, showDiscarded],
  )
}

export function matchOptions(filters: FilterState): MatchOptions {
  return {
    minFit: filters.minFit,
    onlyNext: filters.onlyNext,
    hideDesign: filters.hideDesign,
    hideClosed: filters.hideClosed,
    showDiscarded: filters.showDiscarded,
  }
}

export function FilterFields() {
  const filters = useFilters()
  const { workspace, updatePerson } = useWorkspace()
  return (
    <div className="space-y-4">
      <Input
        value={filters.query}
        onChange={(event) => filters.setQuery(event.target.value)}
        placeholder="Buscar empresa, clínica, stack…"
        aria-label="Buscar lugares"
      />
      <div className="flex rounded-full border border-white/10 p-1 text-xs">
        {(
          [
            ["ambos", "Los dos"],
            ["joshua", "Perfil A"],
            ["tifa", "Perfil B"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`flex-1 rounded-full px-2 py-1.5 ${filters.who === id ? "bg-white/10 text-foreground" : "text-muted-foreground"}`}
            onClick={() => filters.setWho(id)}
            aria-pressed={filters.who === id}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <Label>Encaje mínimo</Label>
          <span className="text-muted-foreground">{filters.minFit === 1 ? "todos" : filters.minFit === 2 ? "medio o alto" : "solo alto"}</span>
        </div>
        <Slider
          min={1}
          max={3}
          step={1}
          value={[filters.minFit ?? 1]}
          onValueChange={(value) => filters.setMinFit(value[0] ?? 1)}
          aria-label="Encaje mínimo"
        />
      </div>
      {workspace.people.map((person) => (
        <div key={person.id} className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <Label htmlFor={`dist-${person.id}`}>
              <span style={{ color: person.color }}>{person.id === "tifa" ? "Perfil B" : "Perfil A"}</span>
              <span className="text-muted-foreground"> · máximo {person.maxDistanceKm} km</span>
            </Label>
          </div>
          <Slider
            id={`dist-${person.id}`}
            min={5}
            max={500}
            step={5}
            value={[person.maxDistanceKm]}
            onValueChange={(value) => updatePerson(person.id, { maxDistanceKm: value[0] ?? 40 })}
            aria-label={`Distancia máxima del ${person.id === "tifa" ? "perfil B" : "perfil A"}`}
          />
        </div>
      ))}
      <Toggle label="Solo si el stack menciona Next.js" checked={Boolean(filters.onlyNext)} onChange={filters.setOnlyNext} />
      <Toggle label="Ocultar estudios de diseño" checked={Boolean(filters.hideDesign)} onChange={filters.setHideDesign} />
      <Toggle label="Ocultar convocatorias cerradas" checked={Boolean(filters.hideClosed)} onChange={filters.setHideClosed} />
      <Toggle label="Mostrar descartados" checked={Boolean(filters.showDiscarded)} onChange={filters.setShowDiscarded} />
    </div>
  )
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  )
}
