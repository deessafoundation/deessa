"use client"

import { useEffect, useState, type ReactNode } from "react"
import { DeclarationDocuments } from "./declaration-documents"
import { DeclarationVideoEditor } from "./declaration-video-editor"
import { FileUpload } from "@/components/admin/media/file-upload"
import { declarationBackground, SUMMIT_DECLARATION_SUMMARY, SUMMIT_SLUG } from "@/lib/types/event-declaration"
import { cn } from "@/lib/utils"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { notifications } from "@/lib/notifications"
import {
  type EventPageConfig,
  type StatTone,
} from "@/lib/types/event-page-config"
import { buildSummit2026Preset } from "./summit-page-preset"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Camera, CheckCircle2, ChevronDown, List, EyeOff, Globe2, Map, MapPin, RotateCcw, Users,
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
  eventSlug: string
  initialConfig: EventPageConfig
  onPendingChange?: (pending: boolean) => void
  onSaved?: (config: EventPageConfig) => void
}

const sections = [
  { id: "stats", title: "Impact stats", icon: BarChart3, hint: "Key numbers shown above the event overview." },
  { id: "core_pillars", title: "Core pillars", icon: ListChecks, hint: "The main themes listed below the event overview." },
  { id: "declaration", title: "Declaration", icon: FileText, hint: "Edit the shared banner or manage documents for each language." },
  { id: "glimpses", title: "Highlights", icon: Video, hint: "Feature a full highlight film, a short glimpse video, a flyer, or all three below the declaration." },
  { id: "album", title: "Photo album", icon: Camera, hint: "Link the event gallery to an external photo collection." },
] as const

type Section = (typeof sections)[number]["id"]
type DeclarationTab = "banner" | "formats" | "nepali_formats"

const tones = {
  sky: { name: "People", icon: Users, color: "text-sky-600" },
  sunny: { name: "Location", icon: MapPin, color: "text-amber-600" },
  mint: { name: "Map", icon: Map, color: "text-emerald-600" },
  lavender: { name: "Globe", icon: Globe2, color: "text-violet-600" },
}

