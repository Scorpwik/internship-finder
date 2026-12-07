import { Suspense } from "react"
import { PlanetScreen } from "@/components/planet-screen"

export const instant = false

export default function Page() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">Cargando el mapa…</p>}>
      <PlanetScreen />
    </Suspense>
  )
}
