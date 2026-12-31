"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { notifications } from "@/lib/notifications"
import type { EventPageConfig, HeroLayoutMode, VisibilityMode } from "@/lib/types/event-page-config"
import { useOptionalEventPageConfig } from "./event-page-config-context"
import { Eye, FormInput, LayoutTemplate, Loader2, Save } from "lucide-react"

function useEventPageConfigSlice(eventId: string) {
  const shared = useOptionalEventPageConfig()
  const [localConfig, setLocalConfig] = useState<EventPageConfig | null>(null)
  const [draftConfig, setDraftConfig] = useState<EventPageConfig | null>(null)
  const [localSaving, setLocalSaving] = useState(false)

  // Only fetch standalone when rendered outside EventPageConfigProvider
  useEffect(() => {
    if (shared) return
    let active = true
    fetch(`/api/admin/events/${eventId}/page-config`)
      .then((r) => r.json())
      .then((res) => {
        if (active && res?.config) setLocalConfig(res.config)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [eventId, shared])

  const sourceConfig = shared ? shared.config : localConfig

  // Keep draft synced to shared config whenever source updates externally
  useEffect(() => {
    setDraftConfig(sourceConfig)
  }, [sourceConfig])

  const config = draftConfig ?? sourceConfig
  const saving = shared ? shared.saving : localSaving

  async function savePatch(patch: Partial<EventPageConfig>, successMsg = "Display setting saved") {
    if (shared) {
      const saved = await shared.savePatch(patch, successMsg)
      if (saved) setDraftConfig(saved)
      return
    }
    if (!config) return
    const nextConfig: EventPageConfig = {
      ...config,
      ...patch,
      registration_cta: {
        ...config.registration_cta,
        ...(patch.registration_cta || {}),
      },
      external_link: {
        ...config.external_link,
        ...(patch.external_link || {}),
      },
    }
    setLocalConfig(nextConfig)
    setDraftConfig(nextConfig)
    setLocalSaving(true)
    try {
      const res = await fetch(`/api/admin/events/${eventId}/page-config`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: nextConfig }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to save setting")
      setLocalConfig(data.config)
      setDraftConfig(data.config)
      notifications.showSuccess({ description: successMsg })
    } catch (err) {
      notifications.showError({
        description: err instanceof Error ? err.message : "Failed to save setting",
      })
    } finally {
      setLocalSaving(false)
    }
  }

  return { config, setConfig: setDraftConfig, saving, savePatch }
}

export function PricingVisibilityControls({ eventId }: { eventId: string }) {
  const { config, saving, savePatch } = useEventPageConfigSlice(eventId)
  if (!config) return null

  return (
    <Card className="mb-6" aria-busy={saving}>
      <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5 sm:py-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Eye className="h-4 w-4 text-primary" />
          Public Page Visibility
          {saving && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
        </CardTitle>
        <CardDescription>
          Control whether ticket pricing and QR / bank payment details appear on the public event page. Changes save automatically.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 sm:p-6 grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="pricing-sidebar-visibility">Pricing &amp; Tickets Sidebar</Label>
          <Select
            value={config.show_pricing_sidebar}
            disabled={saving}
            onValueChange={(val) => void savePatch({ show_pricing_sidebar: val as VisibilityMode })}
          >
            <SelectTrigger id="pricing-sidebar-visibility" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Auto (Hide when event ends)</SelectItem>
              <SelectItem value="show">Always Show</SelectItem>
              <SelectItem value="hide">Always Hide</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="payment-qr-visibility">Payment QR &amp; Bank Info</Label>
          <Select
            value={config.show_payment_qr}
            disabled={saving}
            onValueChange={(val) => void savePatch({ show_payment_qr: val as VisibilityMode })}
          >
            <SelectTrigger id="payment-qr-visibility" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Auto (Hide when registration closed)</SelectItem>
              <SelectItem value="show">Always Show</SelectItem>
              <SelectItem value="hide">Always Hide</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  )
}

export function RegistrationFormSourceControls({ eventId }: { eventId: string }) {
  const { config, setConfig, saving, savePatch } = useEventPageConfigSlice(eventId)
  if (!config) return null

  return (
    <Card className="mb-6">
      <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5">
        <CardTitle className="flex items-center gap-2 text-base">
          <FormInput className="h-4 w-4 text-primary" />
          Registration Button &amp; Form Source
        </CardTitle>
        <CardDescription>
          Choose whether the public &ldquo;Register Now&rdquo; button opens the built-in form below or an external form link (e.g. Google Form).
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 sm:p-6">
        <div
          className={
            config.registration_cta.mode === "external"
              ? "grid gap-3 md:grid-cols-[220px_200px_1fr_auto] md:items-end"
              : "grid gap-3 md:grid-cols-[240px_1fr_auto] md:items-end"
          }
        >
          <div className="space-y-1.5">
            <Label>Form Source</Label>
            <Select
              value={config.registration_cta.mode}
              onValueChange={(val) =>
                setConfig({
                  ...config,
                  registration_cta: {
                    ...config.registration_cta,
                    mode: val as "builtin" | "external",
                  },
                })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="builtin">Built-in Registration Form</SelectItem>
                <SelectItem value="external">External Form Link</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Button Label</Label>
            <Input
              value={config.registration_cta.label}
              onChange={(e) =>
                setConfig({
                  ...config,
                  registration_cta: { ...config.registration_cta, label: e.target.value },
                })
              }
              placeholder="Register Now"
            />
          </div>

          {config.registration_cta.mode === "external" && (
            <div className="space-y-1.5">
              <Label>External Form URL</Label>
              <Input
                type="url"
                value={config.registration_cta.external_url}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    registration_cta: { ...config.registration_cta, external_url: e.target.value },
                  })
                }
                placeholder="https://forms.gle/..."
              />
            </div>
          )}

          <Button
            type="button"
            disabled={saving}
            className="h-9 shrink-0"
            onClick={() =>
              void savePatch(
                { registration_cta: config.registration_cta },
                "Registration button settings saved"
              )
            }
          >
            {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
            Save Form Source
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export function SectionVisibilitySwitch({
  eventId,
  field,
  title,
  description,
}: {
  eventId: string
  field: "show_gallery_section" | "show_venue_map" | "show_partners"
  title: string
  description: string
}) {
  const { config, saving, savePatch } = useEventPageConfigSlice(eventId)
  if (!config) return null

  return (
    <div className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4">
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="flex items-center gap-2">
        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
        <Switch
          checked={config[field]}
          onCheckedChange={(checked) => void savePatch({ [field]: checked })}
        />
      </div>
    </div>
  )
}

export function HeroPageLayoutControls({ eventId }: { eventId: string }) {
  const { config, setConfig, saving, savePatch } = useEventPageConfigSlice(eventId)
  if (!config) return null

  return (
    <Card>
      <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5 sm:py-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <LayoutTemplate className="h-4 w-4 text-primary" />
          Hero &amp; Page Layout
        </CardTitle>
        <CardDescription>
          Choose how the hero renders, toggle hero text or quick-jump pills, and configure an optional hero external link button.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 sm:p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="hero-layout-select">Hero Style</Label>
            <Select
              value={config.hero_layout}
              onValueChange={(val) =>
                setConfig({ ...config, hero_layout: val as HeroLayoutMode })
              }
            >
              <SelectTrigger id="hero-layout-select" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="overlay">Photo Overlay Hero (Standard)</SelectItem>
                <SelectItem value="editorial_poster">Editorial Full Poster (Uncropped)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="hero-eyebrow-input">Hero Eyebrow Text (Optional)</Label>
            <Input
              id="hero-eyebrow-input"
              value={config.eyebrow}
              onChange={(e) => setConfig({ ...config, eyebrow: e.target.value })}
              placeholder="e.g., Post-Summit Highlights & Outcomes"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 hover:bg-muted/30 transition-colors">
            <div className="min-w-0">
              <Label htmlFor="show-hero-overlay-text" className="text-sm font-medium block cursor-pointer">
                Hero Overlay Text
              </Label>
              <span className="text-xs text-muted-foreground">Hide if banner has text baked in</span>
            </div>
            <Switch
              id="show-hero-overlay-text"
              checked={config.show_hero_overlay_text}
              onCheckedChange={(checked) =>
                setConfig({ ...config, show_hero_overlay_text: checked })
              }
              className="shrink-0"
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 hover:bg-muted/30 transition-colors">
            <div className="min-w-0">
              <Label htmlFor="show-quick-nav" className="text-sm font-medium block cursor-pointer">
                Quick-Jump Navigation Pills
              </Label>
              <span className="text-xs text-muted-foreground">Anchor links in hero (Overview, Declaration, Partners...)</span>
            </div>
            <Switch
              id="show-quick-nav"
              checked={config.show_quick_nav}
              onCheckedChange={(checked) =>
                setConfig({ ...config, show_quick_nav: checked })
              }
              className="shrink-0"
            />
          </div>
        </div>

        <div className="rounded-lg border border-border p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <Label htmlFor="hero-external-link-enabled" className="text-sm font-medium block cursor-pointer">
                Hero External Link Button
              </Label>
              <p className="text-xs text-muted-foreground">
                Shown in Editorial Poster hero (e.g., Explore on Facebook)
              </p>
            </div>
            <Switch
              id="hero-external-link-enabled"
              checked={config.external_link.enabled}
              onCheckedChange={(checked) =>
                setConfig({
                  ...config,
                  external_link: { ...config.external_link, enabled: checked },
                })
              }
              className="shrink-0"
            />
          </div>
          {config.external_link.enabled && (
            <div className="grid gap-3 sm:grid-cols-2 pt-1">
              <div className="space-y-1.5">
                <Label htmlFor="hero-external-link-label" className="text-xs">Button Label</Label>
                <Input
                  id="hero-external-link-label"
                  value={config.external_link.label}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      external_link: { ...config.external_link, label: e.target.value },
                    })
                  }
                  placeholder="Button label (e.g., Explore on Facebook)"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hero-external-link-url" className="text-xs">Destination URL</Label>
                <Input
                  id="hero-external-link-url"
                  value={config.external_link.url}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      external_link: { ...config.external_link, url: e.target.value },
                    })
                  }
                  placeholder="https://..."
                  className="font-mono text-xs"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            disabled={saving}
            className="h-9 gap-1.5 px-4 font-semibold transition-all duration-150 active:scale-[0.97]"
            onClick={() =>
              void savePatch(
                {
                  hero_layout: config.hero_layout,
                  eyebrow: config.eyebrow,
                  show_hero_overlay_text: config.show_hero_overlay_text,
                  show_quick_nav: config.show_quick_nav,
                  external_link: config.external_link,
                },
                "Hero & page layout settings saved"
              )
            }
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save Hero &amp; Layout
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
