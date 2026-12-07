"use client"

import dynamic from "next/dynamic"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { splitList } from "@/lib/text"
import type { Modality, PersonId, Place, PlaceStatus, PlaceType } from "@/lib/types"

const CityMap = dynamic(() => import("@/components/city-map"), { ssr: false })

const MODES: Modality[] = ["presencial", "hibrido", "remoto"]

export function PlaceForm({
  place,
  open,
  onOpenChange,
  onSave,
  onDelete,
}: {
  place: Place | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (place: Place) => void
  onDelete?: (id: string) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
        {place ? (
          <FormBody key={place.id} place={place} onSave={onSave} onDelete={onDelete} onClose={() => onOpenChange(false)} />
        ) : null}
      </SheetContent>
    </Sheet>
  )
}

function FormBody({
  place,
  onSave,
  onDelete,
  onClose,
}: {
  place: Place
  onSave: (place: Place) => void
  onDelete?: (id: string) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(place)
  const [skillsText, setSkillsText] = useState(place.languages.join(", "))
  const [speciesText, setSpeciesText] = useState(place.species.join(", "))
  const [hits, setHits] = useState<{ lat: number; lng: number; label: string; source: string }[]>([])
  const [geoNote, setGeoNote] = useState("")
  const [error, setError] = useState("")
  const center = draft.lat != null && draft.lng != null ? { lat: draft.lat, lng: draft.lng } : { lat: 6.2, lng: -75.57 }

  function patch(partial: Partial<Place>) {
    setDraft((current) => ({ ...current, ...partial }))
  }

  async function geocode() {
    setError("")
    const query = [draft.address, draft.city, "Colombia"].filter(Boolean).join(", ")
    const response = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`)
    const data = (await response.json()) as {
      results?: { lat: number; lng: number; label: string; source: string }[]
      source?: string
      note?: string
      error?: string
    }
    setHits(data.results ?? [])
    setGeoNote(data.note || data.error || (data.source ? `Fuente: ${data.source}` : ""))
  }

  function save() {
    if (!draft.name.trim()) {
      setError("Ponle un nombre al lugar.")
      return
    }
    const lat = draft.lat
    const lng = draft.lng
    if ((lat == null) !== (lng == null)) {
      setError("Latitud y longitud van juntas, o las dos vacías.")
      return
    }
    onSave({
      ...draft,
      name: draft.name.trim(),
      languages: splitList(skillsText),
      species: splitList(speciesText),
      pinPrecision: lat == null ? null : draft.pinPrecision,
    })
    onClose()
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle>{place.sourceId === "manual" && place.name === "" ? "Nuevo lugar" : "Editar lugar"}</SheetTitle>
      </SheetHeader>
      <div className="space-y-4 px-4 pb-4">
        <Field label="Persona">
          <Select value={draft.personId} onValueChange={(value) => patch({ personId: value as PersonId })}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="joshua">Perfil A</SelectItem>
              <SelectItem value="tifa">Perfil B</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Nombre">
          <Input aria-label="Nombre del lugar" value={draft.name} onChange={(event) => patch({ name: event.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tipo">
            <Select value={draft.type} onValueChange={(value) => patch({ type: value as PlaceType })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="empresa">Empresa</SelectItem>
                <SelectItem value="universidad">Universidad</SelectItem>
                <SelectItem value="hospital">Hospital</SelectItem>
                <SelectItem value="centro">Centro</SelectItem>
                <SelectItem value="otro">Otro</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Estado">
            <Select value={draft.status} onValueChange={(value) => patch({ status: value as PlaceStatus })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="interesado">Interesado</SelectItem>
                <SelectItem value="aplicado">Aplicado</SelectItem>
                <SelectItem value="aceptado">Aceptado</SelectItem>
                <SelectItem value="descartado">Descartado</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Field label="Categoría">
          <Input value={draft.category} onChange={(event) => patch({ category: event.target.value })} placeholder="Software factory, hospital veterinario…" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Ciudad">
            <Input value={draft.city} onChange={(event) => patch({ city: event.target.value })} />
          </Field>
          <Field label="Zona">
            <Input value={draft.zone} onChange={(event) => patch({ zone: event.target.value })} />
          </Field>
        </div>
        <Field label="Dirección">
          <Input value={draft.address} onChange={(event) => patch({ address: event.target.value })} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => void geocode()}>Buscar coordenadas</Button>
          <span className="self-center text-xs text-muted-foreground">{geoNote}</span>
        </div>
        {hits.length > 0 ? (
          <ul className="space-y-1 text-sm">
            {hits.map((hit) => (
              <li key={`${hit.lat}-${hit.lng}-${hit.label}`}>
                <button
                  type="button"
                  className="w-full rounded-xl px-2 py-1.5 text-left hover:bg-white/5"
                  onClick={() => {
                    patch({
                      lat: hit.lat,
                      lng: hit.lng,
                      pinPrecision: "calle",
                      locationConfidence: "por-confirmar",
                      locationSource: `${hit.source}: ${hit.label}`,
                    })
                    setHits([])
                  }}
                >
                  {hit.label}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="overflow-hidden rounded-2xl border border-white/10">
          <CityMap
            className="h-56 w-full"
            places={
              draft.lat != null && draft.lng != null
                ? [{ id: draft.id, lat: draft.lat, lng: draft.lng, color: draft.personId === "tifa" ? "#ff9a6e" : "#5ce1ff", dim: false }]
                : []
            }
            center={center}
            zoom={draft.lat == null ? 11 : 14}
            entryKey={`${draft.id}-${center.lat.toFixed(1)}-${center.lng.toFixed(1)}`}
            pick
            onPick={(lat, lng) =>
              patch({
                lat,
                lng,
                pinPrecision: "punto",
                locationConfidence: "por-confirmar",
                locationSource: "Punto elegido en el mapa",
              })
            }
          />
        </div>
        <p className="text-xs text-muted-foreground">Toca el mapa para poner el punto. Si no hay dirección segura, déjalo vacío: irá a Sin ubicación.</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Latitud">
            <Input value={draft.lat ?? ""} onChange={(event) => patch({ lat: event.target.value === "" ? null : Number(event.target.value), pinPrecision: "punto" })} inputMode="decimal" />
          </Field>
          <Field label="Longitud">
            <Input value={draft.lng ?? ""} onChange={(event) => patch({ lng: event.target.value === "" ? null : Number(event.target.value), pinPrecision: "punto" })} inputMode="decimal" />
          </Field>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span>Dirección confirmada</span>
          <Switch
            checked={draft.locationConfidence === "confirmada"}
            onCheckedChange={(checked) => patch({ locationConfidence: checked ? "confirmada" : "por-confirmar" })}
            aria-label="Dirección confirmada"
          />
        </div>
        <Field label="Sitio web">
          <Input value={draft.website} onChange={(event) => patch({ website: event.target.value })} />
        </Field>
        <Field label="Página de empleo o práctica">
          <Input value={draft.careerUrl} onChange={(event) => patch({ careerUrl: event.target.value })} />
        </Field>
        <Field label="Etiqueta del enlace">
          <Input value={draft.careerLabel} onChange={(event) => patch({ careerLabel: event.target.value })} />
        </Field>
        <Field label="Stack">
          <Input value={draft.stack} onChange={(event) => patch({ stack: event.target.value })} placeholder="Next.js, TypeScript…" />
        </Field>
        <Field label="Nota de extranjero / remoto">
          <Input value={draft.foreignNote} onChange={(event) => patch({ foreignNote: event.target.value })} />
        </Field>
        <Field label="Encaje (1 a 3)">
          <Input type="number" min={1} max={3} value={draft.fit} onChange={(event) => patch({ fit: Number(event.target.value) || 1 })} />
        </Field>
        <fieldset className="space-y-2">
          <legend className="text-sm">Modalidad</legend>
          {MODES.map((mode) => (
            <label key={mode} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={draft.modalities.includes(mode)}
                onChange={(event) => {
                  const modalities = event.target.checked
                    ? [...draft.modalities, mode]
                    : draft.modalities.filter((item) => item !== mode)
                  patch({ modalities })
                }}
              />
              {mode === "presencial" ? "Presencial" : mode === "hibrido" ? "Híbrido" : "Remoto"}
            </label>
          ))}
        </fieldset>
        <Field label="Pago">
          <Select value={draft.compensation} onValueChange={(value) => patch({ compensation: value as Place["compensation"] })}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="por-confirmar">Por confirmar</SelectItem>
              <SelectItem value="pagada">Pagada</SelectItem>
              <SelectItem value="no-pagada">No pagada</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Idiomas">
          <Input value={skillsText} onChange={(event) => setSkillsText(event.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Semanas mínimas">
            <Input value={draft.durationWeeksMin ?? ""} onChange={(event) => patch({ durationWeeksMin: event.target.value === "" ? null : Number(event.target.value) })} inputMode="numeric" />
          </Field>
          <Field label="Semanas máximas">
            <Input value={draft.durationWeeksMax ?? ""} onChange={(event) => patch({ durationWeeksMax: event.target.value === "" ? null : Number(event.target.value) })} inputMode="numeric" />
          </Field>
        </div>
        <Field label="Fecha límite">
          <Input type="date" value={draft.deadline ?? ""} onChange={(event) => patch({ deadline: event.target.value || null })} />
        </Field>
        <Field label="Requisitos">
          <Textarea value={draft.requirements} onChange={(event) => patch({ requirements: event.target.value })} />
        </Field>
        <Field label="Notas">
          <Textarea value={draft.notes} onChange={(event) => patch({ notes: event.target.value })} />
        </Field>
        <Field label="Especies (veterinaria)">
          <Input value={speciesText} onChange={(event) => setSpeciesText(event.target.value)} placeholder="pequeños, equinos, fauna" />
        </Field>
        <div className="flex items-center justify-between text-sm">
          <span>Hospital universitario</span>
          <Switch checked={draft.universityHospital} onCheckedChange={(checked) => patch({ universityHospital: checked })} aria-label="Hospital universitario" />
        </div>
        <div className="flex items-center justify-between text-sm">
          <span>Hay un veterinario a cargo</span>
          <Switch checked={draft.supervisesVet} onCheckedChange={(checked) => patch({ supervisesVet: checked })} aria-label="Veterinario a cargo" />
        </div>
        <div className="flex items-center justify-between text-sm">
          <span>Convocatoria cerrada</span>
          <Switch checked={draft.programClosed} onCheckedChange={(checked) => patch({ programClosed: checked })} aria-label="Convocatoria cerrada" />
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
      <SheetFooter className="flex-row justify-between">
        {onDelete ? (
          <Button type="button" variant="destructive" onClick={() => { if (window.confirm("¿Quitar este lugar del tablero?")) { onDelete(place.id); onClose() } }}>
            Eliminar
          </Button>
        ) : <span />}
        <Button type="button" onClick={save}>Guardar</Button>
      </SheetFooter>
    </>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5 text-sm">
      <Label>{label}</Label>
      {children}
    </div>
  )
}
