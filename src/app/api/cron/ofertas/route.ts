import { revalidatePath } from "next/cache"
import { loadOffers } from "@/lib/offers-server"

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (secret) {
    const header = request.headers.get("authorization")
    if (header !== `Bearer ${secret}`) {
      return Response.json({ error: "No autorizado." }, { status: 401 })
    }
  }
  const payload = await loadOffers(true)
  revalidatePath("/api/ofertas")
  return Response.json({
    ok: true,
    updatedAt: payload.updatedAt,
    total: payload.offers.length,
    sources: payload.sources,
  })
}
