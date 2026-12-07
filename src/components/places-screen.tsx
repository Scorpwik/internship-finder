"use client"

import { useMemo, useState } from "react"
import { FilterFields, useFilters, useMatchOptions } from "@/components/filters"
import { PlaceForm } from "@/components/place-form"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { blankPlace } from "@/lib/seed"
import { fitLabel, statusLabel } from "@/lib/format"
import { placeMatches, textHits } from "@/lib/match"
import { useWorkspace } from "@/lib/workspace"
import type { Place } from "@/lib/types"

export function PlacesScreen() {
  const { workspace, activePersonId, upsertPlace, deletePlace } = useWorkspace()
  const filters = useFilters()
  const options = useMatchOptions()
  const [editing, setEditing] = useState<Place | null>(null)
  const [open, setOpen] = useState(false)

  const rows = useMemo(() => {
    return workspace.places.filter((place) => {
      if (filters.who !== "ambos" && place.personId !== filters.who) return false
      if (!textHits(place, filters.query)) return false
      const person = workspace.people.find((item) => item.id === place.personId)
      if (!person) return false
      return placeMatches(person, place, options).ok
    })
  }, [filters.query, filters.who, options, workspace.people, workspace.places])

  const pinned = rows.filter((place) => place.lat != null)
  const loose = rows.filter((place) => place.lat == null)

  function edit(place: Place) {
    setEditing(place)
    setOpen(true)
  }

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col gap-4 overflow-y-auto px-4 py-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-4xl">Lugares</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            {pinned.length} con punto en el mapa y {loose.length} sin ubicación. Nada sin dirección real se inventa en el mapa.
          </p>
        </div>
        <Button
          className="h-10"
          onClick={() => {
            setEditing(blankPlace(activePersonId))
            setOpen(true)
          }}
        >
          Agregar lugar
        </Button>
      </header>
      <div className="glass rounded-3xl p-4">
        <FilterFields />
      </div>
      <Tabs defaultValue="mapa">
        <TabsList>
          <TabsTrigger value="mapa">En el mapa ({pinned.length})</TabsTrigger>
          <TabsTrigger value="sin">Sin ubicación ({loose.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="mapa" className="mt-3">
          <PlaceTable places={pinned} onEdit={edit} />
        </TabsContent>
        <TabsContent value="sin" className="mt-3">
          <p className="mb-3 text-sm text-muted-foreground">
            Estas empresas están en la lista, pero no tienen una dirección que se pueda marcar. Puedes buscar una dirección real y editarlas, o dejarlas aquí.
          </p>
          <PlaceTable places={loose} onEdit={edit} />
        </TabsContent>
      </Tabs>
      <PlaceForm
        place={editing}
        open={open}
        onOpenChange={setOpen}
        onSave={upsertPlace}
        onDelete={deletePlace}
      />
    </div>
  )
}

function PlaceTable({ places, onEdit }: { places: Place[]; onEdit: (place: Place) => void }) {
  if (places.length === 0) return <p className="text-sm text-muted-foreground">No hay lugares en esta vista.</p>
  return (
    <ul className="space-y-2 pb-8">
      {places.map((place) => (
        <li key={place.id} className="glass rounded-2xl p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs" style={{ color: place.personId === "tifa" ? "#ff9a6e" : "#5ce1ff" }}>
                {place.personId === "tifa" ? "Perfil B" : "Perfil A"} · {place.city}
              </p>
              <h2 className="text-base">{place.name}</h2>
              <p className="text-sm text-muted-foreground">{place.category}</p>
            </div>
            <Button variant="secondary" className="h-9" onClick={() => onEdit(place)}>Editar</Button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge variant="outline">{fitLabel(place.fit)}</Badge>
            <Badge variant="secondary">{statusLabel(place.status)}</Badge>
            {place.stack ? <Badge variant="secondary">{place.stack}</Badge> : null}
            {place.locationConfidence === "por-confirmar" ? <Badge variant="outline">Por confirmar</Badge> : <Badge variant="outline">Dirección confirmada</Badge>}
            {place.programClosed ? <Badge variant="destructive">Convocatoria cerrada</Badge> : null}
            {place.foreignNote ? <Badge variant="outline">{place.foreignNote}</Badge> : null}
          </div>
          {place.address ? <p className="mt-2 text-xs text-muted-foreground">{place.address}</p> : null}
          <div className="mt-2 flex flex-wrap gap-3 text-sm">
            {place.careerUrl ? <a className="underline underline-offset-4" href={place.careerUrl} target="_blank" rel="noreferrer">{place.careerLabel || "Ver empleo"}</a> : null}
            {place.website ? <a className="text-muted-foreground underline underline-offset-4" href={place.website} target="_blank" rel="noreferrer">Sitio</a> : null}
          </div>
        </li>
      ))}
    </ul>
  )
}
