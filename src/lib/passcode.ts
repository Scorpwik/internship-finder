export async function digest(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value)
  const buffer = await crypto.subtle.digest("SHA-256", bytes)
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("")
}
