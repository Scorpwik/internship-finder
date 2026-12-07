import { Suspense } from "react"
import { HousingScreen } from "@/components/housing-screen"

export const instant = false

export default function Page() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">Cargando vivienda…</p>}>
      <HousingScreen />
    </Suspense>
  )
}
