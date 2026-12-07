"use client"

import { useEffect, useState } from "react"

const STEPS = [
  { title: "Inicio", text: "Aquí ves el siguiente paso de cada perfil. Las ciudades se eligen con las pastillas y quedan en la dirección de la página." },
  { title: "Mapa", text: "El globo muestra los lugares. Puedes unir dos puntos y ver la distancia y el tiempo en auto." },
  { title: "Oportunidades", text: "Lugares, pares y perfiles viven en la misma página. Filtra por perfil, país, ciudad, tipo y distancia." },
  { title: "Papeles", text: "Los temas están plegados: PASEM, migración y práctica veterinaria. [OFICIAL] se leyó en una fuente. [NO CONFIRMADO] es un hueco." },
  { title: "Vivienda", text: "Hay medianas y avisos con precio y fecha. Elige la ciudad para ordenar parejas. Un aviso marcado no entra en el orden." },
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
