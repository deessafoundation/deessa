"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Loader2, MapPin, ExternalLink, Navigation, Link2, Search } from "lucide-react"
import { updateEvent } from "@/lib/actions/events-module/event-crud"
import { notifications } from "@/lib/notifications"
import type { EventModuleEvent } from "@/lib/types/events-module"

interface EventLocationFormProps {
  event: EventModuleEvent
  onSave?: (updates: Partial<EventModuleEvent>) => void
}

function parseDirectCoords(input: string): { lat: number; lng: number } | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  const bangMatch = trimmed.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)
  if (bangMatch) {
    return { lat: parseFloat(bangMatch[1]), lng: parseFloat(bangMatch[2]) }
  }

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

export function EventLocationForm({ event, onSave }: EventLocationFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [resolvingLink, setResolvingLink] = useState(false)
  const [mapsInput, setMapsInput] = useState("")
  const [lat, setLat] = useState<string>(event.latitude?.toString() || "")
  const [lng, setLng] = useState<string>(event.longitude?.toString() || "")
  const [venueName, setVenueName] = useState(event.venue_name || "")
  const [address, setAddress] = useState(event.address || "")
  const [location, setLocation] = useState(event.location || "")

  const hasCoordinates = Boolean(lat && lng && !isNaN(parseFloat(lat)) && !isNaN(parseFloat(lng)))
  const previewLat = hasCoordinates ? parseFloat(lat) : 27.7172
  const previewLng = hasCoordinates ? parseFloat(lng) : 85.324
  const searchQuery = [venueName, address, location].filter(Boolean).join(", ") || "Nepal"

  async function handleMapsInput(value: string) {
    setMapsInput(value)
    const direct = parseDirectCoords(value)
    if (direct) {
      setLat(direct.lat.toFixed(6))
      setLng(direct.lng.toFixed(6))
      notifications.showSuccess({ description: "Coordinates extracted from Google Maps!" })
      return
    }

    if (value.includes("goo.gl") || value.includes("maps.app")) {
      setResolvingLink(true)
      try {
        const res = await fetch(`/api/admin/resolve-maps-link?url=${encodeURIComponent(value.trim())}`)
        const data = await res.json()
        if (data?.coords) {
          setLat(Number(data.coords.lat).toFixed(6))
          setLng(Number(data.coords.lng).toFixed(6))
          notifications.showSuccess({ description: "Coordinates extracted from Google Maps link!" })
        } else {
          notifications.showError({
            description: "Could not find coordinates in that link. Try right-clicking the pin on Google Maps and copying the coordinates.",
          })
        }
      } catch {
        notifications.showError({ description: "Failed to resolve Google Maps link." })
      } finally {
        setResolvingLink(false)
      }
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsLoading(true)

    const result = await updateEvent(event.id, {
      location,
      venue_name: venueName || undefined,
      address: address || undefined,
      latitude: lat ? parseFloat(lat) : undefined,
      longitude: lng ? parseFloat(lng) : undefined,
    })

    if (result.error) {
      notifications.showError({ description: result.error })
    } else {
      notifications.showSuccess({ description: "Location saved successfully." })
      onSave?.({
        location,
        venue_name: venueName || undefined,
        address: address || undefined,
        latitude: lat ? parseFloat(lat) : undefined,
        longitude: lng ? parseFloat(lng) : undefined,
      })
    }
    setIsLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Location Fields */}
        <div className="space-y-6">
          <Card className="h-full">
            <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5 sm:py-4">
              <CardTitle className="text-base font-semibold">Venue Information</CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="location">Location *</Label>
                <Input
                  id="location"
                  name="location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Pokhara, Nepal"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="venue_name">Venue Name</Label>
                <Input
                  id="venue_name"
                  name="venue_name"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  placeholder="e.g. Hotel Pauwa, Lakeside"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Full Address</Label>
                <Input
                  id="address"
                  name="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Lakeside Street No. 1, Pokhara"
                />
              </div>

              {/* Quick Google Maps Link / Coordinates Extractor */}
              <div className="rounded-lg border border-border bg-muted/20 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="maps-link-input" className="text-xs font-semibold">
                    Quick Pick from Google Maps
                  </Label>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(searchQuery)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    <Search className="size-3" />
                    Find on Google Maps
                    <ExternalLink className="size-3" />
                  </a>
                </div>
                <div className="relative">
                  <Link2 className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="maps-link-input"
                    value={mapsInput}
                    onChange={(e) => void handleMapsInput(e.target.value)}
                    placeholder="Paste Google Maps link or coordinates (e.g. 28.2096, 83.9596)"
                    className="pl-9 pr-9 text-xs font-mono bg-background"
                  />
                  {resolvingLink && (
                    <Loader2 className="absolute right-3 top-1/2 size-3.5 -translate-y-1/2 animate-spin text-primary" />
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Tip: On Google Maps, right-click the exact spot and click the coordinates (e.g. 28.2096, 83.9596) to copy, or paste the share/browser URL.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="latitude">Latitude</Label>
                  <Input
                    id="latitude"
                    type="number"
                    step="any"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    placeholder="28.2096"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="longitude">Longitude</Label>
                  <Input
                    id="longitude"
                    type="number"
                    step="any"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    placeholder="83.9596"
                  />
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.geolocation?.getCurrentPosition(
                    (pos) => {
                      setLat(pos.coords.latitude.toFixed(6))
                      setLng(pos.coords.longitude.toFixed(6))
                    },
                    () => {}
                  )
                }}
                className="w-full h-10 text-xs sm:text-sm"
              >
                <Navigation className="mr-2 size-4" />
                Use My Current Location
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right: Google Maps Preview */}
        <div>
          <Card className="h-full overflow-hidden">
            <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5 sm:py-4">
              <CardTitle className="text-base font-semibold">Google Maps Preview</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {hasCoordinates ? (
                <div className="overflow-hidden rounded-b-xl">
                  <div className="h-[260px] sm:h-[420px] w-full relative">
                    <iframe
                      src={`https://maps.google.com/maps?q=${previewLat},${previewLng}&output=embed&z=16`}
                      width="100%"
                      height="100%"
                      style={{ border: 0 }}
                      allowFullScreen
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      title="Event location map"
                    />
                  </div>
                  <div className="border-t border-border p-3.5 sm:p-5">
                    <div className="flex items-start gap-3">
                      <MapPin className="mt-1 size-5 shrink-0 text-primary" />
                      <div className="min-w-0">
                        {venueName && (
                          <p className="mb-0.5 font-bold text-sm sm:text-base text-foreground truncate">
                            {venueName}
                          </p>
                        )}
                        {address && (
                          <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">
                            {address}
                          </p>
                        )}
                        <a
                          href={`https://www.google.com/maps?q=${previewLat},${previewLng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-primary transition-colors hover:text-primary/80"
                        >
                          Open in Google Maps
                          <ExternalLink className="size-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-[260px] sm:h-[420px] flex flex-col items-center justify-center text-center p-6 bg-muted/30">
                  <div className="size-14 sm:size-16 rounded-full bg-muted flex items-center justify-center mb-3 sm:mb-4">
                    <MapPin className="size-6 sm:size-8 text-muted-foreground/50" />
                  </div>
                  <p className="text-sm font-medium text-foreground mb-1">No coordinates set</p>
                  <p className="text-xs text-muted-foreground max-w-[240px]">
                    Click &ldquo;Find on Google Maps&rdquo; on the left, copy the link or coordinates, and paste it to preview the exact Google Map.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Button type="submit" size="lg" disabled={isLoading} className="w-full h-11 text-base font-semibold">
        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Save Location
      </Button>
    </form>
  )
}
