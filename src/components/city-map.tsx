"use client"

import { useEffect, useRef } from "react"
import { Map as MapLibreMap, NavigationControl, setWorkerUrl, type GeoJSONSource } from "maplibre-gl"

if (typeof window !== "undefined") setWorkerUrl("/maplibre-gl-worker.js")
import "maplibre-gl/dist/maplibre-gl.css"

export interface MapPlace {
  id: string
  lat: number
  lng: number
  color: string
  dim: boolean
}

interface CityMapProps {
  places: MapPlace[]
  selectedId?: string | null
  onSelect?: (id: string) => void
  center: { lat: number; lng: number }
  zoom: number
  entryKey: string
  pick?: boolean
  onPick?: (lat: number, lng: number) => void
  link?: { from: [number, number]; to: [number, number] } | null
  links?: { from: [number, number]; to: [number, number] }[]
  onLeave?: () => void
  className?: string
}

const STYLE = "https://tiles.openfreemap.org/styles/dark"

export default function CityMap({
  places,
  selectedId,
  onSelect,
  center,
  zoom,
  entryKey,
  pick = false,
  onPick,
  link,
  links = [],
  onLeave,
  className,
}: CityMapProps) {
  const nodeRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const placesRef = useRef(places)
  const handlers = useRef({ onSelect, onPick, onLeave, pick })
  useEffect(() => {
    placesRef.current = places
    handlers.current = { onSelect, onPick, onLeave, pick }
  })

  useEffect(() => {
    const node = nodeRef.current
    if (!node) return
    const map = new MapLibreMap({
      container: node,
      style: STYLE,
      center: [center.lng, center.lat],
      zoom,
      attributionControl: { compact: true },
    })
    map.addControl(new NavigationControl({ showCompass: false }), "top-right")
    mapRef.current = map
    let userZoom = false
    map.on("zoomstart", (event: { originalEvent?: unknown }) => {
      if (event.originalEvent) userZoom = true
    })
    map.on("zoomend", () => {
      if (userZoom && map.getZoom() < 5) handlers.current.onLeave?.()
    })
    map.on("load", () => {
      map.addSource("places", { type: "geojson", data: collection(placesRef.current) })
      map.addLayer({
        id: "places",
        type: "circle",
        source: "places",
        paint: {
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 7, 14, 12],
          "circle-color": ["get", "color"],
          "circle-opacity": ["case", ["==", ["get", "dim"], 1], 0.35, 0.95],
          "circle-stroke-width": 1.5,
          "circle-stroke-color": "#f7f1e6",
        },
      })
      map.addSource("link", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      })
      map.addLayer({
        id: "link",
        type: "line",
        source: "link",
        paint: { "line-color": "#f0e2c4", "line-width": 2, "line-dasharray": [1.2, 1.2] },
      })
      map.on("click", "places", (event: { features?: { properties?: { id?: unknown } }[] }) => {
        const id = event.features?.[0]?.properties?.id
        if (typeof id === "string") handlers.current.onSelect?.(id)
      })
      map.on("click", (event: unknown) => {
        if (!handlers.current.pick) return
        const click = event as { point: [number, number]; lngLat: { lat: number; lng: number } }
        const hits = map.queryRenderedFeatures(click.point, { layers: ["places"] })
        if (hits.length > 0) return
        handlers.current.onPick?.(click.lngLat.lat, click.lngLat.lng)
      })
      map.getCanvas().style.cursor = handlers.current.pick ? "crosshair" : ""
    })
    const timer = window.setTimeout(() => map.resize(), 250)
    return () => {
      window.clearTimeout(timer)
      map.remove()
      mapRef.current = null
    }
    // The map is created once per entry so a new city recenters cleanly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryKey])

  useEffect(() => {
    const map = mapRef.current
    const source = map?.getSource("places")
    if (source?.type === "geojson") (source as GeoJSONSource).setData(collection(places))
  }, [places])

  useEffect(() => {
    const map = mapRef.current
    if (!map?.getLayer("places") || !selectedId) return
    map.setPaintProperty("places", "circle-stroke-width", [
      "case",
      ["==", ["get", "id"], selectedId],
      3,
      1.5,
    ])
  }, [selectedId, places])

  useEffect(() => {
    const map = mapRef.current
    const source = map?.getSource("link")
    if (!source || source.type !== "geojson") return
    const lines = [...(link ? [link] : []), ...links]
    ;(source as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: lines.map((line) => ({
        type: "Feature" as const,
        properties: {},
        geometry: { type: "LineString" as const, coordinates: [line.from, line.to] },
      })),
    })
  }, [link, links])

  return <div ref={nodeRef} className={className ?? "h-full w-full"} />
}

function collection(places: MapPlace[]) {
  return {
    type: "FeatureCollection" as const,
    features: places.map((place) => ({
      type: "Feature" as const,
      properties: { id: place.id, color: place.color, dim: place.dim ? 1 : 0 },
      geometry: { type: "Point" as const, coordinates: [place.lng, place.lat] },
    })),
  }
}
