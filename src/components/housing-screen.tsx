"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { DestinationSelect } from "@/components/destination-select"
import { formatKm } from "@/lib/format"
import { ANCHORS, HOUSING_NOTE, NEIGHBORHOODS, SEARCH_LINKS, rankHousingPairs } from "@/lib/housing"
import { estimateLabel } from "@/lib/travel-client"
import { useWorkspace } from "@/lib/workspace"
import type { PersonId } from "@/lib/types"

export function HousingScreen() {
  const { workspace, addListing, removeListing, addComparison } = useWorkspace()
  const router = useRouter()
  const destinationId = workspace.plan?.destinationId && workspace.plan.destinationId !== "todas"
    ? workspace.plan.destinationId
    : "medellin"
  const listings = workspace.plan?.listings ?? []
  const anchorB = ANCHORS.find((item) => item.destinationId === destinationId && item.personId === "tifa") ?? null
  const anchorA = ANCHORS.find((item) => item.destinationId === destinationId && item.personId !== "tifa") ?? null
  const pairs = useMemo(
    () => rankHousingPairs(listings, destinationId, anchorA, anchorB),
    [anchorA, anchorB, destinationId, listings],
  )
  const links = SEARCH_LINKS[destinationId] ?? []
  const hints = NEIGHBORHOODS.filter((item) => item.destinationId === destinationId)

  async function trace(fromId: string, toId: string, fromName: string, toName: string, from: { lat: number; lng: number }, to: { lat: number; lng: number }) {
    const travel = await estimateLabel(from, to)
    addComparison({
      id: `${fromId}-${toId}`,
      fromId,
      toId,
      fromName,
      toName,
      km: travel.km,
      drivingMinutes: travel.driving?.minutes ?? null,
      createdAt: new Date().toISOString(),
    })
    window.sessionStorage.setItem("planeta.focus", fromId)
    router.push("/planeta")
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-6 sm:px-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-5">
        <header>
          <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">Vivienda</p>
          <h1 className="mt-2 font-serif text-4xl">Dos lugares cerca</h1>
          <p className="mt-3 text-sm text-muted-foreground">{HOUSING_NOTE}</p>
          <div className="mt-3"><DestinationSelect /></div>
        </header>
        <section className="glass rounded-3xl p-4">
          <h2 className="font-serif text-2xl">Búsquedas en vivo</h2>
          <p className="mt-1 text-sm text-muted-foreground">Enlaces a los buscadores. No son avisos concretos ni precios.</p>
          <ul className="mt-3 space-y-2">
            {links.map((link) => (
              <li key={link.url}>
                <a className="text-sm underline underline-offset-4" href={link.url} target="_blank" rel="noreferrer">{link.label}</a>
                <span className="ml-2 text-xs text-muted-foreground">revisado {link.checked}</span>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="font-serif text-2xl">Para orientarse</h2>
          <ul className="mt-3 space-y-2">
            {hints.map((hint) => (
              <li key={hint.id} className="rounded-2xl border border-white/10 px-3 py-2 text-sm">
                <strong>{hint.name}</strong>
                <span className="mt-1 block text-xs text-muted-foreground">{hint.note}</span>
              </li>
            ))}
            {anchorB ? <li className="rounded-2xl border border-white/10 px-3 py-2 text-sm"><strong>{anchorB.name}</strong><span className="mt-1 block text-xs text-muted-foreground">{anchorB.note}</span></li> : null}
          </ul>
        </section>
        <ListingForm destinationId={destinationId} onAdd={addListing} />
        <section>
          <h2 className="font-serif text-2xl">Pareja de alojamientos</h2>
          {pairs.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Agrega uno con coordenadas para el perfil A y otro para el perfil B. Ahí se ordenan por cercanía entre sí y a la sede de referencia.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {pairs.map((pair) => (
                <li key={`${pair.a.id}-${pair.b.id}`} className="glass rounded-3xl p-4 text-sm">
                  <p>{pair.a.title} y {pair.b.title}</p>
                  <p className="mt-1 text-muted-foreground">
                    {formatKm(pair.betweenKm)} entre los dos
                    {pair.aToWorkKm != null ? ` · A a ${formatKm(pair.aToWorkKm)} de la referencia` : ""}
                    {pair.bToWorkKm != null ? ` · B a ${formatKm(pair.bToWorkKm)}` : ""}
                    {pair.costCop != null ? ` · ${pair.costCop.toLocaleString("es-CO")} COP al mes, sumados` : " · falta el precio de alguno"}
                  </p>
                  {pair.a.lat != null && pair.b.lat != null ? (
                    <button type="button" className="mt-2 min-h-10 underline" onClick={() => void trace(pair.a.id, pair.b.id, pair.a.title, pair.b.title, { lat: pair.a.lat!, lng: pair.a.lng! }, { lat: pair.b.lat!, lng: pair.b.lng! })}>
                      Ver la línea en el planeta
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
        {listings.length > 0 ? (
          <ul className="space-y-2">
            {listings.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                <span>{item.title} · {item.personId === "joshua" ? "Perfil A" : "Perfil B"}{item.priceCop != null ? ` · ${item.priceCop.toLocaleString("es-CO")} COP` : ""}</span>
                <button type="button" className="min-h-10 text-muted-foreground underline" onClick={() => removeListing(item.id)}>Quitar</button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  )
}

function ListingForm({ destinationId, onAdd }: { destinationId: string; onAdd: (listing: import("@/lib/types").UserListing) => void }) {
  const [title, setTitle] = useState("")
  const [url, setUrl] = useState("")
  const [price, setPrice] = useState("")
  const [lat, setLat] = useState("")
  const [lng, setLng] = useState("")
  const [personId, setPersonId] = useState<PersonId>("joshua")
  const [neighborhood, setNeighborhood] = useState("")
  return (
    <form
      className="glass grid gap-2 rounded-3xl p-4 sm:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (!title.trim()) return
        const priceCop = Number(price.replace(",", "."))
        const latN = Number(lat)
        const lngN = Number(lng)
        onAdd({
          id: `casa-${crypto.randomUUID()}`,
          destinationId,
          personId,
          title: title.trim(),
          neighborhood: neighborhood.trim(),
          priceCop: Number.isFinite(priceCop) && price ? priceCop : null,
          url: url.trim(),
          lat: Number.isFinite(latN) ? latN : null,
          lng: Number.isFinite(lngN) ? lngN : null,
          furnished: "no-se",
          note: "",
        })
        setTitle("")
        setUrl("")
        setPrice("")
      }}
    >
      <h2 className="font-serif text-2xl sm:col-span-2">Agregar un aviso</h2>
      <input required aria-label="Título del aviso" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Título" className="h-10 rounded-xl border border-white/10 bg-transparent px-3 text-sm" />
      <input aria-label="Enlace" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://" className="h-10 rounded-xl border border-white/10 bg-transparent px-3 text-sm" />
      <input aria-label="Barrio" value={neighborhood} onChange={(event) => setNeighborhood(event.target.value)} placeholder="Barrio" className="h-10 rounded-xl border border-white/10 bg-transparent px-3 text-sm" />
      <input aria-label="Precio mensual en COP" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="Precio mensual COP" className="h-10 rounded-xl border border-white/10 bg-transparent px-3 text-sm" />
      <input aria-label="Latitud" value={lat} onChange={(event) => setLat(event.target.value)} placeholder="Latitud" className="h-10 rounded-xl border border-white/10 bg-transparent px-3 text-sm" />
      <input aria-label="Longitud" value={lng} onChange={(event) => setLng(event.target.value)} placeholder="Longitud" className="h-10 rounded-xl border border-white/10 bg-transparent px-3 text-sm" />
      <label className="text-sm">
        Para
        <select value={personId} onChange={(event) => setPersonId(event.target.value as PersonId)} className="ml-2 h-10 rounded-xl border border-white/10 bg-transparent px-2">
          <option value="joshua">Perfil A</option>
          <option value="tifa">Perfil B</option>
        </select>
      </label>
      <button type="submit" className="min-h-10 rounded-full bg-white/10 px-4 text-sm">Guardar aviso</button>
    </form>
  )
}
