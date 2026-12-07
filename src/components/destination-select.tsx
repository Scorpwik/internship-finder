"use client"

import { DESTINATIONS } from "@/lib/destinations"
import { useWorkspace } from "@/lib/workspace"

export function DestinationSelect({ className = "" }: { className?: string }) {
  const { workspace, setDestination } = useWorkspace()
  const value = workspace.plan?.destinationId ?? "todas"
  return (
    <label className={`flex items-center gap-2 text-sm ${className}`}>
      <span className="text-muted-foreground">Destino</span>
      <select
        value={value}
        onChange={(event) => setDestination(event.target.value)}
        className="h-10 rounded-full border border-white/15 bg-transparent px-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9fdfff]"
        aria-label="Destino"
      >
        <option value="todas">Todas las ciudades</option>
        {DESTINATIONS.map((item) => (
          <option key={item.id} value={item.id}>
            {item.city} · {item.countryName}
          </option>
        ))}
      </select>
    </label>
  )
}
