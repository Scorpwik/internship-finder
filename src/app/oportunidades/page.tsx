import { Suspense } from "react"
import { OportunidadesScreen } from "@/components/oportunidades-screen"

export const instant = false

export default function Page() {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-muted-foreground">Cargando oportunidades…</p>}>
      <OportunidadesScreen />
    </Suspense>
  )
}
