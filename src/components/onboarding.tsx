"use client"

import { useEffect, useState } from "react"

const STEPS = [
  { title: "Inicio", text: "Aquí ves el siguiente paso de cada perfil. El menú Destino cambia entre Medellín, Bogotá y Santiago." },
  { title: "Planeta", text: "El globo muestra los lugares. Puedes unir dos puntos y ver la distancia y el tiempo en auto." },
  { title: "Ofertas", text: "Los avisos salen de tableros públicos. «Nuevo» es lo que no habías visto. Si una fuente falla, el resto sigue." },
  { title: "Papeles", text: "Cada casilla se guarda. Lo marcado [OFICIAL] se leyó en una norma o una página. [NO CONFIRMADO] es un hueco, no un dato." },
  { title: "Vivienda", text: "No hay precios inventados. Agrega dos avisos, uno por perfil, y la app los ordena por cercanía." },
  { title: "Preguntar", text: "El botón Preguntar responde con lo que hay en la app. Si no lo sabe, lo dice." },
]

export function Onboarding() {
  const [step, setStep] = useState<number | null>(null)
  useEffect(() => {
    if (window.localStorage.getItem("planeta.tour.v1") === "visto") return
    const handle = window.setTimeout(() => setStep(0), 400)
    return () => window.clearTimeout(handle)
  }, [])
  if (step == null) return null
  const current = STEPS[step]
  if (!current) return null
  function close() {
    window.localStorage.setItem("planeta.tour.v1", "visto")
    setStep(null)
  }
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/50 p-4 sm:place-items-center" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div className="glass w-full max-w-md rounded-3xl p-5">
        <p className="text-xs text-muted-foreground">Paso {step + 1} de {STEPS.length}</p>
        <h2 id="tour-title" className="mt-1 font-serif text-3xl">{current.title}</h2>
        <p className="mt-2 text-sm">{current.text}</p>
        <div className="mt-4 flex gap-2">
          <button type="button" className="min-h-11 flex-1 rounded-full bg-white/15" onClick={() => step === STEPS.length - 1 ? close() : setStep(step + 1)}>
            {step === STEPS.length - 1 ? "Listo" : "Siguiente"}
          </button>
          <button type="button" className="min-h-11 rounded-full px-4 text-sm text-muted-foreground" onClick={close}>Saltar</button>
        </div>
      </div>
    </div>
  )
}
