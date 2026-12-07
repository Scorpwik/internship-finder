"use client"

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react"
import { digest } from "./passcode"
import { normalizeWorkspace, seedWorkspace } from "./seed"
import { createStore, readLocalWorkspace, type WorkspaceStore } from "./storage"
import type { Comparison, Person, PersonId, Place, PlanState, UserListing, Workspace } from "./types"

const ACTIVE_KEY = "planeta.activePerson"
const UNLOCK_KEY = "planeta.unlock"

interface WorkspaceApi {
  ready: boolean
  mode: "local" | "supabase"
  storageNote: string | null
  workspace: Workspace
  activePersonId: PersonId
  setActivePersonId: (id: PersonId) => void
  unlocked: boolean
  unlock: (plain: string) => Promise<boolean>
  setPasscode: (plain: string | null) => Promise<void>
  updatePerson: (id: PersonId, patch: Partial<Person>) => void
  upsertPlace: (place: Place) => void
  deletePlace: (id: string) => void
  importPlaces: (places: Place[]) => number
  replaceAll: (workspace: Workspace) => void
  resetSeed: () => void
  setDestination: (id: string) => void
  toggleCheck: (id: string) => void
  setNote: (id: string, note: string) => void
  updatePlan: (patch: Partial<PlanState>) => void
  addListing: (listing: UserListing) => void
  removeListing: (id: string) => void
  addComparison: (comparison: Comparison) => void
  removeComparison: (id: string) => void
}

