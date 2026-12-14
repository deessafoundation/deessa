"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { notifications } from "@/lib/notifications"
import {
  DEFAULT_EVENT_PAGE_CONFIG,
  type EventPageConfig,
  type StatTone,
} from "@/lib/types/event-page-config"
import { pokharaDeclaration } from "@/lib/data/accessibility-summit"
import {
  NAS_2026_CLOSING_VIDEO_URL,
  NAS_2026_VIDEO_POSTER,
} from "@/lib/types/homepage-settings"
import {
  Sparkles,
  Plus,
  Trash2,
  Save,
  Loader2,
  FileText,
  Video,
  BarChart3,
  ListChecks,
} from "lucide-react"

interface EventPageConfigFormProps {
  eventId: string
  initialConfig: EventPageConfig
  onSaved?: (config: EventPageConfig) => void
}

function buildSummit2026Preset(current: EventPageConfig): EventPageConfig {
  return {
    ...current,
    hero_layout: "editorial_poster",
    show_hero_overlay_text: false,
    eyebrow: "Post-Summit Highlights & Outcomes",
    show_quick_nav: true,
    show_pricing_sidebar: "auto",
    show_payment_qr: "auto",
    show_gallery_section: true,
    show_venue_map: true,
    show_partners: true,
    external_link: {
      enabled: true,
      label: "Explore on Facebook",
      url: "https://www.facebook.com/share/19b3vkYJoN/",
    },
    stats: {
      enabled: true,
      items: [
        { value: "500+", label: "Participants", tone: "sky" },
        { value: "60+", label: "Districts", tone: "sunny" },
        { value: "7", label: "Provinces", tone: "mint" },
        { value: "10", label: "Countries", tone: "lavender" },
      ],
    },
    core_pillars: {
      enabled: true,
      eyebrow: "Core Pillars",
      title: "What we explored",
      items: [
        "Inclusive education",
        "Accessible health services",
        "Social protection",
        "Urban futures",
      ],
    },
    declaration: {
      enabled: true,
      badge_text: `Official Outcome Document · ${pokharaDeclaration.issuedDate} · Pokhara`,
      title: pokharaDeclaration.title,
      nepali_title: pokharaDeclaration.nepaliTitle,
      summary: pokharaDeclaration.summary,
      pdf_url: pokharaDeclaration.pdfUrl,
      download_filename: "Pokhara-Declaration-2026.pdf",
      principles_eyebrow: "Guiding Principles · मार्गदर्शक सिद्धान्तहरु",
      principles_title: "Ten principles grounding our collective commitment",
      guiding_principles: [...pokharaDeclaration.guidingPrinciples],
      agenda_eyebrow: "मुख्य प्रतिबद्धता तथा आगामी कार्ययोजना",
      agenda_title: "10-Point National Accessibility Agenda",
      agenda_subtitle:
        "These summaries cover all ten commitments in the Pokhara Declaration. The full text is available in the Nepali PDF above.",
      action_agenda: pokharaDeclaration.actionAgenda.map((item) => ({ ...item })),
    },
    glimpses: {
      enabled: true,
      eyebrow: "Glimpses & Highlights",
      title: "Relive the Summit",
      subtitle: "Watch highlights from Pokhara with subtitles and Nepali Sign Language.",
      video: {
        enabled: true,
        url: NAS_2026_CLOSING_VIDEO_URL,
        poster: NAS_2026_VIDEO_POSTER,
        dialog_title: "Watch Summit Glimpse",
        dialog_description: "Nepal Accessibility Summit 2026 closing highlights, with subtitles and Nepali Sign Language",
        card_title: "Summit Closing Glimpse",
        card_description:
          "Highlights from two inspiring days in Pokhara, featuring voices of participants, speakers, and partners. Includes subtitles and Nepali Sign Language interpretation.",
      },
      flyer: {
        enabled: true,
        image_url: "/home/summit/nas-2026-thank-you.jpg",
        alt_text:
          "Nepal Accessibility Summit 2026 thank-you flyer: Together for an inclusive Nepal — 500+ participants from 60+ districts, 7 provinces and 10 countries.",
        card_title: "With Gratitude",
        card_description:
          "Thank you to every participant, speaker, partner, and volunteer who helped build an accessible and inclusive Nepal.",
      },
      photos_card: {
        enabled: true,
        title: "All Summit Photos",
        description_ready:
          "Browse and download high-resolution photographs from sessions, panels, cultural moments, and community gatherings across both days of the summit.",
        description_coming_soon: "We’ll share the full photo album here when it’s ready.",
        url: "",
        button_label: "Open Photo Album",
      },
    },
  }
}

