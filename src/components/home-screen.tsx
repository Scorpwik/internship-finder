"use client"

import Link from "next/link"
import { DestinationSelect } from "@/components/destination-select"
import { DESTINATIONS, destinationById } from "@/lib/destinations"
import { paperProgress, PAPERS } from "@/lib/papers"
import { useWorkspace } from "@/lib/workspace"

export function HomeScreen() {
  const { workspace } = useWorkspace()
  const plan = workspace.plan
  const checks = plan?.checks ?? {}
  const destination = destinationById(plan?.destinationId ?? "")
  const nextFor = (audience: "perfil-a" | "perfil-b") =>
    PAPERS.filter((route) => route.audience === audience)
      .flatMap((route) => route.steps)
      .filter((step) => !checks[step.id])
      .slice(0, 3)

  return (
    <div className="h-full overflow-y-auto px-4 py-6 sm:px-8">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <header>
          <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">Dos perfiles, un destino</p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl">Qué sigue</h1>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">
            El mapa cruza los requisitos de los dos perfiles con empresas e instituciones y mide la distancia.
            Colombia y Chile están en el mismo tablero. Los nombres se editan en Oportunidades, vista Perfiles.
          </p>
          <div className="mt-4">
            <DestinationSelect />
          </div>
          {destination ? (
            <p className="mt-2 text-sm">Mirando <strong>{destination.city}</strong>, {destination.countryName}.</p>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">Sin filtro de ciudad: se ven Medellín, Bogotá y, cuando haya datos, Santiago.</p>
          )}
        </header>
        <div className="grid gap-4 sm:grid-cols-2">
          {workspace.people.map((person, index) => {
            const audience = index === 0 ? "perfil-a" : "perfil-b"
            const progress = paperProgress(checks, audience)
            const steps = nextFor(audience)
            return (
              <section key={person.id} className="glass rounded-3xl p-4">
                <p className="text-xs tracking-wide uppercase" style={{ color: person.color }}>
                  {index === 0 ? "Perfil A · desarrollo" : "Perfil B · veterinaria"}
                </p>
                <h2 className="mt-1 font-serif text-2xl">Próximos pasos</h2>
                <p className="mt-1 text-xs text-muted-foreground">{progress.done} de {progress.total} casillas de papeles</p>
                {steps.length === 0 ? (
                  <p className="mt-3 text-sm">No quedan casillas abiertas en este perfil.</p>
                ) : (
                  <ol className="mt-3 space-y-2 text-sm">
                    {steps.map((step, stepIndex) => (
                      <li key={step.id}>{stepIndex + 1}. {step.title}</li>
                    ))}
                  </ol>
                )}
                <Link href="/papeles" className="mt-4 inline-flex min-h-10 items-center text-sm underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9fdfff]">
                  Abrir trámites
                </Link>
              </section>
            )
          })}
        </div>
        <section className="grid gap-3 sm:grid-cols-3">
          {[
            { href: "/mapa", title: "Mapa", text: "Globo, mapa y líneas entre dos puntos." },
            { href: "/oportunidades", title: "Oportunidades", text: "Lugares, pares y perfiles en una sola lista." },
            { href: "/vivienda", title: "Vivienda", text: "Precios citados y parejas de alojamiento por ciudad." },
          ].map((card) => (
            <Link key={card.href} href={card.href} className="glass rounded-3xl p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9fdfff]">
              <h2 className="font-serif text-2xl">{card.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{card.text}</p>
            </Link>
          ))}
        </section>
        <section className="text-sm text-muted-foreground">
          <p>Ciudades del tablero: {DESTINATIONS.map((item) => `${item.city} (${item.countryName})`).join(", ")}.</p>
          <p className="mt-2">Chile incluye Santiago, Valparaíso y Viña del Mar, Concepción, Valdivia y otras ciudades con filas. Los precios de vivienda son los de la fuente, con la fecha de consulta.</p>
        </section>
      </div>
    </div>
  )
}
