"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Calendar, EyeOff, Globe, Loader2, Check, ExternalLink } from "lucide-react"
import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  updateHomepagePartnersConfigAction,
  type EventOption,
} from "@/lib/actions/admin-partners"
import type { HomepagePartnersConfig, HomepagePartnersMode } from "@/lib/types/homepage-settings"
import { notifications } from "@/lib/notifications"
import { cn } from "@/lib/utils"

interface HomepagePartnersConfigCardProps {
  initialConfig: HomepagePartnersConfig
  events: EventOption[]
}

const MODE_OPTIONS: Array<{
  mode: HomepagePartnersMode
  label: string
  description: string
  icon: typeof Globe
}> = [
  {
    mode: "hidden",
    label: "Hidden",
    description: "Hide the partners section on the homepage.",
    icon: EyeOff,
  },
  {
    mode: "global",
    label: "Global Partners",
    description: "Show foundation-wide partners (3-row marquee) below Global Voices testimonials.",
    icon: Globe,
  },
  {
    mode: "event",
    label: "Event Partners",
    description: "Showcase a selected event's partners below the hero section.",
    icon: Calendar,
  },
]

export function HomepagePartnersConfigCard({
  initialConfig,
  events,
}: HomepagePartnersConfigCardProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [savedConfig, setSavedConfig] = useState<HomepagePartnersConfig>(initialConfig)
  const [mode, setMode] = useState<HomepagePartnersMode>(initialConfig.mode)
  const [eventId, setEventId] = useState<string>(
    initialConfig.eventId || events[0]?.id || ""
  )

  const hasChanges =
    mode !== savedConfig.mode ||
    (mode === "event" && eventId !== (savedConfig.eventId || ""))

  const selectedEvent = events.find((e) => e.id === eventId)
  const activeEvent = events.find((e) => e.id === savedConfig.eventId)

  const handleSave = () => {
    if (mode === "event" && !eventId) {
      notifications.showError({
        description: "Please select an event to display on the homepage.",
      })
      return
    }

    startTransition(async () => {
      const nextConfig: HomepagePartnersConfig = {
        mode,
        eventId: mode === "event" ? eventId : savedConfig.eventId || null,
      }
      const res = await updateHomepagePartnersConfigAction(nextConfig)
      if (res.success && res.data) {
        setSavedConfig(res.data)
        setMode(res.data.mode)
        if (res.data.eventId) setEventId(res.data.eventId)
        notifications.showSuccess({
          description:
            res.data.mode === "hidden"
              ? "Homepage partners section is now hidden."
              : res.data.mode === "global"
              ? "Homepage is now showing Global Partners."
              : `Homepage is now showing partners for ${selectedEvent?.title || "the selected event"}.`,
        })
        router.refresh()
      } else {
        notifications.showError({
          description: res.error || "Could not update homepage partners display.",
        })
      }
    })
  }

  return (
    <Card className="border-border/80 bg-card shadow-xs">
      <CardContent className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold tracking-tight">
                Homepage Partners Display
              </h2>
              <Badge
                variant={savedConfig.mode === "hidden" ? "secondary" : "default"}
                className="text-[11px] font-semibold"
              >
                {savedConfig.mode === "hidden"
                  ? "Hidden on Homepage"
                  : savedConfig.mode === "global"
                  ? "Live: Global Partners"
                  : `Live: ${activeEvent?.title || "Event Partners"}`}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground max-w-2xl">
              Only one source can appear on the homepage at a time. Individual event pages always keep their own event-specific partners.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button asChild variant="ghost" size="sm" className="h-8 gap-1.5 text-xs">
              <Link href="/" target="_blank" rel="noopener noreferrer">
                <span>View Homepage</span>
                <ExternalLink className="size-3.5" />
              </Link>
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={!hasChanges || isPending || (mode === "event" && !eventId)}
              className="h-8 gap-1.5 text-xs font-semibold cursor-pointer"
            >
              {isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              <span>Save Display</span>
            </Button>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label="Homepage partner display mode">
          {MODE_OPTIONS.map((option) => {
            const Icon = option.icon
            const selected = mode === option.mode
            return (
              <button
                key={option.mode}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setMode(option.mode)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer",
                  selected
                    ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                    : "border-border/70 bg-background hover:border-primary/40 hover:bg-muted/40"
                )}
              >
                <div
                  className={cn(
                    "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                    selected
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  <Icon className="size-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold leading-tight">
                    {option.label}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                    {option.description}
                  </p>
                </div>
              </button>
            )
          })}
        </div>

        {mode === "event" && (
          <div className="flex flex-col gap-2 rounded-lg border border-border/60 bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold">Event to feature on Homepage</p>
              <p className="text-[11px] text-muted-foreground">
                Displays this event&apos;s configured partner categories and logos using the current showcase design.
              </p>
            </div>
            <Select value={eventId} onValueChange={setEventId}>
              <SelectTrigger className="h-9 w-full sm:w-[280px] bg-background text-xs font-semibold">
                <SelectValue placeholder="Select an event..." />
              </SelectTrigger>
              <SelectContent>
                {events.map((ev) => (
                  <SelectItem key={ev.id} value={ev.id} className="text-xs">
                    {ev.title} ({ev.partner_count} partners)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
