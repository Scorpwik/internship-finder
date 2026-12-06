"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { placesFromCsv } from "@/lib/csv"
import { isWorkspace } from "@/lib/seed"
import { splitList } from "@/lib/text"
import { useWorkspace } from "@/lib/workspace"
import type { Modality, Person } from "@/lib/types"

const MODES: Modality[] = ["presencial", "hibrido", "remoto"]

export function ProfilesScreen() {
  const { workspace, updatePerson, setPasscode, importPlaces, replaceAll, resetSeed, mode, storageNote } = useWorkspace()
  const [pass, setPass] = useState("")
  const fileRef = useRef<HTMLInputElement>(null)
  const csvRef = useRef<HTMLInputElement>(null)

  function download() {
    const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "planeta-pasantias.json"
    link.click()
    URL.revokeObjectURL(url)
  }

  async function onJson(file: File) {
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!isWorkspace(parsed)) {
        toast.error("Ese JSON no tiene la forma del tablero.")
        return
      }
      replaceAll(parsed)
      toast.success("Tablero importado.")
    } catch {
      toast.error("No pude leer el JSON.")
    }
  }

  async function onCsv(file: File) {
    const added = importPlaces(placesFromCsv(await file.text(), "joshua"))
    toast.success(added === 0 ? "Esas filas ya estaban." : `Se agregaron ${added} lugares.`)
  }

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-col gap-4 overflow-y-auto px-4 py-5">
      <header>
        <h1 className="font-serif text-4xl">Perfiles</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Lo que cada quien necesita. El planeta y los pares usan estos datos para filtrar.{" "}
          {mode === "supabase" ? "El tablero se comparte por Supabase." : "Por ahora el tablero vive en este navegador."}
          {storageNote ? ` ${storageNote}` : ""}
        </p>
      </header>
      <div className="grid gap-4 lg:grid-cols-2">
        {workspace.people.map((person) => (
          <PersonCard key={person.id} person={person} onChange={(patch) => updatePerson(person.id, patch)} />
        ))}
      </div>
      <section className="glass space-y-3 rounded-3xl p-4">
        <h2 className="font-serif text-2xl">Clave compartida</h2>
        <p className="text-sm text-muted-foreground">
          Opcional. Solo tapa el tablero en el teléfono. No es una cuenta: si conectan Supabase, quien tenga la clave pública del proyecto puede leer los datos.
        </p>
        <div className="flex flex-wrap gap-2">
          <Input value={pass} onChange={(event) => setPass(event.target.value)} type="password" placeholder="Clave" aria-label="Clave compartida" className="max-w-xs" />
          <Button type="button" onClick={() => { void setPasscode(pass); toast.success("Clave guardada en este tablero.") }}>Guardar clave</Button>
          <Button type="button" variant="secondary" onClick={() => { setPass(""); void setPasscode(null); toast.success("Clave quitada.") }}>Quitar clave</Button>
        </div>
      </section>
      <section className="glass space-y-3 rounded-3xl p-4 pb-8">
        <h2 className="font-serif text-2xl">Datos</h2>
        <p className="text-sm text-muted-foreground">
          Exporten el JSON para pasarlo al otro teléfono. El CSV de la app está descrito en el README; también acepta el CSV de la investigación (empresa, encaje, dirección) y deja sin coordenadas lo que no las traiga.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={download}>Exportar JSON</Button>
          <Button type="button" variant="secondary" onClick={() => fileRef.current?.click()}>Importar JSON</Button>
          <Button type="button" variant="secondary" onClick={() => csvRef.current?.click()}>Importar CSV</Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              if (window.confirm("Esto vuelve a la lista del 6 de diciembre de 2026 y borra los lugares que hayan agregado.")) resetSeed()
            }}
          >
            Restablecer semilla
          </Button>
        </div>
        <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void onJson(file); event.target.value = "" }} />
        <input ref={csvRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void onCsv(file); event.target.value = "" }} />
      </section>
    </div>
  )
}

