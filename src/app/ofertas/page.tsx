import { Suspense } from "react"
import { OffersScreen } from "@/components/offers-screen"

export const instant = false

export default function Page() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">Cargando ofertas…</p>}>
      <OffersScreen />
    </Suspense>
  )
}
