"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { CityChips, useCityParam } from "@/components/city-filter"
import { formatKm, formatMoney, formatUsd } from "@/lib/format"
import { ANCHORS, CATALOG, HOUSING_NOTE, NEIGHBORHOODS, SEARCH_LINKS, rankHousingPairs, type CatalogHome } from "@/lib/housing"
import { countryOfDestination } from "@/lib/destinations"
import { estimateLabel } from "@/lib/travel-client"
import { useWorkspace } from "@/lib/workspace"
import type { PersonId } from "@/lib/types"

export function HousingScreen() {
  const { workspace, addListing, removeListing, addComparison } = useWorkspace()
  const router = useRouter()
  const { ciudad: destinationId } = useCityParam()
  const listings = workspace.plan?.listings ?? []
  const anchorB = ANCHORS.find((item) => item.destinationId === destinationId && item.personId === "tifa") ?? null
  const anchorA = ANCHORS.find((item) => item.destinationId === destinationId && item.personId !== "tifa") ?? null
  const pairs = useMemo(
    () => rankHousingPairs(listings, destinationId, anchorA, anchorB).slice(0, 8),
    [anchorA, anchorB, destinationId, listings],
  )
  const researched = CATALOG.filter((item) => item.destinationId === destinationId)
  const medians = researched.filter((item) => item.kind === "mediana")
  const concrete = researched.filter((item) => item.kind !== "mediana" && item.kind !== "nota" && !item.warning)
  const flagged = researched.filter((item) => item.kind !== "nota" && item.warning)
  const notes = researched.filter((item) => item.kind === "nota")
  const links = SEARCH_LINKS[destinationId] ?? []
  const hints = NEIGHBORHOODS.filter((item) => item.destinationId === destinationId)
  const currency = countryOfDestination(destinationId) === "CL" ? "CLP" : "COP"
  const fx = CATALOG.find((item) => item.id === "inv-c38")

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
    router.push(`/mapa?ciudad=${destinationId}`)
  }

  return (
    <div className="h-full overflow-y-auto px-4 py-6 sm:px-8">
      <div className="mx-auto grid max-w-6xl gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-5 lg:col-span-1">
        <header className="sticky top-0 z-10 -mx-4 border-b border-white/10 bg-[#070910]/90 px-4 py-3 backdrop-blur lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0">
          <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">Vivienda</p>
          <h1 className="mt-1 font-serif text-4xl">Dos lugares cerca</h1>
          <p className="mt-3 text-sm text-muted-foreground">{HOUSING_NOTE}</p>
          {currency === "COP" && fx ? <p className="mt-2 text-xs text-muted-foreground">{fx.note}</p> : null}
          <div className="mt-3"><CityChips /></div>
        </header>
        <section className="glass rounded-3xl p-4">
          <h2 className="font-serif text-2xl">Búsquedas en vivo</h2>
          <p className="mt-1 text-sm text-muted-foreground">Enlaces a los buscadores. El aviso concreto está más abajo, con su fecha.</p>
          <ul className="mt-3 space-y-2">
            {links.map((link) => (
              <li key={link.url}>
                <a className="text-sm underline underline-offset-4" href={link.url} target="_blank" rel="noreferrer">{link.label}</a>
                <span className="ml-2 text-xs text-muted-foreground">revisado {link.checked}</span>
              </li>
            ))}
          </ul>
        </section>
        <HomeList title="Medianas de barrio" empty="No hay medianas cargadas para esta ciudad." items={medians} />
        <HomeList title="Avisos y residencias" empty="No hay avisos con precio para esta ciudad." items={concrete} />
        <HomeList title="Con advertencia, fuera del orden" empty="" items={flagged} />
        {notes.length > 0 ? (
          <section>
            <h2 className="font-serif text-2xl">Notas que no son un arriendo</h2>
            <ul className="mt-3 space-y-2">
              {notes.map((item) => (
                <li key={item.id} className="rounded-2xl border border-white/10 px-3 py-2 text-sm">
                  <strong>{item.title}</strong>
                  <span className="mt-1 block text-xs text-muted-foreground">{item.note}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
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
        </div>
        <aside className="flex flex-col gap-5 lg:sticky lg:top-0 lg:max-h-full lg:overflow-y-auto">
        {destinationId !== "todas" ? <ListingForm destinationId={destinationId} currency={currency} onAdd={addListing} /> : <p className="text-sm text-muted-foreground">Elige una ciudad para agregar un aviso en esa moneda.</p>}
        <section>
          <h2 className="font-serif text-2xl">Pareja de alojamientos</h2>
          <p className="mt-1 text-sm text-muted-foreground">Junta lo investigado con lo que agregues. Una ficha marcada para ambos perfiles puede ocupar cualquiera de los dos lados, nunca los dos a la vez.</p>
          {pairs.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">En esta ciudad no hay dos alojamientos con coordenadas, uno por perfil.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {pairs.map((pair) => (
                <li key={`${pair.a.id}-${pair.b.id}`} className="glass rounded-3xl p-4 text-sm">
                  <p>{pair.a.title} y {pair.b.title}</p>
                  <p className="mt-1 text-muted-foreground">
                    {formatKm(pair.betweenKm)} entre los dos
                    {pair.aToWorkKm != null ? ` · A a ${formatKm(pair.aToWorkKm)} de la referencia` : ""}
                    {pair.bToWorkKm != null ? ` · B a ${formatKm(pair.bToWorkKm)}` : ""}
                    {pair.costLocal != null && pair.currency ? ` · ${formatMoney(pair.costLocal, pair.currency)} al mes, sumados` : " · falta el precio de alguno"}
                    {pair.a.priceUsd != null && pair.b.priceUsd != null ? ` · ${formatUsd(pair.a.priceUsd + pair.b.priceUsd)}` : ""}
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
                <span>{item.title} · {item.personId === "joshua" ? "Perfil A" : "Perfil B"}{item.priceCop != null ? ` · ${formatMoney(item.priceCop, item.currency ?? currency)}` : ""}</span>
                <button type="button" className="min-h-10 text-muted-foreground underline" onClick={() => removeListing(item.id)}>Quitar</button>
              </li>
            ))}
          </ul>
        ) : null}
        </aside>
      </div>
    </div>
  )
}

