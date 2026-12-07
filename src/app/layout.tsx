import type { Metadata, Viewport } from "next"
import { Fraunces, Geist_Mono, Outfit } from "next/font/google"
import { ThemeProvider } from "next-themes"
import { TooltipProvider } from "@/components/ui/tooltip"
import { FiltersProvider } from "@/components/filters"
import { AppShell } from "@/components/app-shell"
import { WorkspaceProvider } from "@/lib/workspace"
import "./globals.css"

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" })
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" })
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" })

export const metadata: Metadata = {
  title: "Planeta · pasantías 2027",
  description: "Buscador de pasantías con un globo: dos perfiles, distancias y trámites.",
  applicationName: "Planeta",
  appleWebApp: { capable: true, title: "Planeta", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-192.png",
  },
}

export const viewport: Viewport = {
  themeColor: "#070910",
  width: "device-width",
  initialScale: 1,
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`dark ${outfit.variable} ${fraunces.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <ThemeProvider attribute="class" forcedTheme="dark" enableSystem={false} disableTransitionOnChange>
          <TooltipProvider>
            <WorkspaceProvider>
              <FiltersProvider>
                <AppShell>{children}</AppShell>
              </FiltersProvider>
            </WorkspaceProvider>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
