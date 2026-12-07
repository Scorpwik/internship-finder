import type { TravelEstimate } from "./types"

export async function estimateLabel(from: { lat: number; lng: number }, to: { lat: number; lng: number }): Promise<TravelEstimate> {
  const response = await fetch(`/api/ruta?from=${from.lat},${from.lng}&to=${to.lat},${to.lng}`)
  if (!response.ok) {
    return { km: 0, driving: null, walking: null, flight: null, note: "No se pudo calcular la ruta." }
  }
  return response.json() as Promise<TravelEstimate>
}