function HomeList({ title, empty, items }: { title: string; empty: string; items: CatalogHome[] }) {
  if (items.length === 0) return empty ? <p className="text-sm text-muted-foreground">{empty}</p> : null
  return (
    <section>
      <h2 className="sticky top-0 z-10 bg-[#070910]/90 py-1 font-serif text-2xl backdrop-blur">{title}</h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item.id} className="rounded-2xl border border-white/10 px-3 py-2 text-sm">
            <p className="font-medium">{item.title}</p>
            <p className="mt-1 text-muted-foreground">
              {item.neighborhood ? `${item.neighborhood} · ` : ""}
              {priceText(item)}
              {item.furnished ? ` · ${item.furnished}` : ""}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Consultado {item.checked}
              {item.approximate ? " · coordenadas aproximadas" : ""}
              {item.warning ? ` · ${item.warning}` : ""}
            </p>
            {item.url ? <a className="mt-1 inline-flex min-h-10 items-center underline underline-offset-4" href={item.url} target="_blank" rel="noreferrer">Fuente</a> : null}
          </li>
        ))}
      </ul>
    </section>
  )
}

function priceText(item: CatalogHome): string {
  if (item.priceLocal == null && item.priceMin == null) return "sin precio en la fuente"
  const main = item.priceLocal != null ? formatMoney(item.priceLocal, item.currency) : formatMoney(item.priceMin!, item.currency)
  const label = item.kind === "mediana" ? `mediana ${main}` : main
  const range = item.priceMin != null && item.priceMax != null && item.priceMin !== item.priceMax
    ? ` (${formatMoney(item.priceMin, item.currency)}–${formatMoney(item.priceMax, item.currency)})`
    : ""
  const usd = item.priceUsd != null ? ` · ${formatUsd(item.priceUsd)}` : ""
  return `${label}${range}${usd}`
}

function ListingForm({ destinationId, currency, onAdd }: { destinationId: string; currency: "COP" | "CLP"; onAdd: (listing: import("@/lib/types").UserListing) => void }) {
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
          currency,
          priceUsd: null,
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
      <input aria-label={`Precio mensual en ${currency}`} value={price} onChange={(event) => setPrice(event.target.value)} placeholder={`Precio mensual ${currency}`} className="h-10 rounded-xl border border-white/10 bg-transparent px-3 text-sm" />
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
