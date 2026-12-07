"use client"

import { useEffect, useRef, useState } from "react"
import Globe, { type GlobeMethods } from "react-globe.gl"
import { arcAltitude } from "@/lib/geo"
import { escapeHtml } from "@/lib/text"
import type { PersonId } from "@/lib/types"

export interface GlobePin {
  id: string
  lat: number
  lng: number
  color: string
  radius: number
  name: string
  city: string
  personId: PersonId | "ambos" | "oferta" | "vivienda"
}

export interface GlobeArc {
  id: string
  startLat: number
  startLng: number
  endLat: number
  endLng: number
  km: number
  active: boolean
  tone?: "pair" | "user"
}

interface GlobeSceneProps {
  pins: GlobePin[]
  arcs: GlobeArc[]
  onSelect: (id: string) => void
  focus: { lat: number; lng: number; altitude: number; key: number } | null
  onAltitude: (altitude: number, lat: number, lng: number) => void
}

export default function GlobeScene({ pins, arcs, onSelect, focus, onAltitude }: GlobeSceneProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const globeRef = useRef<GlobeMethods | undefined>(undefined)
  const [size, setSize] = useState({ width: 800, height: 640 })
  const armed = useRef(false)

  useEffect(() => {
    const node = wrapRef.current
    if (!node) return
    const measure = () => setSize({ width: node.clientWidth, height: node.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!focus) return
    globeRef.current?.pointOfView({ lat: focus.lat, lng: focus.lng, altitude: focus.altitude }, 1100)
  }, [focus])

  return (
    <div ref={wrapRef} className="h-full w-full">
      <Globe
        ref={globeRef}
        width={size.width}
        height={size.height}
        backgroundColor="rgba(0,0,0,0)"
        backgroundImageUrl="/textures/night-sky.png"
        globeImageUrl="/textures/earth-night.jpg"
        showAtmosphere
        atmosphereColor="#8fdfff"
        atmosphereAltitude={0.18}
        pointsData={pins}
        pointLat={(point) => (point as GlobePin).lat}
        pointLng={(point) => (point as GlobePin).lng}
        pointColor={(point) => (point as GlobePin).color}
        pointAltitude={0.012}
        pointRadius={(point) => (point as GlobePin).radius}
        pointResolution={14}
        pointsMerge={false}
        pointsTransitionDuration={700}
        pointLabel={(point) => {
          const pin = point as GlobePin
          return `<div style="font-family:Outfit,sans-serif;padding:4px 8px"><strong>${escapeHtml(pin.name)}</strong><br/>${escapeHtml(pin.city)}</div>`
        }}
        onPointClick={(point) => onSelect((point as GlobePin).id)}
        ringsData={pins.filter((pin) => pin.personId === "tifa" || pin.radius > 0.45)}
        ringLat={(point) => (point as GlobePin).lat}
        ringLng={(point) => (point as GlobePin).lng}
        ringColor={(point: object) => (point as GlobePin).color}
        ringMaxRadius={1.6}
        ringPropagationSpeed={1.4}
        ringRepeatPeriod={1400}
        arcsData={arcs}
        arcStartLat={(arc) => (arc as GlobeArc).startLat}
        arcStartLng={(arc) => (arc as GlobeArc).startLng}
        arcEndLat={(arc) => (arc as GlobeArc).endLat}
        arcEndLng={(arc) => (arc as GlobeArc).endLng}
        arcColor={(arc: object) => ((arc as GlobeArc).tone === "user" ? ["#f0e2c4", "#f0e2c4"] : ["#5ce1ff", "#ff9a6e"])}
        arcAltitude={(arc) => arcAltitude((arc as GlobeArc).km)}
        arcStroke={(arc) => ((arc as GlobeArc).active ? 0.85 : 0.35)}
        arcDashLength={0.45}
        arcDashGap={0.25}
        arcDashAnimateTime={2200}
        onZoom={(pov) => {
          if (!armed.current) return
          onAltitude(pov.altitude, pov.lat, pov.lng)
        }}
        onGlobeReady={() => {
          globeRef.current?.pointOfView({ lat: 5.4, lng: -74.85, altitude: 1.65 }, 0)
          window.setTimeout(() => {
            armed.current = true
          }, 900)
        }}
      />
    </div>
  )
}
