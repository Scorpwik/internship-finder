"use client"

import { Suspense, useEffect } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { DESTINATIONS } from "@/lib/destinations"
import { useWorkspace } from "@/lib/workspace"

export function useCityParam() {
  const params = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const { workspace, setDestination } = useWorkspace()
  const fromUrl = params.get("ciudad")
  const known = fromUrl === "todas" || DESTINATIONS.some((item) => item.id === fromUrl)
  const ciudad = known && fromUrl ? fromUrl : (workspace.plan?.destinationId ?? "todas")

  useEffect(() => {
    if (!known || !fromUrl || fromUrl === workspace.plan?.destinationId) return
    setDestination(fromUrl)
  }, [fromUrl, known, setDestination, workspace.plan?.destinationId])

  function setCiudad(id: string) {
    const next = new URLSearchParams(params.toString())
    if (!id || id === "todas") next.delete("ciudad")
    else next.set("ciudad", id)
    setDestination(id || "todas")
    const query = next.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  return { ciudad, setCiudad, params }
}

export function CityFilter({ className = "" }: { className?: string }) {
  return (
    <Suspense fallback={<div className={`h-10 ${className}`} />}>
      <CityFilterInner className={className} />
    </Suspense>
  )
}

function CityFilterInner({ className }: { className: string }) {
  const { ciudad, setCiudad } = useCityParam()
  const chips = [{ id: "todas", label: "Todas" }, ...DESTINATIONS.map((item) => ({ id: item.id, label: item.city }))]
  return (
    <div className={`flex gap-1.5 overflow-x-auto pb-1 ${className}`} role="group" aria-label="Ciudad">
      {chips.map((chip) => {
        const on = ciudad === chip.id || (chip.id === "todas" && ciudad === "todas")
        return (
          <button
            key={chip.id}
            type="button"
            aria-pressed={on}
            onClick={() => setCiudad(chip.id)}
            className={`min-h-10 shrink-0 rounded-full border px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9fdfff] ${on ? "border-[#9fdfff] bg-white/10" : "border-white/15 text-muted-foreground"}`}
          >
            {chip.label}
          </button>
        )
      })}
    </div>
  )
}

export function DestinationSelect({ className = "" }: { className?: string }) {
  return <CityFilter className={className} />
}

export const CityChips = CityFilter
