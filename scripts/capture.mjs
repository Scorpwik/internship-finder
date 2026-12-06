import { chromium } from "playwright"
import fs from "fs"

const dir = "docs/capturas"
fs.mkdirSync(dir, { recursive: true })

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--ignore-gpu-blocklist"],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const logs = []
page.on("pageerror", (error) => logs.push("PAGE " + error.message))
page.on("console", (msg) => {
  if (msg.type() === "error") logs.push("CONSOLE " + msg.text())
})
page.on("dialog", (dialog) => dialog.accept())

await page.goto("http://127.0.0.1:3456/", { waitUntil: "domcontentloaded" })
await page.getByText("El mapa").waitFor({ timeout: 20000 })
await page.waitForTimeout(5000)
console.log("canvas", await page.locator("canvas").count())
console.log(logs.join("\n"))
await page.screenshot({ path: `${dir}/planeta.png` })

const pragma = await page.getByText("Pragma").count()
console.log("pragma mentions", pragma)
if (pragma === 0) throw new Error("Pragma no está en la lista")

await page.getByRole("link", { name: "Pares", exact: true }).click()
await page.getByRole("heading", { name: "Pares más cercanos" }).waitFor()
await page.getByText("km").first().waitFor()
await page.waitForTimeout(2000)
await page.screenshot({ path: `${dir}/pares.png` })
console.log("hero", (await page.locator("article").first().innerText()).slice(0, 500))

await page.getByRole("link", { name: "Lugares", exact: true }).click()
await page.getByRole("heading", { name: "Lugares" }).waitFor()
await page.getByRole("button", { name: "Agregar lugar" }).click()
await page.getByLabel("Nombre del lugar").fill("Lugar de prueba")
await page.getByRole("button", { name: "Guardar" }).click()
await page.getByRole("tab", { name: /Sin ubicación/ }).click()
const card = page.locator("li.glass", { hasText: "Lugar de prueba" })
await card.waitFor()
await card.getByRole("button", { name: "Editar" }).click()
await page.getByRole("button", { name: "Eliminar" }).click()
await page.locator("li.glass", { hasText: "Lugar de prueba" }).waitFor({ state: "detached" })
console.log("crud ok")

await page.setViewportSize({ width: 390, height: 844 })
await page.goto("http://127.0.0.1:3456/", { waitUntil: "domcontentloaded" })
await page.getByRole("navigation", { name: "Secciones" }).waitFor()
await page.waitForTimeout(2000)
await page.screenshot({ path: `${dir}/planeta-movil.png` })
console.log("done", logs)
await browser.close()
