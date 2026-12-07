"use client"

import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls } from "ai"
import { useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ANCHORS } from "@/lib/housing"
import { collectPoints, findPoint } from "@/lib/points"
import { estimateLabel } from "@/lib/travel-client"
import { useWorkspace } from "@/lib/workspace"

export function AssistantPanel() {
  const { workspace, addComparison } = useWorkspace()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState("")
  const points = useMemo(
    () => collectPoints(workspace.places, workspace.plan?.listings ?? []),
    [workspace.places, workspace.plan?.listings],
  )
  const pointsRef = useRef(points)
  pointsRef.current = points
  const transport = useMemo(() => new DefaultChatTransport({
    api: "/api/chat",
    body: () => ({
      context: {
        places: workspace.places.map((place) => ({
          id: place.id,
          name: place.name,
          city: place.city,
          category: place.category,
          lat: place.lat,
          lng: place.lng,
          personId: place.personId,
        })),
        listings: workspace.plan?.listings ?? [],
        anchors: ANCHORS,
      },
    }),
  }), [workspace.places, workspace.plan?.listings])

  const { messages, sendMessage, status, error, addToolOutput } = useChat({
    transport,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
    async onToolCall({ toolCall }) {
      if (toolCall.dynamic) return
      if (toolCall.toolName !== "trazar") return
      const input = toolCall.input as { fromId?: string; toId?: string }
      const from = findPoint(pointsRef.current, input.fromId ?? "")
      const to = findPoint(pointsRef.current, input.toId ?? "")
      if (!from || !to) {
        addToolOutput({ tool: "trazar", toolCallId: toolCall.toolCallId, output: { ok: false, aviso: "No encontré esos dos puntos en el tablero." } })
        return
      }
      const travel = await estimateLabel(from, to)
      addComparison({
        id: `${from.id}-${to.id}`,
        fromId: from.id,
        toId: to.id,
        fromName: from.name,
        toName: to.name,
        km: travel.km,
        drivingMinutes: travel.driving?.minutes ?? null,
        createdAt: new Date().toISOString(),
      })
      router.push("/planeta")
      addToolOutput({
        tool: "trazar",
        toolCallId: toolCall.toolCallId,
        output: {
          ok: true,
          de: from.name,
          a: to.name,
          km: Math.round(travel.km * 10) / 10,
          minutosAuto: travel.driving?.minutes ?? null,
          nota: travel.note,
        },
      })
    },
  })
  const busy = status === "submitted" || status === "streaming"

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed right-3 bottom-16 z-40 min-h-11 rounded-full bg-[#102033] px-4 text-sm shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9fdfff] lg:bottom-4"
      >
        Preguntar
      </button>
      {open ? (
        <section className="glass fixed inset-x-3 bottom-16 z-40 flex max-h-[70dvh] flex-col rounded-3xl p-3 lg:inset-x-auto lg:right-3 lg:bottom-16 lg:w-[380px]" aria-label="Asistente">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-2xl">Asistente</h2>
            <button type="button" className="min-h-10 px-2 text-sm" onClick={() => setOpen(false)}>Cerrar</button>
          </header>
          <p className="text-xs text-muted-foreground">Pregunta por ofertas, lugares, papeles o vivienda. Si no está en la app, lo dice.</p>
          <div className="mt-2 min-h-0 flex-1 space-y-2 overflow-y-auto">
            {messages.length === 0 ? <p className="text-sm text-muted-foreground">Por ejemplo: «¿qué falta del PASEM?» o «traza la línea entre dos lugares».</p> : null}
            {messages.map((message) => (
              <div key={message.id} className="text-sm">
                <p className="text-xs text-muted-foreground">{message.role === "user" ? "Tú" : "Planeta"}</p>
                {message.parts.map((part, index) => {
                  if (part.type === "text") return <p key={index} className="whitespace-pre-wrap">{part.text}</p>
                  if (part.type === "tool-trazar") return <p key={index} className="text-xs text-muted-foreground">Línea pedida al planeta.</p>
                  return null
                })}
              </div>
            ))}
            {error ? <p className="text-sm text-destructive">{error.message || "El asistente no respondió. Si estás en local, falta AI_GATEWAY_API_KEY."}</p> : null}
          </div>
          <form
            className="mt-2 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              const next = text.trim()
              if (!next || busy) return
              void sendMessage({ text: next })
              setText("")
            }}
          >
            <input value={text} onChange={(event) => setText(event.target.value)} aria-label="Pregunta" className="h-11 min-w-0 flex-1 rounded-full border border-white/15 bg-transparent px-3 text-sm" placeholder="Escribe una pregunta" />
            <button type="submit" disabled={busy} className="h-11 rounded-full bg-white/10 px-4 text-sm disabled:opacity-50">Enviar</button>
          </form>
        </section>
      ) : null}
    </>
  )
}
