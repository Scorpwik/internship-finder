import { isWorkspace, normalizeWorkspace, seedWorkspace } from "./seed"
import type { Workspace } from "./types"

const LOCAL_KEY = "planeta.workspace.v1"

export type StorageMode = "local" | "supabase"

export interface WorkspaceStore {
  mode: StorageMode
  load(): Promise<Workspace>
  save(workspace: Workspace): Promise<void>
  subscribe(onChange: (workspace: Workspace) => void): () => void
}

export async function createStore(): Promise<WorkspaceStore> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (url && key) {
    try {
      const { createClient } = await import("@supabase/supabase-js")
      const client = createClient(url, key, { auth: { persistSession: false } })
      return new SupabaseStore(client as unknown as SupabaseLike)
    } catch {
      return new LocalStore()
    }
  }
  return new LocalStore()
}

export function readLocalWorkspace(): Workspace {
  if (typeof window === "undefined") return seedWorkspace()
  const raw = window.localStorage.getItem(LOCAL_KEY)
  if (!raw) return seedWorkspace()
  try {
    const parsed: unknown = JSON.parse(raw)
    return isWorkspace(parsed) ? normalizeWorkspace(parsed) : seedWorkspace()
  } catch {
    return seedWorkspace()
  }
}

class LocalStore implements WorkspaceStore {
  mode: StorageMode = "local"

  async load(): Promise<Workspace> {
    if (typeof window === "undefined") return seedWorkspace()
    const raw = window.localStorage.getItem(LOCAL_KEY)
    if (!raw) {
      const seed = seedWorkspace()
      window.localStorage.setItem(LOCAL_KEY, JSON.stringify(seed))
      return seed
    }
    try {
      const parsed: unknown = JSON.parse(raw)
      if (!isWorkspace(parsed)) return seedWorkspace()
      return normalizeWorkspace(parsed)
    } catch {
      return seedWorkspace()
    }
  }

  async save(workspace: Workspace): Promise<void> {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(workspace))
  }

  subscribe(onChange: (workspace: Workspace) => void): () => void {
    const listener = (event: StorageEvent) => {
      if (event.key !== LOCAL_KEY || !event.newValue) return
      try {
        const parsed: unknown = JSON.parse(event.newValue)
        if (isWorkspace(parsed)) onChange(normalizeWorkspace(parsed))
      } catch {
        /* ignore broken tab payloads */
      }
    }
    window.addEventListener("storage", listener)
    return () => window.removeEventListener("storage", listener)
  }
}

type SupabaseLike = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (column: string, value: string) => {
        maybeSingle: () => Promise<{ data: { data?: unknown; updated_at?: string } | null; error: { message: string } | null }>
      }
    }
    upsert: (row: { id: string; data: Workspace; updated_at: string }) => Promise<{ error: { message: string } | null }>
  }
  channel: (name: string) => {
    on: (
      event: "postgres_changes",
      filter: { event: "*"; schema: "public"; table: "workspace" },
      callback: (payload: { new: { data?: unknown } }) => void,
    ) => { subscribe: () => void }
  }
  removeChannel: (channel: unknown) => void
}

class SupabaseStore implements WorkspaceStore {
  mode: StorageMode = "supabase"

  constructor(private readonly client: SupabaseLike) {}

  async load(): Promise<Workspace> {
    const local = await new LocalStore().load()
    const { data, error } = await this.client.from("workspace").select("data, updated_at").eq("id", "main").maybeSingle()
    if (error) throw new Error(error.message)
    if (!data?.data || !isWorkspace(data.data)) {
      await this.save(local)
      return local
    }
    const remote = normalizeWorkspace(data.data)
    if (Date.parse(local.updatedAt) > Date.parse(remote.updatedAt)) {
      await this.save(local)
      return local
    }
    return remote
  }

  async save(workspace: Workspace): Promise<void> {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(workspace))
    const { error } = await this.client.from("workspace").upsert({
      id: "main",
      data: workspace,
      updated_at: workspace.updatedAt,
    })
    if (error) throw new Error(error.message)
  }

  subscribe(onChange: (workspace: Workspace) => void): () => void {
    const channel = this.client.channel("planeta-workspace")
    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: "workspace" },
      (payload) => {
        const next = payload.new?.data
        if (isWorkspace(next)) onChange(normalizeWorkspace(next))
      },
    ).subscribe()
    return () => {
      this.client.removeChannel(channel)
    }
  }
}
