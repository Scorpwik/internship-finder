"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import { Toaster } from "@/components/ui/sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AssistantPanel } from "@/components/assistant-panel"
import { Onboarding } from "@/components/onboarding"
import { useWorkspace } from "@/lib/workspace"

const LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/planeta", label: "Planeta" },
  { href: "/ofertas", label: "Ofertas" },
  { href: "/pares", label: "Pares" },
  { href: "/papeles", label: "Papeles" },
  { href: "/vivienda", label: "Vivienda" },
  { href: "/lugares", label: "Lugares" },
  { href: "/perfiles", label: "Perfiles" },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const { unlocked, workspace, activePersonId, setActivePersonId } = useWorkspace()
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return
    void navigator.serviceWorker.register("/sw.js").catch(() => undefined)
  }, [])

  if (!unlocked) return <Gate />

  return (
    <div className="stars flex h-dvh flex-col">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-3">
        Saltar al contenido
      </a>
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-white/10 px-3">
        <Link href="/" className="font-serif text-2xl tracking-tight">Planeta</Link>
        <p className="hidden text-xs text-muted-foreground sm:block">Pasantías cerca · verano 2027</p>
        <nav className="ml-auto hidden max-w-[62%] items-center gap-1 overflow-x-auto lg:flex" aria-label="Secciones">
          {LINKS.map((link) => (
            <NavLink key={link.href} href={link.href} label={link.label} />
          ))}
        </nav>
        <div className="ml-auto flex gap-1 lg:ml-2" role="group" aria-label="Quién usa el teléfono">
          {workspace.people.map((person) => (
            <button
              key={person.id}
              type="button"
              onClick={() => setActivePersonId(person.id)}
              aria-pressed={activePersonId === person.id}
              className="min-h-10 rounded-full border px-3 text-sm"
              style={{
                borderColor: person.color,
                color: person.color,
                background: activePersonId === person.id ? "rgb(255 255 255 / 8%)" : "transparent",
              }}
            >
              {person.name}
            </button>
          ))}
        </div>
      </header>
      <main id="contenido" className="min-h-0 flex-1 overflow-hidden">
        {children}
      </main>
      <nav className="flex shrink-0 gap-1 overflow-x-auto border-t border-white/10 px-1 pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Secciones">
        {LINKS.map((link) => (
          <NavLink key={link.href} href={link.href} label={link.label} mobile />
        ))}
      </nav>
      <Onboarding />
      <AssistantPanel />
      <Toaster />
    </div>
  )
}

function NavLink({ href, label, mobile = false }: { href: string; label: string; mobile?: boolean }) {
  const pathname = usePathname()
  const active = href === "/" ? pathname === "/" : pathname.startsWith(href)
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={
        mobile
          ? `flex min-h-12 shrink-0 items-center justify-center px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#9fdfff] ${active ? "text-foreground" : "text-muted-foreground"}`
          : `rounded-full px-3 py-1.5 text-sm ${active ? "bg-white/10 text-foreground" : "text-muted-foreground"}`
      }
    >
      {label}
    </Link>
  )
}

function Gate() {
  const { unlock } = useWorkspace()
  const [value, setValue] = useState("")
  const [wrong, setWrong] = useState(false)
  return (
    <div className="stars grid min-h-dvh place-items-center px-6">
      <div className="glass w-full max-w-md rounded-[2rem] px-6 py-8 text-center">
        <div className="mx-auto mb-6 h-24 w-24" aria-hidden>
          <div className="relative h-full w-full">
            <span className="absolute top-1/2 left-1/2 size-3 -translate-x-10 -translate-y-1/2 rounded-full bg-joshua shadow-[0_0_18px_#5ce1ff]" />
            <span className="absolute top-1/2 left-1/2 size-3 -translate-y-1/2 translate-x-7 rounded-full bg-tifa shadow-[0_0_18px_#ff9a6e]" />
            <span className="absolute inset-3 rounded-full border border-white/15" />
          </div>
        </div>
        <p className="text-xs tracking-[0.22em] text-muted-foreground uppercase">Verano 2027</p>
        <h1 className="mt-2 font-serif text-5xl">Planeta</h1>
        <p className="mt-3 text-sm text-muted-foreground">Dos perfiles, buscando prácticas que queden cerca.</p>
        <form
          className="mt-6 space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            void unlock(value).then((ok) => setWrong(!ok))
          }}
        >
          <Input value={value} onChange={(event) => setValue(event.target.value)} type="password" placeholder="Clave compartida" aria-label="Clave compartida" />
          {wrong ? <p className="text-sm text-destructive">Esa clave no abre el tablero.</p> : null}
          <Button type="submit" className="h-11 w-full">Entrar</Button>
        </form>
      </div>
    </div>
  )
}