const WorkspaceContext = createContext<WorkspaceApi | null>(null)

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [workspace, setWorkspace] = useState<Workspace>(() => seedWorkspace())
  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState<"local" | "supabase">("local")
  const [storageNote, setStorageNote] = useState<string | null>(null)
  const [activePersonId, setActivePersonId] = useState<PersonId>("joshua")
  const [unlocked, setUnlocked] = useState(true)
  const storeRef = useRef<WorkspaceStore | null>(null)
  const savedStamp = useRef(workspace.updatedAt)
  const unsubscribe = useRef<(() => void) | null>(null)

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const stored = window.localStorage.getItem(ACTIVE_KEY)
      if (stored === "joshua" || stored === "tifa") setActivePersonId(stored)
    }, 0)
    let cancel = false
    void (async () => {
      try {
        const store = await createStore()
        if (cancel) return
        storeRef.current = store
        const data = await store.load()
        if (cancel) return
        setMode(store.mode)
        savedStamp.current = data.updatedAt
        setWorkspace(data)
        setUnlocked(!data.passcodeHash || window.sessionStorage.getItem(UNLOCK_KEY) === data.passcodeHash)
        unsubscribe.current = store.subscribe((next) => {
          savedStamp.current = next.updatedAt
          setWorkspace(next)
        })
      } catch (error) {
        if (cancel) return
        const message = error instanceof Error ? error.message : "error desconocido"
        setStorageNote(`Supabase no respondió (${message}). Se usa este dispositivo.`)
        const data = readLocalWorkspace()
        savedStamp.current = data.updatedAt
        setWorkspace(data)
        setUnlocked(!data.passcodeHash || window.sessionStorage.getItem(UNLOCK_KEY) === data.passcodeHash)
      } finally {
        if (!cancel) setReady(true)
      }
    })()
    return () => {
      cancel = true
      window.clearTimeout(handle)
      unsubscribe.current?.()
    }
  }, [])

  useEffect(() => {
    if (!storeRef.current) return
    if (savedStamp.current === workspace.updatedAt) return
    const snapshot = workspace
    const handle = window.setTimeout(() => {
      savedStamp.current = snapshot.updatedAt
      void storeRef.current?.save(snapshot).catch((error: unknown) => {
        const message = error instanceof Error ? error.message : "No se pudo guardar."
        setStorageNote(message)
      })
    }, 450)
    return () => window.clearTimeout(handle)
  }, [workspace])

  const commit = (next: Workspace) => {
    setWorkspace({ ...next, updatedAt: new Date().toISOString() })
  }

  const api = useMemo<WorkspaceApi>(() => {
    return {
      ready,
      mode,
      storageNote,
      workspace,
      activePersonId,
      setActivePersonId: (id) => {
        setActivePersonId(id)
        window.localStorage.setItem(ACTIVE_KEY, id)
      },
      unlocked,
      unlock: async (plain) => {
        const hash = await digest(plain)
        if (hash !== workspace.passcodeHash) return false
        window.sessionStorage.setItem(UNLOCK_KEY, hash)
        setUnlocked(true)
        return true
      },
      setPasscode: async (plain) => {
        const passcodeHash = plain ? await digest(plain) : null
        if (passcodeHash) window.sessionStorage.setItem(UNLOCK_KEY, passcodeHash)
        else window.sessionStorage.removeItem(UNLOCK_KEY)
        setUnlocked(true)
        commit({ ...workspace, passcodeHash })
      },
      updatePerson: (id, patch) => {
        commit({
          ...workspace,
          people: workspace.people.map((person) =>
            person.id === id ? { ...person, ...patch, updatedAt: new Date().toISOString() } : person,
          ),
        })
      },
      upsertPlace: (place) => {
        const next = { ...place, updatedAt: new Date().toISOString() }
        const exists = workspace.places.some((item) => item.id === place.id)
        commit({
          ...workspace,
          places: exists
            ? workspace.places.map((item) => (item.id === place.id ? next : item))
            : [next, ...workspace.places],
        })
      },
      deletePlace: (id) => {
        commit({ ...workspace, places: workspace.places.filter((place) => place.id !== id) })
      },
      importPlaces: (places) => {
        const known = new Set(
          workspace.places.map((place) => `${place.personId}|${place.name}|${place.city}`.toLowerCase()),
        )
        const fresh = places.filter(
          (place) => !known.has(`${place.personId}|${place.name}|${place.city}`.toLowerCase()),
        )
        commit({ ...workspace, places: [...fresh, ...workspace.places] })
        return fresh.length
      },
      replaceAll: (next) => {
        const normalized = normalizeWorkspace(next)
        setUnlocked(!normalized.passcodeHash)
        commit(normalized)
      },
      resetSeed: () => {
        setUnlocked(true)
        const seed = seedWorkspace()
        commit({
          ...seed,
          passcodeHash: workspace.passcodeHash,
          plan: workspace.plan ?? seed.plan,
          updatedAt: new Date().toISOString(),
        })
      },
      setDestination: (id) => {
        commit({ ...workspace, plan: { ...(workspace.plan ?? seedWorkspace().plan!), destinationId: id } })
      },
      toggleCheck: (id) => {
        const plan = workspace.plan ?? seedWorkspace().plan!
        commit({ ...workspace, plan: { ...plan, checks: { ...plan.checks, [id]: !plan.checks[id] } } })
      },
      setNote: (id, note) => {
        const plan = workspace.plan ?? seedWorkspace().plan!
        commit({ ...workspace, plan: { ...plan, notes: { ...plan.notes, [id]: note } } })
      },
      updatePlan: (patch) => {
        const plan = workspace.plan ?? seedWorkspace().plan!
        commit({ ...workspace, plan: { ...plan, ...patch } })
      },
      addListing: (listing) => {
        const plan = workspace.plan ?? seedWorkspace().plan!
        commit({ ...workspace, plan: { ...plan, listings: [listing, ...plan.listings].slice(0, 40) } })
      },
      removeListing: (id) => {
        const plan = workspace.plan ?? seedWorkspace().plan!
        commit({ ...workspace, plan: { ...plan, listings: plan.listings.filter((item) => item.id !== id) } })
      },
      addComparison: (comparison) => {
        const plan = workspace.plan ?? seedWorkspace().plan!
        const rest = plan.comparisons.filter((item) => item.id !== comparison.id)
        commit({ ...workspace, plan: { ...plan, comparisons: [comparison, ...rest].slice(0, 12) } })
      },
      removeComparison: (id) => {
        const plan = workspace.plan ?? seedWorkspace().plan!
        commit({ ...workspace, plan: { ...plan, comparisons: plan.comparisons.filter((item) => item.id !== id) } })
      },
    }
  }, [activePersonId, mode, ready, storageNote, unlocked, workspace])

  return <WorkspaceContext.Provider value={api}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace(): WorkspaceApi {
  const value = useContext(WorkspaceContext)
  if (!value) throw new Error("useWorkspace tiene que vivir dentro de WorkspaceProvider")
  return value
}