function Field({ label, value, onChange, multiline, placeholder, id, required }: {
  label: string
  value: string
  onChange: (value: string) => void
  multiline?: boolean
  placeholder?: string
  id?: string
  required?: boolean
}) {
  const Control = multiline ? Textarea : Input
  return (
    <label className="block min-w-0 space-y-1.5 text-sm font-medium">
      <span>{label}{required && <span className="text-destructive"> *</span>}</span>
      <Control
        id={id}
        value={value}
        placeholder={placeholder}
        required={required}
        className="bg-background font-normal"
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

function MediaGroup({ label, enabled, onChange, children }: {
  label: string
  enabled: boolean
  onChange: (enabled: boolean) => void
  children: ReactNode
}) {
  return (
    <div className="space-y-4 border-t pt-5">
      <label className="flex items-center justify-between gap-3 text-sm font-semibold">
        {label}
        <Switch aria-label={"Show " + label} checked={enabled} onCheckedChange={onChange} />
      </label>
      {enabled && <div className="grid gap-4 @lg:grid-cols-2">{children}</div>}
    </div>
  )
}

export function EventPageConfigForm({
  eventId,
  eventSlug,
  initialConfig,
  onPendingChange,
  onSaved,
}: EventPageConfigFormProps) {
  const [config, setConfig] = useState<EventPageConfig>(initialConfig)
  const [expanded, setExpanded] = useState<string[]>(() => sections
    .filter(({ id }) => id === "album" ? initialConfig.glimpses.photos_card.enabled : initialConfig[id].enabled)
    .map(({ id }) => id)
  )
  const [documentTab, setDocumentTab] = useState<DeclarationTab>("banner")
  const [confirmation, setConfirmation] = useState<"template" | "discard" | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const busy = isSaving || isUploading
  const dirty = JSON.stringify(config) !== JSON.stringify(initialConfig)
  const { stats, declaration, core_pillars: pillars, glimpses } = config
  const { featured_video: featuredVideo, video, flyer, photos_card: album } = glimpses
  const groups = { stats, declaration, core_pillars: pillars, glimpses, album }
  const countFormats = (formats: typeof declaration.formats) =>
    formats.files.length + Number(Boolean(formats.online_url.trim()))
  const english = countFormats(declaration.formats)
  const nepali = countFormats(declaration.nepali_formats)
  const summaries = {
    stats: stats.items.length + (stats.items.length === 1 ? " statistic" : " statistics"),
    core_pillars: pillars.items.length + (pillars.items.length === 1 ? " theme" : " themes"),
    declaration: [
      english + " English",
      nepali + " Nepali",
      declaration.show_sign_language && "Sign video",
    ].filter(Boolean).join(" · "),
    glimpses: [
      featuredVideo.enabled && "Full video",
      video.enabled && (featuredVideo.enabled ? "Short video" : "Video"),
      flyer.enabled && "Flyer",
    ].filter(Boolean).join(" + ") || "No media selected",
    album: album.url ? "External link" : "No link added",
  }

  useEffect(() => {
    onPendingChange?.(dirty || busy)
    if (!dirty && !busy) return
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty, busy, onPendingChange])

  function update<K extends Exclude<Section, "album">>(key: K, patch: Partial<EventPageConfig[K]>) {
    setConfig((prev) => ({ ...prev, [key]: { ...prev[key], ...patch } }))
  }

  function updateAlbum(patch: Partial<typeof album>) {
    update("glimpses", { photos_card: { ...album, ...patch } })
  }

  function updateFeaturedVideo(patch: Partial<typeof featuredVideo>) {
    update("glimpses", { featured_video: { ...featuredVideo, ...patch } })
  }

  function updateVideo(patch: Partial<typeof video>) {
    update("glimpses", { video: { ...video, ...patch } })
  }

  function updateFlyer(patch: Partial<typeof flyer>) {
    update("glimpses", { flyer: { ...flyer, ...patch } })
  }

  function revealSection(id: Section) {
    setExpanded((open) => open.includes(id) ? open : [...open, id])
    requestAnimationFrame(() => {
      const trigger = document.getElementById("edit-" + id)?.querySelector("button")
      trigger?.focus({ preventScroll: true })
      trigger?.scrollIntoView({ block: "start" })
    })
  }

  async function handleSave() {
    if (busy || !dirty) return
    if (declaration.enabled && !declaration.title.trim()) {
      revealSection("declaration")
      setDocumentTab("banner")
      requestAnimationFrame(() => document.getElementById("declaration-title")?.focus())
      notifications.showError({ description: "Add a declaration title before saving." })
      return
    }
    setIsSaving(true)
    try {
      const res = await fetch(`/api/admin/events/${eventId}/page-config`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Failed to save page settings")
      setConfig(data.config)
      onSaved?.(data.config)
      notifications.showSuccess({ description: "Page and highlight settings saved." })
    } catch (err) {
      notifications.showError({ description: err instanceof Error ? err.message : "Failed to save settings" })
    } finally {
      setIsSaving(false)
    }
  }

  const editors: Record<Section, ReactNode> = {
    stats: (
      <div className="space-y-3">
        <div className="hidden grid-cols-[7rem_minmax(0,1fr)_9rem_2.25rem] gap-3 text-xs font-semibold text-muted-foreground @lg:grid">
          <span>Value</span><span>Label</span><span>Icon &amp; color</span>
        </div>
        {stats.items.map((stat, index) => {
          function editStat(patch: Partial<typeof stat>) {
            update("stats", { items: stats.items.map((item, i) => i === index ? { ...item, ...patch } : item) })
          }
          return (
            <div key={index} className="grid grid-cols-[minmax(0,1fr)_2.25rem] items-center gap-2 rounded-lg border p-3 @lg:grid-cols-[7rem_minmax(0,1fr)_9rem_2.25rem] @lg:gap-3 @lg:border-0 @lg:p-0">
              <label className="min-w-0">
                <span className="mb-1 block text-xs @lg:sr-only">Value</span>
                <Input value={stat.value} onChange={(e) => editStat({ value: e.target.value })} placeholder="500+" />
              </label>
              <label className="col-span-2 min-w-0 @lg:col-auto">
                <span className="mb-1 block text-xs @lg:sr-only">Label</span>
                <Input value={stat.label} onChange={(e) => editStat({ label: e.target.value })} placeholder="Participants" />
              </label>
              <Select disabled={isSaving} value={stat.tone} onValueChange={(tone) => editStat({ tone: tone as StatTone })}>
                <SelectTrigger aria-label={"Icon and color for statistic " + (index + 1)} className="col-span-2 w-full @lg:col-auto">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(tones).map(([tone, { icon: Icon, name, color }]) => (
                    <SelectItem key={tone} value={tone}><Icon className={cn("size-4", color)} /> {name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" variant="ghost" size="icon" aria-label={"Remove statistic " + (index + 1)}
                className="col-start-2 row-start-1 self-end text-muted-foreground hover:text-destructive @lg:col-auto @lg:row-auto"
                onClick={() => update("stats", { items: stats.items.filter((_, i) => i !== index) })}>
                <Trash2 />
              </Button>
            </div>
          )
        })}
        <Button type="button" variant="outline" size="sm"
          onClick={() => update("stats", { items: [...stats.items, { value: "", label: "", tone: "sky" }] })}>
          <Plus /> Add statistic
        </Button>
      </div>
    ),
    core_pillars: (
      <>
        <div className="grid gap-4 @lg:grid-cols-2">
          <Field label="Label above heading" value={pillars.eyebrow} onChange={(eyebrow) => update("core_pillars", { eyebrow })} />
          <Field label="Section heading" value={pillars.title} onChange={(title) => update("core_pillars", { title })} />
        </div>
        <div className="space-y-3">
          <h4 className="text-sm font-semibold">Themes in display order</h4>
          {pillars.items.map((pillar, index) => (
            <div key={index} className="flex items-center gap-2">
              <span className="w-7 shrink-0 text-center text-sm font-semibold text-muted-foreground">{index + 1}</span>
              <Input aria-label={"Theme " + (index + 1)} value={pillar} placeholder="Theme name"
                onChange={(e) => update("core_pillars", { items: pillars.items.map((item, i) => i === index ? e.target.value : item) })} />
              <Button type="button" variant="ghost" size="icon" aria-label={"Remove theme " + (index + 1)}
                className="text-muted-foreground hover:text-destructive"
                onClick={() => update("core_pillars", { items: pillars.items.filter((_, i) => i !== index) })}>
                <Trash2 />
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => update("core_pillars", { items: [...pillars.items, ""] })}>
            <Plus /> Add theme
          </Button>
        </div>
      </>
    ),
    declaration: (
      <Tabs value={documentTab} onValueChange={(tab) => setDocumentTab(tab as DeclarationTab)} className="gap-5">
        <TabsList className="grid h-auto w-full grid-cols-3 gap-1" aria-label="Declaration settings">
          <TabsTrigger className="h-auto min-h-9 whitespace-normal" disabled={busy} value="banner">Banner &amp; PDF</TabsTrigger>
          <TabsTrigger className="h-auto min-h-9 flex-wrap whitespace-normal" disabled={busy} value="formats">
            English <span className="rounded bg-sky-100 px-1.5 text-xs text-sky-800">{english}</span>
          </TabsTrigger>
          <TabsTrigger className="h-auto min-h-9 flex-wrap whitespace-normal" disabled={busy} value="nepali_formats">
            <span lang="ne">नेपाली</span> <span className="rounded bg-sky-100 px-1.5 text-xs text-sky-800">{nepali}</span>
          </TabsTrigger>
        </TabsList>
        {(["banner", "formats", "nepali_formats"] as const).map((tab) => (
          <TabsContent key={tab} value={tab} className="min-w-0 space-y-5">
            {tab === "banner" && (
              <>
                <div className="grid gap-4 @lg:grid-cols-2">
                  <Field label="Declaration title" id="declaration-title" value={declaration.title} required
                    onChange={(title) => update("declaration", { title })} />
                  <Field label="Nepali title" value={declaration.nepali_title}
                    onChange={(nepali_title) => update("declaration", { nepali_title })} />
                </div>
                <Field label="Badge above the title" value={declaration.badge_text}
                  onChange={(badge_text) => update("declaration", { badge_text })} />
                <Field label="Summary" multiline value={declaration.summary}
                  placeholder={eventSlug === SUMMIT_SLUG ? SUMMIT_DECLARATION_SUMMARY : undefined}
                  onChange={(summary) => update("declaration", { summary })} />
                <div className="space-y-4">
                  <label className="flex items-center justify-between gap-4 text-sm font-semibold">
                    <span>
                      Show sign language video
                      {eventSlug === SUMMIT_SLUG && (
                        <span className="block text-xs font-normal text-muted-foreground">
                          Also controls the homepage link to this video.
                        </span>
                      )}
                    </span>
                    <Switch checked={declaration.show_sign_language} disabled={busy}
                      onCheckedChange={(show_sign_language) => update("declaration", { show_sign_language })} />
                  </label>
                  {declaration.show_sign_language && (
                    <DeclarationVideoEditor
                      eventSlug={eventSlug}
                      value={declaration.sign_language_video}
                      disabled={busy}
                      onChange={(patch) =>
                        update("declaration", {
                          sign_language_video: {
                            ...declaration.sign_language_video,
                            ...patch,
                          },
                        })
                      }
                    />
                  )}
                </div>
                <details className="group rounded-lg border">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-3 text-sm font-semibold">
                    Banner background
                    <span className="ml-auto text-xs font-normal text-muted-foreground">
                      {declaration.background_url ? "Custom image" : declarationBackground(eventSlug, declaration) ? "Pokhara image" : "Plain blue"}
                    </span>
                    <ChevronDown className="size-4 shrink-0 group-open:rotate-180" />
                  </summary>
                  <div className="space-y-2 border-t p-3">
                    <FileUpload
                      key={initialConfig.declaration.background_url ?? "default"}
                      bucket="event-images" label="Background image"
                      accept="image/jpeg,image/png,image/webp" fileTypesLabel="JPG, PNG, or WebP"
                      currentUrl={declarationBackground(eventSlug, declaration)} allowUrl={false}
                      disabled={busy} onBusyChange={setIsUploading}
                      onUpload={(background_url) => update("declaration", { background_url, hide_background: !background_url })}
                    />
                    <p className="text-xs text-muted-foreground">Choose a wide image with the subject on the right. Remove it for a plain blue banner.</p>
                    {declarationBackground(eventSlug) && (declaration.background_url || declaration.hide_background) && (
                      <Button type="button" size="sm" variant="outline" disabled={busy}
                        onClick={() => update("declaration", { background_url: null, hide_background: false })}>
                        Restore Pokhara background
                      </Button>
                    )}
                  </div>
                </details>
              </>
            )}
            <DeclarationDocuments eventId={eventId} declaration={declaration} tab={tab} disabled={busy}
              onUploading={setIsUploading} onChange={(patch) => update("declaration", patch)} />
          </TabsContent>
        ))}
      </Tabs>
    ),
    glimpses: (
      <>
        <div className="grid gap-4 @lg:grid-cols-2">
          <Field label="Label above heading" value={glimpses.eyebrow} onChange={(eyebrow) => update("glimpses", { eyebrow })} />
          <Field label="Section heading" value={glimpses.title} onChange={(title) => update("glimpses", { title })} />
        </div>
        <Field label="Introduction" multiline value={glimpses.subtitle} onChange={(subtitle) => update("glimpses", { subtitle })} />
        <MediaGroup label="Full highlight video (featured)" enabled={featuredVideo.enabled} onChange={(enabled) => updateFeaturedVideo({ enabled })}>
          <Field label="Video URL" placeholder="YouTube or Google Drive link (recommended for long videos)" value={featuredVideo.url} onChange={(url) => updateFeaturedVideo({ url })} />
          <Field label="Poster image URL" placeholder="/events/accessibility-summit/nas-2026-highlight-long-poster.jpg" value={featuredVideo.poster} onChange={(poster) => updateFeaturedVideo({ poster })} />
          <Field label="Badge label (optional)" placeholder="Full Highlight · 9 min · SLI & Subtitles" value={featuredVideo.badge || ""} onChange={(badge) => updateFeaturedVideo({ badge })} />
          <Field label="Card title" value={featuredVideo.card_title} onChange={(card_title) => updateFeaturedVideo({ card_title })} />
          <Field label="Video player title" value={featuredVideo.dialog_title} onChange={(dialog_title) => updateFeaturedVideo({ dialog_title })} />
          <Field label="Card description" multiline value={featuredVideo.card_description} onChange={(card_description) => updateFeaturedVideo({ card_description })} />
          <Field label="Video player description" multiline value={featuredVideo.dialog_description} onChange={(dialog_description) => updateFeaturedVideo({ dialog_description })} />
        </MediaGroup>
        <MediaGroup label="Highlight video" enabled={video.enabled} onChange={(enabled) => updateVideo({ enabled })}>
          <Field label="Video URL" placeholder="YouTube or MP4 link" value={video.url} onChange={(url) => updateVideo({ url })} />
          <Field label="Poster image URL" value={video.poster} onChange={(poster) => updateVideo({ poster })} />
          <Field label="Badge label (optional)" placeholder="e.g., Highlights · 3 min" value={video.badge || ""} onChange={(badge) => updateVideo({ badge })} />
          <Field label="Card title" value={video.card_title} onChange={(card_title) => updateVideo({ card_title })} />
          <Field label="Video player title" value={video.dialog_title} onChange={(dialog_title) => updateVideo({ dialog_title })} />
          <Field label="Card description" multiline value={video.card_description} onChange={(card_description) => updateVideo({ card_description })} />
          <Field label="Video player description" multiline value={video.dialog_description} onChange={(dialog_description) => updateVideo({ dialog_description })} />
        </MediaGroup>
        <MediaGroup label="Event flyer" enabled={flyer.enabled} onChange={(enabled) => updateFlyer({ enabled })}>
          <Field label="Flyer image URL" value={flyer.image_url} onChange={(image_url) => updateFlyer({ image_url })} />
          <Field label="Card title" value={flyer.card_title} onChange={(card_title) => updateFlyer({ card_title })} />
          <Field label="Alternative text" multiline value={flyer.alt_text} onChange={(alt_text) => updateFlyer({ alt_text })} />
          <Field label="Card description" multiline value={flyer.card_description} onChange={(card_description) => updateFlyer({ card_description })} />
        </MediaGroup>
      </>
    ),
    album: (
      <>
        <Field label="Album URL" placeholder="Paste a shareable link" value={album.url} onChange={(url) => updateAlbum({ url })} />
        <div className="grid gap-4 @lg:grid-cols-2">
          <Field label="Album name" value={album.title} onChange={(title) => updateAlbum({ title })} />
          <Field label="Button label" placeholder="See All Photos" value={album.button_label}
            onChange={(button_label) => updateAlbum({ button_label })} />
        </div>
        <div className="grid gap-4 @lg:grid-cols-2">
          <Field label="Description when ready" multiline placeholder="Browse and download high-resolution photographs from the event."
            value={album.description_ready} onChange={(description_ready) => updateAlbum({ description_ready })} />
          <Field label="Description when coming soon" multiline placeholder="We’ll share the full photo album here when it’s ready."
            value={album.description_coming_soon} onChange={(description_coming_soon) => updateAlbum({ description_coming_soon })} />
        </div>
        <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
          {config.show_gallery_section
            ? "Visitors can open the album from the gallery. Use a link that works without signing in."
            : "The gallery is hidden. Turn it on in the Media tab to show the album link."}
        </p>
      </>
    ),
  }

  return (
    <div className="@container/editor min-w-0 space-y-4">
      <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3 shadow-sm @lg/editor:px-5">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold tracking-tight @lg/editor:text-base">Page &amp; highlights</h2>
          <p role="status" className={cn("flex items-center gap-1.5 text-xs", dirty ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : dirty
              ? <span className="size-2 rounded-full bg-amber-500" />
              : <CheckCircle2 className="size-3.5 text-emerald-600" />}
            {isUploading ? "Uploading…" : isSaving ? "Saving…" : dirty ? "Unsaved changes" : "All changes saved"}
          </p>
        </div>
        <div className="flex items-center gap-1.5 @lg/editor:gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" aria-label="Jump to section" className="px-2.5" disabled={busy}>
                <List /><span className="hidden @lg/editor:inline">Jump to</span><ChevronDown className="hidden size-3.5 @lg/editor:block" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuLabel>Page sections</DropdownMenuLabel>
              {sections.map(({ id, title, icon: Icon }) => (
                <DropdownMenuItem key={id} onSelect={() => revealSection(id)}>
                  <Icon /> {title}
                  {!groups[id].enabled && <span className="ml-auto text-xs text-muted-foreground">Hidden</span>}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setExpanded(expanded.length ? [] : sections.map(({ id }) => id))}>
                {expanded.length ? "Collapse all sections" : "Expand all sections"}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setConfirmation("template")}><Sparkles /> Load Summit 2026 template</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {dirty && (
            <Button type="button" variant="ghost" aria-label="Discard changes" className="px-2" disabled={busy} onClick={() => setConfirmation("discard")}>
              <RotateCcw /><span className="hidden @lg/editor:inline">Discard</span>
            </Button>
          )}
          <Button type="button" onClick={handleSave} disabled={!dirty || busy} aria-label="Save changes"
            className="bg-sky-700 text-white hover:bg-sky-800">
            <Save className="hidden @sm/editor:block" /><span>Save<span className="hidden @lg/editor:inline"> changes</span></span>
          </Button>
        </div>
      </div>

      <Accordion type="multiple" value={expanded} onValueChange={setExpanded} className="space-y-4">
        {sections.map(({ id, title, icon: Icon, hint }) => {
          const visible = groups[id].enabled
          return (
            <AccordionItem key={id} id={"edit-" + id} value={id}
              className="@container rounded-xl border bg-card shadow-xs last:border-b">
              <div className="flex items-center gap-3 px-3 @lg:px-5 [&>h3]:min-w-0 [&>h3]:flex-1">
                <AccordionTrigger disabled={busy}
                  className="min-w-0 scroll-mt-40 items-center gap-2 py-4 hover:text-sky-700 hover:no-underline dark:hover:text-sky-300">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                    <Icon className="size-[1.125rem]" />
                  </span>
                  <span className="min-w-0 flex-1 @lg:pl-1.5">
                    <span className="block text-sm font-semibold tracking-tight @lg:text-base">{title}</span>
                    <span className="mt-0.5 hidden text-xs font-normal text-muted-foreground @lg:block">{hint}</span>
                  </span>
                  <span className="mr-3 hidden text-xs font-normal text-muted-foreground @2xl:block">{summaries[id]}</span>
                </AccordionTrigger>
                <label className="flex shrink-0 items-center gap-2 border-l pl-3 text-xs font-medium @lg:pl-5">
                  <span className="hidden @sm:inline">{visible ? "Shown" : "Hidden"}</span>
                  <Switch checked={visible} disabled={busy} aria-label={"Show " + title}
                    onCheckedChange={(enabled) => {
                      if (id === "album") updateAlbum({ enabled })
                      else update(id, { enabled })
                      if (enabled && !expanded.includes(id)) setExpanded([...expanded, id])
                    }} />
                </label>
              </div>
              <AccordionContent className="border-t p-4 @lg:p-5">
                <fieldset disabled={isSaving} className="min-w-0 space-y-4">
                  {!visible && (
                    <p className="flex items-start gap-2 rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                      <EyeOff className="mt-0.5 size-4 shrink-0" /> This section is hidden. You can still edit and save its content.
                    </p>
                  )}
                  {editors[id]}
                </fieldset>
              </AccordionContent>
            </AccordionItem>
          )
        })}
      </Accordion>

      <AlertDialog open={Boolean(confirmation)} onOpenChange={(open) => { if (!open) setConfirmation(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmation === "template" ? "Load the Summit 2026 template?" : "Discard unsaved changes?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmation === "template"
                ? "This replaces the page layout, visibility settings, highlights and album link in your draft. Uploaded declaration files are kept. Review the draft before saving."
                : "All sections in Page & highlights will return to their last saved values. Uploaded files will stay in storage."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => setConfig(confirmation === "template" ? buildSummit2026Preset(config) : initialConfig)}>
              {confirmation === "template" ? "Load template" : "Discard changes"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
