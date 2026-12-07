import { loadOffers } from "@/lib/offers-server"

export async function GET() {
  try {
    return Response.json(await loadOffers(false))
  } catch (error) {
    const note = error instanceof Error ? error.message : "No se pudo armar el listado."
    return Response.json({ updatedAt: new Date().toISOString(), offers: [], sources: [{ id: "ofertas", label: "Ofertas", ok: false, count: 0, note }] }, { status: 200 })
  }
}
