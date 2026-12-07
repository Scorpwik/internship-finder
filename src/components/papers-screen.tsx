"use client"

import { GLOSSARY, PAPERS, paperProgress } from "@/lib/papers"
import { useWorkspace } from "@/lib/workspace"

const GROUPS: { title: string; ids: string[] }[] = [
  { title: "PASEM", ids: ["reglas", "internacional", "nacional", "remoto", "programas", "dentro"] },
  { title: "Migración Colombia", ids: ["viaje-co", "general"] },
  { title: "Migración Chile", ids: ["chile"] },
  { title: "Práctica veterinaria", ids: ["ces", "unal"] },
]

export function PapersScreen() {
  const { workspace, toggleCheck, setNote, updatePlan } = useWorkspace()
  const plan = workspace.plan
  const checks = plan?.checks ?? {}
  const progress = paperProgress(checks)

  return (
    <div className="h-full overflow-y-auto px-4 py-6 sm:px-8">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <header className="lg:col-span-2">
          <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">Trámites y papeles</p>
          <h1 className="mt-2 font-serif text-4xl">Paso a paso</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {progress.done} de {progress.total} casillas. El avance se guarda en este navegador y, si hay Supabase, en el tablero compartido.
          </p>
          <p className="mt-3 rounded-2xl border border-amber-200/30 bg-amber-200/10 px-3 py-2 text-sm">
            Esto es información para orientarse, no asesoría legal ni migratoria. Cada ficha dice si la frase se leyó en una fuente pública y en qué fecha.
          </p>
        </header>
        <nav className="hidden lg:block" aria-label="Temas">
          <ul className="sticky top-4 space-y-2 text-sm">
            {GROUPS.map((group) => (
              <li key={group.title}><a className="underline-offset-4 hover:underline" href={`#${group.ids[0]}`}>{group.title}</a></li>
            ))}
            <li><a className="underline-offset-4 hover:underline" href="#glosario">Glosario</a></li>
          </ul>
        </nav>
        <div className="flex flex-col gap-4">
        {GROUPS.map((group) => {
          const routes = PAPERS.filter((route) => group.ids.includes(route.id))
          return (
            <section key={group.title} id={group.ids[0]} className="scroll-mt-4">
              <h2 className="sticky top-0 z-10 bg-[#070910]/95 py-2 font-serif text-3xl">{group.title}</h2>
              {routes.map((route) => (
                <details key={route.id} className="mt-3 rounded-3xl border border-white/10 p-4" open={route.highlight || group.title === "PASEM" && route.id === "internacional"}>
                  <summary className="cursor-pointer font-serif text-2xl">{route.title}</summary>
                  <p className="mt-2 text-sm text-muted-foreground">{route.summary}</p>
              <ol className="mt-4 space-y-4">
                {route.steps.map((step, index) => (
                  <li key={step.id} className="rounded-2xl border border-white/10 p-3">
                    <label className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        className="mt-1 size-4 accent-[#9fdfff]"
                        checked={Boolean(checks[step.id])}
                        onChange={() => toggleCheck(step.id)}
                      />
                      <span>
                        <span className="text-sm font-medium">{index + 1}. {step.title}</span>
                        <span className="mt-1 block text-sm text-muted-foreground">{step.detail}</span>
                      </span>
                    </label>
                    <ul className="mt-3 space-y-2 pl-7">
                      {step.claims.map((claim) => (
                        <li key={claim.text} className="text-xs leading-relaxed">
                          <span className={claim.badge === "oficial" ? "text-[#9fdfff]" : "text-amber-100"}>
                            {claim.badge === "oficial" ? "[OFICIAL]" : "[NO CONFIRMADO]"}
                          </span>{" "}
                          {claim.text}{" "}
                          {claim.sourceUrl ? (
                            <a className="underline underline-offset-2" href={claim.sourceUrl} target="_blank" rel="noreferrer">{claim.sourceLabel}</a>
                          ) : (
                            <span>{claim.sourceLabel}</span>
                          )}
                          <span className="text-muted-foreground"> · verificado: {claim.verified}</span>
                        </li>
                      ))}
                    </ul>
                    <label className="mt-3 block pl-7 text-xs text-muted-foreground">
                      Nota tuya
                      <input
                        value={plan?.notes[step.id] ?? ""}
                        onChange={(event) => setNote(step.id, event.target.value)}
                        className="mt-1 h-10 w-full rounded-xl border border-white/10 bg-transparent px-3 text-sm text-foreground"
                      />
                    </label>
                  </li>
                ))}
              </ol>
                </details>
              ))}
            </section>
          )
        })}
        <details id="glosario" className="rounded-3xl border border-white/10 p-4">
          <summary className="cursor-pointer font-serif text-2xl">Glosario</summary>
          <dl className="mt-3 space-y-3">
            {GLOSSARY.map((item) => (
              <div key={item.term}>
                <dt className="font-medium">{item.term}</dt>
                <dd className="text-sm text-muted-foreground">{item.plain}</dd>
              </div>
            ))}
          </dl>
        </details>
        <section className="glass rounded-3xl p-4">
          <h2 className="font-serif text-2xl">Calendario</h2>
          <p className="mt-1 text-sm text-muted-foreground">Las fechas las escribes tú. Ninguna viene puesta como plazo oficial.</p>
          <ul className="mt-3 space-y-3">
            {(plan?.timeline ?? []).map((item) => (
              <li key={item.id} className="grid gap-2 sm:grid-cols-[1fr_11rem]">
                <input
                  aria-label={`Título de ${item.title}`}
                  value={item.title}
                  onChange={(event) => updatePlan({
                    timeline: (plan?.timeline ?? []).map((row) => row.id === item.id ? { ...row, title: event.target.value } : row),
                  })}
                  className="h-10 rounded-xl border border-white/10 bg-transparent px-3 text-sm"
                />
                <input
                  type="date"
                  aria-label={`Fecha de ${item.title}`}
                  value={item.date}
                  onChange={(event) => updatePlan({
                    timeline: (plan?.timeline ?? []).map((row) => row.id === item.id ? { ...row, date: event.target.value } : row),
                  })}
                  className="h-10 rounded-xl border border-white/10 bg-transparent px-3 text-sm"
                />
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="mt-3 min-h-10 text-sm underline underline-offset-4"
            onClick={() => updatePlan({
              timeline: [...(plan?.timeline ?? []), { id: `fecha-${Date.now()}`, title: "Nuevo plazo", date: "", scope: "ambos" }],
            })}
          >
            Agregar una fecha
          </button>
        </section>
        <section className="glass rounded-3xl p-4">
          <h2 className="font-serif text-2xl">Dinero</h2>
          <p className="mt-1 text-sm text-muted-foreground">Campos vacíos. El monto lo pones tú; la app no trae tarifas.</p>
          <ul className="mt-3 space-y-3">
            {(plan?.costs ?? []).map((cost) => (
              <li key={cost.id} className="grid grid-cols-[1fr_8rem_5rem] gap-2">
                <span className="self-center text-sm">{cost.label}</span>
                <input
                  inputMode="decimal"
                  aria-label={`Monto de ${cost.label}`}
                  value={cost.amount}
                  placeholder="Monto"
                  onChange={(event) => updatePlan({
                    costs: (plan?.costs ?? []).map((row) => row.id === cost.id ? { ...row, amount: event.target.value } : row),
                  })}
                  className="h-10 rounded-xl border border-white/10 bg-transparent px-3 text-sm"
                />
                <input
                  aria-label={`Moneda de ${cost.label}`}
                  value={cost.currency}
                  onChange={(event) => updatePlan({
                    costs: (plan?.costs ?? []).map((row) => row.id === cost.id ? { ...row, currency: event.target.value } : row),
                  })}
                  className="h-10 rounded-xl border border-white/10 bg-transparent px-3 text-sm"
                />
              </li>
            ))}
          </ul>
        </section>
        </div>
      </div>
    </div>
  )
}
