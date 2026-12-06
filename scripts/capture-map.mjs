import { chromium } from "playwright"

const browser = await chromium.launch({
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--ignore-gpu-blocklist"],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const logs = []
page.on("console", (msg) => {
  if (msg.type() === "error") logs.push(msg.text())
})
await page.goto("http://127.0.0.1:3456/", { waitUntil: "domcontentloaded" })
await page.getByText("El mapa").waitFor()
await page.getByRole("button", { name: "Mapa", exact: true }).click()
await page.waitForTimeout(4000)
await page.screenshot({ path: "docs/capturas/mapa.png" })
console.log(logs.filter((line) => /worker|maplibre|error/i.test(line)).join("\n") || "no map errors")
await page.setViewportSize({ width: 390, height: 844 })
await page.goto("http://127.0.0.1:3456/", { waitUntil: "domcontentloaded" })
await page.getByRole("link", { name: "Planeta", exact: true }).waitFor()
await page.waitForTimeout(1500)
await page.screenshot({ path: "docs/capturas/planeta-movil.png" })
await browser.close()