function PersonCard({ person, onChange }: { person: Person; onChange: (patch: Partial<Person>) => void }) {
  return (
    <article className="glass space-y-3 rounded-3xl p-4">
      <h2 className="font-serif text-3xl" style={{ color: person.color }}>{person.name}</h2>
      <Field label="Línea">
        <Input value={person.headline} onChange={(event) => onChange({ headline: event.target.value })} />
      </Field>
      <Field label="Universidad">
        <Input value={person.university} onChange={(event) => onChange({ university: event.target.value })} />
      </Field>
      <Field label="Ciudad de base">
        <Input value={person.baseCity} onChange={(event) => onChange({ baseCity: event.target.value })} />
      </Field>
      <Field label="Campo">
        <Input value={person.field} onChange={(event) => onChange({ field: event.target.value })} />
      </Field>
      <Field label="Tipo de práctica">
        <Input value={person.placementType} onChange={(event) => onChange({ placementType: event.target.value })} />
      </Field>
      <Field label="Habilidades (separadas por coma)">
        <Input value={person.skills.join(", ")} onChange={(event) => onChange({ skills: splitList(event.target.value) })} />
      </Field>
      <Field label="No quiere">
        <Input value={person.excludes.join(", ")} onChange={(event) => onChange({ excludes: splitList(event.target.value) })} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Semanas">
          <Input type="number" value={person.durationWeeks} onChange={(event) => onChange({ durationWeeks: Number(event.target.value) || 1 })} />
        </Field>
        <Field label="O en bloques de">
          <Input type="number" value={person.splitWeeks ?? ""} onChange={(event) => onChange({ splitWeeks: event.target.value === "" ? null : Number(event.target.value) })} />
        </Field>
      </div>
      <div className="flex items-center justify-between text-sm">
        <span>Acepta partir la práctica</span>
        <Switch checked={person.allowSplit} onCheckedChange={(checked) => onChange({ allowSplit: checked })} aria-label="Acepta partir la práctica" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Desde">
          <Input type="date" value={person.startDate ?? ""} onChange={(event) => onChange({ startDate: event.target.value || null })} />
        </Field>
        <Field label="Hasta">
          <Input type="date" value={person.endDate ?? ""} onChange={(event) => onChange({ endDate: event.target.value || null })} />
        </Field>
      </div>
      <Field label="Ciudades abiertas">
        <Input value={person.cities.join(", ")} onChange={(event) => onChange({ cities: splitList(event.target.value) })} />
      </Field>
      <fieldset className="space-y-1">
        <legend className="text-sm">Modalidad</legend>
        {MODES.map((mode) => (
          <label key={mode} className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={person.modalities.includes(mode)}
              onChange={(event) => {
                const modalities = event.target.checked
                  ? [...person.modalities, mode]
                  : person.modalities.filter((item) => item !== mode)
                onChange({ modalities })
              }}
            />
            {mode === "presencial" ? "Presencial" : mode === "hibrido" ? "Híbrido" : "Remoto"}
          </label>
        ))}
      </fieldset>
      <Field label="Pago">
        <select
          className="h-9 w-full rounded-lg border border-input bg-transparent px-2 text-sm"
          value={person.compensation}
          onChange={(event) => onChange({ compensation: event.target.value as Person["compensation"] })}
        >
          <option value="cualquiera">Cualquiera</option>
          <option value="pagada">Solo pagada</option>
          <option value="no-pagada">Solo no pagada</option>
        </select>
      </Field>
      <Field label="Idiomas">
        <Input value={person.languages.join(", ")} onChange={(event) => onChange({ languages: splitList(event.target.value) })} />
      </Field>
      <div className="space-y-2">
        <Label>Distancia máxima al otro: {person.maxDistanceKm} km</Label>
        <Slider min={5} max={500} step={5} value={[person.maxDistanceKm]} onValueChange={(value) => onChange({ maxDistanceKm: value[0] ?? 40 })} aria-label={`Distancia máxima de ${person.name}`} />
      </div>
      <Field label="Especies">
        <Input value={person.species.join(", ")} onChange={(event) => onChange({ species: splitList(event.target.value) })} />
      </Field>
      <div className="flex items-center justify-between text-sm">
        <span>Prefiere hospital universitario</span>
        <Switch checked={person.wantsUniversityHospital} onCheckedChange={(checked) => onChange({ wantsUniversityHospital: checked })} aria-label="Prefiere hospital universitario" />
      </div>
      <Field label="Notas">
        <Textarea value={person.notes} onChange={(event) => onChange({ notes: event.target.value })} />
      </Field>
    </article>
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