export function EventPageConfigForm({
  eventId,
  initialConfig,
  onSaved,
}: EventPageConfigFormProps) {
  const [config, setConfig] = useState<EventPageConfig>(initialConfig ?? DEFAULT_EVENT_PAGE_CONFIG)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSave() {
    setIsSaving(true)
    try {
      const res = await fetch(`/api/admin/events/${eventId}/page-config`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || "Failed to save page settings")
      }
      setConfig(data.config)
      onSaved?.(data.config)
      notifications.showSuccess({ description: "Page & highlights settings saved" })
    } catch (err) {
      notifications.showError({
        description: err instanceof Error ? err.message : "Failed to save settings",
      })
    } finally {
      setIsSaving(false)
    }
  }

  function applySummitPreset() {
    setConfig((prev) => buildSummit2026Preset(prev))
    notifications.showSuccess({
      description: "Loaded Summit 2026 template — review and click Save Changes to publish",
    })
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-border bg-card p-4">
        <div>
          <h3 className="text-base font-semibold">Post-Event Highlights &amp; Outcomes</h3>
          <p className="text-xs text-muted-foreground">
            Configure post-event impact stats, core pillars, outcome declaration PDF, and highlight video or flyer.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={applySummitPreset}>
            <Sparkles className="mr-1.5 h-4 w-4 text-primary" />
            Load Summit 2026 Template
          </Button>
          <Button type="button" size="sm" onClick={handleSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
            Save Changes
          </Button>
        </div>
      </div>

      {/* 1. Impact Stats Strip */}
      <Card>
        <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4 text-primary" />
              Impact Stats Strip
            </CardTitle>
            <Switch
              checked={config.stats.enabled}
              onCheckedChange={(checked) =>
                setConfig({ ...config, stats: { ...config.stats, enabled: checked } })
              }
            />
          </div>
        </CardHeader>
        {config.stats.enabled && (
          <CardContent className="p-4 sm:p-6 space-y-3">
            {config.stats.items.map((stat, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-[120px_1fr_140px_40px] items-center">
                <Input
                  value={stat.value}
                  onChange={(e) => {
                    const items = [...config.stats.items]
                    items[idx] = { ...items[idx], value: e.target.value }
                    setConfig({ ...config, stats: { ...config.stats, items } })
                  }}
                  placeholder="500+"
                />
                <Input
                  value={stat.label}
                  onChange={(e) => {
                    const items = [...config.stats.items]
                    items[idx] = { ...items[idx], label: e.target.value }
                    setConfig({ ...config, stats: { ...config.stats, items } })
                  }}
                  placeholder="Participants"
                />
                <Select
                  value={stat.tone}
                  onValueChange={(val) => {
                    const items = [...config.stats.items]
                    items[idx] = { ...items[idx], tone: val as StatTone }
                    setConfig({ ...config, stats: { ...config.stats, items } })
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sky">Sky Blue</SelectItem>
                    <SelectItem value="sunny">Amber</SelectItem>
                    <SelectItem value="mint">Emerald</SelectItem>
                    <SelectItem value="lavender">Purple</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    const items = config.stats.items.filter((_, i) => i !== idx)
                    setConfig({ ...config, stats: { ...config.stats, items } })
                  }}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setConfig({
                  ...config,
                  stats: {
                    ...config.stats,
                    items: [...config.stats.items, { value: "", label: "", tone: "sky" }],
                  },
                })
              }
            >
              <Plus className="mr-1.5 h-4 w-4" /> Add Stat
            </Button>
          </CardContent>
        )}
      </Card>

      {/* 3. Core Pillars */}
      <Card>
        <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <ListChecks className="h-4 w-4 text-primary" />
              Core Pillars / Key Themes
            </CardTitle>
            <Switch
              checked={config.core_pillars.enabled}
              onCheckedChange={(checked) =>
                setConfig({ ...config, core_pillars: { ...config.core_pillars, enabled: checked } })
              }
            />
          </div>
        </CardHeader>
        {config.core_pillars.enabled && (
          <CardContent className="p-4 sm:p-6 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Eyebrow</Label>
                <Input
                  value={config.core_pillars.eyebrow}
                  onChange={(e) =>
                    setConfig({ ...config, core_pillars: { ...config.core_pillars, eyebrow: e.target.value } })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input
                  value={config.core_pillars.title}
                  onChange={(e) =>
                    setConfig({ ...config, core_pillars: { ...config.core_pillars, title: e.target.value } })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              {config.core_pillars.items.map((pillar, idx) => (
                <div key={idx} className="flex gap-2">
                  <Input
                    value={pillar}
                    onChange={(e) => {
                      const items = [...config.core_pillars.items]
                      items[idx] = e.target.value
                      setConfig({ ...config, core_pillars: { ...config.core_pillars, items } })
                    }}
                    placeholder={`Pillar ${idx + 1}`}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      const items = config.core_pillars.items.filter((_, i) => i !== idx)
                      setConfig({ ...config, core_pillars: { ...config.core_pillars, items } })
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setConfig({
                    ...config,
                    core_pillars: { ...config.core_pillars, items: [...config.core_pillars.items, ""] },
                  })
                }
              >
                <Plus className="mr-1.5 h-4 w-4" /> Add Pillar
              </Button>
            </div>
          </CardContent>
        )}
      </Card>

      {/* 4. Outcome Document / Declaration & Action Agenda */}
      <Card>
        <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="h-4 w-4 text-primary" />
              Outcome Document / Declaration
            </CardTitle>
            <Switch
              checked={config.declaration.enabled}
              onCheckedChange={(checked) =>
                setConfig({ ...config, declaration: { ...config.declaration, enabled: checked } })
              }
            />
          </div>
        </CardHeader>
        {config.declaration.enabled && (
          <CardContent className="p-4 sm:p-6 space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Badge Text</Label>
                <Input
                  value={config.declaration.badge_text}
                  onChange={(e) =>
                    setConfig({ ...config, declaration: { ...config.declaration, badge_text: e.target.value } })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Title</Label>
                <Input
                  value={config.declaration.title}
                  onChange={(e) =>
                    setConfig({ ...config, declaration: { ...config.declaration, title: e.target.value } })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Nepali / Secondary Title</Label>
                <Input
                  value={config.declaration.nepali_title}
                  onChange={(e) =>
                    setConfig({ ...config, declaration: { ...config.declaration, nepali_title: e.target.value } })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>PDF URL</Label>
                <Input
                  value={config.declaration.pdf_url}
                  onChange={(e) =>
                    setConfig({ ...config, declaration: { ...config.declaration, pdf_url: e.target.value } })
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Summary</Label>
              <Textarea
                rows={3}
                value={config.declaration.summary}
                onChange={(e) =>
                  setConfig({ ...config, declaration: { ...config.declaration, summary: e.target.value } })
                }
              />
            </div>
          </CardContent>
        )}
      </Card>

      {/* 5. Glimpses, Video, Flyer & Photo Album */}
      <Card>
        <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-base">
              <Video className="h-4 w-4 text-primary" />
              Glimpses, Video, Flyer &amp; Photo Album
            </CardTitle>
            <Switch
              checked={config.glimpses.enabled}
              onCheckedChange={(checked) =>
                setConfig({ ...config, glimpses: { ...config.glimpses, enabled: checked } })
              }
            />
          </div>
        </CardHeader>
        {config.glimpses.enabled && (
          <CardContent className="p-4 sm:p-6 space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Eyebrow</Label>
                <Input
                  value={config.glimpses.eyebrow}
                  onChange={(e) =>
                    setConfig({ ...config, glimpses: { ...config.glimpses, eyebrow: e.target.value } })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Section Title</Label>
                <Input
                  value={config.glimpses.title}
                  onChange={(e) =>
                    setConfig({ ...config, glimpses: { ...config.glimpses, title: e.target.value } })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Subtitle</Label>
                <Input
                  value={config.glimpses.subtitle}
                  onChange={(e) =>
                    setConfig({ ...config, glimpses: { ...config.glimpses, subtitle: e.target.value } })
                  }
                />
              </div>
            </div>

            {/* Video */}
            <div className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Highlight Video Card</p>
                <Switch
                  checked={config.glimpses.video.enabled}
                  onCheckedChange={(checked) =>
                    setConfig({
                      ...config,
                      glimpses: { ...config.glimpses, video: { ...config.glimpses.video, enabled: checked } },
                    })
                  }
                />
              </div>
              {config.glimpses.video.enabled && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    value={config.glimpses.video.url}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        glimpses: { ...config.glimpses, video: { ...config.glimpses.video, url: e.target.value } },
                      })
                    }
                    placeholder="Video URL (YouTube / MP4)"
                  />
                  <Input
                    value={config.glimpses.video.poster}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        glimpses: { ...config.glimpses, video: { ...config.glimpses.video, poster: e.target.value } },
                      })
                    }
                    placeholder="Poster image URL"
                  />
                  <Input
                    value={config.glimpses.video.card_title}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        glimpses: {
                          ...config.glimpses,
                          video: { ...config.glimpses.video, card_title: e.target.value },
                        },
                      })
                    }
                    placeholder="Card title"
                  />
                  <Input
                    value={config.glimpses.video.card_description}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        glimpses: {
                          ...config.glimpses,
                          video: { ...config.glimpses.video, card_description: e.target.value },
                        },
                      })
                    }
                    placeholder="Card description"
                  />
                </div>
              )}
            </div>

            {/* Flyer */}
            <div className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Thank-You / Highlight Flyer Card</p>
                <Switch
                  checked={config.glimpses.flyer.enabled}
                  onCheckedChange={(checked) =>
                    setConfig({
                      ...config,
                      glimpses: { ...config.glimpses, flyer: { ...config.glimpses.flyer, enabled: checked } },
                    })
                  }
                />
              </div>
              {config.glimpses.flyer.enabled && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    value={config.glimpses.flyer.image_url}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        glimpses: { ...config.glimpses, flyer: { ...config.glimpses.flyer, image_url: e.target.value } },
                      })
                    }
                    placeholder="Flyer image URL"
                  />
                  <Input
                    value={config.glimpses.flyer.card_title}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        glimpses: { ...config.glimpses, flyer: { ...config.glimpses.flyer, card_title: e.target.value } },
                      })
                    }
                    placeholder="Card title"
                  />
                  <Input
                    className="sm:col-span-2"
                    value={config.glimpses.flyer.card_description}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        glimpses: {
                          ...config.glimpses,
                          flyer: { ...config.glimpses.flyer, card_description: e.target.value },
                        },
                      })
                    }
                    placeholder="Card description"
                  />
                </div>
              )}
            </div>

            {/* External Photo Album */}
            <div className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">External Photo Album Card</p>
                <Switch
                  checked={config.glimpses.photos_card.enabled}
                  onCheckedChange={(checked) =>
                    setConfig({
                      ...config,
                      glimpses: {
                        ...config.glimpses,
                        photos_card: { ...config.glimpses.photos_card, enabled: checked },
                      },
                    })
                  }
                />
              </div>
              {config.glimpses.photos_card.enabled && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    value={config.glimpses.photos_card.title}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        glimpses: {
                          ...config.glimpses,
                          photos_card: { ...config.glimpses.photos_card, title: e.target.value },
                        },
                      })
                    }
                    placeholder="Card title (e.g., All Summit Photos)"
                  />
                  <Input
                    value={config.glimpses.photos_card.url}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        glimpses: {
                          ...config.glimpses,
                          photos_card: { ...config.glimpses.photos_card, url: e.target.value },
                        },
                      })
                    }
                    placeholder="Album URL (leave blank for Coming Soon)"
                  />
                </div>
              )}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Bottom Save Button */}
      <div className="flex justify-end">
        <Button type="button" onClick={handleSave} disabled={isSaving}>
          {isSaving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
          Save Page &amp; Highlights Settings
        </Button>
      </div>
    </div>
  )
}
