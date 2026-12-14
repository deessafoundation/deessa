"use client"

import { useEffect, useRef, useState } from "react"
import type * as LType from "leaflet"
import "leaflet/dist/leaflet.css"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, Loader2, MapPin, Link2 } from "lucide-react"

interface InteractiveMapPickerProps {
  latitude: number | null
  longitude: number | null
  onChange: (lat: number, lng: number, suggestedName?: string) => void
}

interface SearchResult {
  place_id: number
  display_name: string
  lat: string
  lon: string
}

const DEFAULT_LAT = 27.7172
const DEFAULT_LNG = 85.324

export function parseGoogleMapsUrl(url: string): { lat: number; lng: number } | null {
  const trimmed = url.trim()
  if (!trimmed) return null

  const atMatch = trimmed.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)
  if (atMatch) {
    return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) }
  }

  const queryMatch = trimmed.match(/[?&](?:q|ll|query)=(-?\d+\.\d+),(-?\d+\.\d+)/)
  if (queryMatch) {
    return { lat: parseFloat(queryMatch[1]), lng: parseFloat(queryMatch[2]) }
  }

  const rawMatch = trimmed.match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/)
  if (rawMatch) {
    return { lat: parseFloat(rawMatch[1]), lng: parseFloat(rawMatch[2]) }
  }

  return null
}

export function InteractiveMapPicker({
  latitude,
  longitude,
  onChange,
}: InteractiveMapPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LType.Map | null>(null)
  const markerRef = useRef<LType.Marker | null>(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  const [isReady, setIsReady] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [searching, setSearching] = useState(false)
  const [results, setResults] = useState<SearchResult[]>([])
  const [mapsLinkInput, setMapsLinkInput] = useState("")

  const initialLat = latitude ?? DEFAULT_LAT
  const initialLng = longitude ?? DEFAULT_LNG

  useEffect(() => {
    let cancelled = false

    import("leaflet").then((L) => {
      if (cancelled || !containerRef.current) return

      const map = L.map(containerRef.current, {
        center: [initialLat, initialLng],
        zoom: latitude != null && longitude != null ? 15 : 12,
      })

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map)

      const pinIcon = L.divIcon({
        className: "",
        html: `<div style="width:28px;height:28px;border-radius:9999px 9999px 9999px 0;background:#0b5f8a;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.35);transform:rotate(-45deg);margin:-28px 0 0 -14px;"></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 28],
      })

      const marker = L.marker([initialLat, initialLng], {
        draggable: true,
        icon: pinIcon,
      }).addTo(map)

      marker.on("dragend", () => {
        const pos = marker.getLatLng()
        onChangeRef.current(
          Number(pos.lat.toFixed(6)),
          Number(pos.lng.toFixed(6))
        )
      })

      map.on("click", (e: LType.LeafletMouseEvent) => {
        const nextLat = Number(e.latlng.lat.toFixed(6))
        const nextLng = Number(e.latlng.lng.toFixed(6))
        marker.setLatLng([nextLat, nextLng])
        onChangeRef.current(nextLat, nextLng)
      })

      mapRef.current = map
      markerRef.current = marker
      setIsReady(true)
    })

    return () => {
      cancelled = true
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
        markerRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Sync external lat/lng changes (e.g., manual input, geolocation, or search)
  useEffect(() => {
    if (!isReady || !mapRef.current || !markerRef.current) return
    if (latitude == null || longitude == null) return
    markerRef.current.setLatLng([latitude, longitude])
    mapRef.current.setView([latitude, longitude], 15)
  }, [latitude, longitude, isReady])

  async function handleSearch() {
    if (!searchQuery.trim()) return
    setSearching(true)
    try {
      const res = await fetch(
        `/api/admin/geocode?q=${encodeURIComponent(searchQuery.trim())}`
      )
      const data = await res.json()
      setResults(Array.isArray(data?.results) ? data.results : [])
    } catch {
      setResults([])
    } finally {
      setSearching(false)
    }
  }

  function handleSelectResult(item: SearchResult) {
    const nextLat = Number(parseFloat(item.lat).toFixed(6))
    const nextLng = Number(parseFloat(item.lon).toFixed(6))
    onChange(nextLat, nextLng, item.display_name)
    setResults([])
  }

  function handleMapsLinkChange(val: string) {
    setMapsLinkInput(val)
    const parsed = parseGoogleMapsUrl(val)
    if (parsed) {
      onChange(Number(parsed.lat.toFixed(6)), Number(parsed.lng.toFixed(6)))
    }
  }

  return (
    <div className="space-y-3">
      {/* Place Search */}
      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  void handleSearch()
                }
              }}
              placeholder="Search venue or city (e.g., Hotel Pauwa, Pokhara)"
              className="pl-9 text-xs sm:text-sm"
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleSearch()}
            disabled={searching || !searchQuery.trim()}
            className="shrink-0"
          >
            {searching ? <Loader2 className="size-4 animate-spin" /> : "Search"}
          </Button>
        </div>

        {results.length > 0 && (
          <div className="absolute z-[1000] mt-1 w-full rounded-lg border border-border bg-popover shadow-lg divide-y divide-border max-h-52 overflow-y-auto">
            {results.map((item) => (
              <button
                key={item.place_id}
                type="button"
                onClick={() => handleSelectResult(item)}
                className="flex w-full items-start gap-2 px-3 py-2.5 text-left text-xs hover:bg-muted transition-colors"
              >
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span className="line-clamp-2">{item.display_name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Map Canvas */}
      <div className="relative h-[280px] sm:h-[340px] w-full overflow-hidden rounded-lg border border-border bg-muted/30">
        <div ref={containerRef} className="h-full w-full" />
        {!isReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-muted/40">
            <Loader2 className="size-5 animate-spin text-primary" />
          </div>
        )}
      </div>

      <p className="text-[11px] text-muted-foreground">
        Click anywhere on the map or drag the pin to set the exact coordinates.
      </p>

      {/* Paste Google Maps Link Helper */}
      <div className="relative">
        <Link2 className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={mapsLinkInput}
          onChange={(e) => handleMapsLinkChange(e.target.value)}
          placeholder="Or paste a Google Maps link (e.g., https://www.google.com/maps/@28.2096,83.9596,17z)"
          className="pl-9 text-xs font-mono"
        />
      </div>
    </div>
  )
}
