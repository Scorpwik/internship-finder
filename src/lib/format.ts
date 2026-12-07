const kmFormat = new Intl.NumberFormat("es-CO", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 0,
})

export function formatMoney(amount: number, currency: string): string {
  return `${new Intl.NumberFormat("es-CL", { maximumFractionDigits: 0 }).format(amount)} ${currency}`
}

export function formatUsd(amount: number): string {
  return `≈ ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(amount)} USD`
}

export function formatKm(km: number): string {
  if (!Number.isFinite(km)) return "—"
  if (km < 1) return `${Math.round(km * 1000)} m`
  return `${kmFormat.format(km)} km`
}

export function formatMinutes(minutes: number): string {
  const rounded = Math.round(minutes)
  if (rounded < 60) return `${rounded} min`
  const hours = Math.floor(rounded / 60)
  const rest = rounded % 60
  return rest ? `${hours} h ${rest} min` : `${hours} h`
}

export function formatWhen(iso: string | null): string {
  if (!iso) return "sin fecha"
  const [year, month, day] = iso.split("-")
  if (!year || !month || !day) return iso
  return `${day}/${month}/${year}`
}

export function fitLabel(fit: number): string {
  if (fit >= 3) return "Encaje alto"
  if (fit === 2) return "Encaje medio"
  if (fit === 1) return "Encaje bajo"
  return "Sin encaje"
}

export function modalityLabel(value: string): string {
  if (value === "presencial") return "Presencial"
  if (value === "hibrido") return "Híbrido"
  if (value === "remoto") return "Remoto"
  return value
}

export function statusLabel(value: string): string {
  if (value === "interesado") return "Interesado"
  if (value === "aplicado") return "Aplicado"
  if (value === "aceptado") return "Aceptado"
  if (value === "descartado") return "Descartado"
  return value
}

export function typeLabel(value: string): string {
  if (value === "empresa") return "Empresa"
  if (value === "universidad") return "Universidad"
  if (value === "hospital") return "Hospital"
  if (value === "centro") return "Centro"
  return "Otro"
}
