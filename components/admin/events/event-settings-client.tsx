"use client"

import { memo, useCallback, useState, useEffect, useRef } from "react"
import dynamic from "next/dynamic"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Users,
  CheckCircle,
  Clock,
  DollarSign,
  FileText,
  CreditCard,
  MapPin,
  Eye,
  ExternalLink,
  Loader2,
  ImageIcon,
  LayoutList,
  FormInput,
  Mail,
  Pause,
  Archive,
  RotateCcw,
  Trash2,
  Copy,
  AlertTriangle,
  Megaphone,
  ToggleLeft,
  ToggleRight,
  ClipboardList,
  LayoutTemplate,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import {
  EventPageConfigProvider,
  useOptionalEventPageConfig,
} from "./event-page-config-context"
import {
  PricingVisibilityControls,
  RegistrationFormSourceControls,
  SectionVisibilitySwitch,
} from "./event-config-inline-controls"

const TabLoadingFallback = () => (
  <div className="space-y-4 animate-pulse">
    <div className="h-24 w-full rounded-xl bg-muted/70" />
    <div className="h-48 w-full rounded-xl bg-muted/50" />
  </div>
)

const loadEventDetailsForm = () => import("./event-details-form")
const loadEventMediaForm = () => import("./event-media-form")
const loadEventLocationForm = () => import("./event-location-form")
const loadAgendaEditor = () => import("./agenda-editor")
const loadPricingEditor = () => import("./pricing-editor")
const loadEventFormBuilder = () => import("./event-form-builder")
const loadEmailTemplateEditor = () => import("./email-template-editor")
const loadPartnersEditor = () => import("./partners-editor")
const loadEventPageConfigForm = () => import("./event-page-config-form")

const tabPrefetchers: Record<string, () => Promise<unknown>> = {
  details: loadEventDetailsForm,
  media: loadEventMediaForm,
  location: loadEventLocationForm,
  agenda: loadAgendaEditor,
  pricing: loadPricingEditor,
  "form-builder": loadEventFormBuilder,
  "email-templates": loadEmailTemplateEditor,
  partners: loadPartnersEditor,
  "page-config": loadEventPageConfigForm,
}

const EventDetailsForm = dynamic(
  () => loadEventDetailsForm().then((m) => m.EventDetailsForm),
  { ssr: false, loading: TabLoadingFallback }
)
const EventMediaForm = dynamic(
  () => loadEventMediaForm().then((m) => m.EventMediaForm),
  { ssr: false, loading: TabLoadingFallback }
)
const EventLocationForm = dynamic(
  () => loadEventLocationForm().then((m) => m.EventLocationForm),
  { ssr: false, loading: TabLoadingFallback }
)
const AgendaEditor = dynamic(
  () => loadAgendaEditor().then((m) => m.AgendaEditor),
  { ssr: false, loading: TabLoadingFallback }
)
const PricingEditor = dynamic(
  () => loadPricingEditor().then((m) => m.PricingEditor),
  { ssr: false, loading: TabLoadingFallback }
)
const EventFormBuilder = dynamic(
  () => loadEventFormBuilder().then((m) => m.EventFormBuilder),
  { ssr: false, loading: TabLoadingFallback }
)
const EmailTemplateEditor = dynamic(
  () => loadEmailTemplateEditor().then((m) => m.EmailTemplateEditor),
  { ssr: false, loading: TabLoadingFallback }
)
const PartnersEditor = dynamic(
  () => loadPartnersEditor().then((m) => m.PartnersEditor),
  { ssr: false, loading: TabLoadingFallback }
)
const EventPageConfigForm = dynamic(
  () => loadEventPageConfigForm().then((m) => m.EventPageConfigForm),
  { ssr: false, loading: TabLoadingFallback }
)

const EventStatsStrip = memo(function EventStatsStrip({
  eventId,
  stats,
}: {
  eventId: string
  stats: SettingsData["stats"]
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
      <Link href={`/admin/events/${eventId}`} className="block group">
        <Card className="h-full border-border shadow-xs hover:border-primary/50 transition-all cursor-pointer">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <div className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-lg shrink-0 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                <Users className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-lg sm:text-2xl font-bold text-foreground">{stats.total}</p>
                <p className="text-[11px] sm:text-xs text-muted-foreground truncate group-hover:text-primary transition-colors">
                  Registrations &rarr;
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>

      <Card className="border-border shadow-xs">
        <CardContent className="p-3 sm:p-4">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg shrink-0">
              <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-lg sm:text-2xl font-bold text-foreground">{stats.confirmed}</p>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">Confirmed</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border shadow-xs">
        <CardContent className="p-3 sm:p-4">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-lg shrink-0">
              <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-lg sm:text-2xl font-bold text-foreground">{stats.pending}</p>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">Pending</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border shadow-xs">
        <CardContent className="p-3 sm:p-4">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2 bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-lg shrink-0">
              <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-bold text-foreground truncate">
                {stats.formVersion > 0 ? `v${stats.formVersion}` : "None"}
              </p>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
                Form ({stats.formStatus})
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border shadow-xs">
        <CardContent className="p-3 sm:p-4">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2 bg-orange-500/10 text-orange-600 dark:text-orange-400 rounded-lg shrink-0">
              <CreditCard className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-lg sm:text-2xl font-bold text-foreground">{stats.ticketTypes}</p>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
                {stats.isFree ? "Free Event" : "Ticket Types"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-border shadow-xs">
        <CardContent className="p-3 sm:p-4">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="p-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg shrink-0">
              <DollarSign className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0 flex-1">
              {!stats.isFree && (
                <span className="block text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider leading-none mb-0.5">
                  NPR
                </span>
              )}
              <p
                className="text-lg sm:text-2xl font-bold text-foreground truncate leading-tight"
                title={stats.isFree ? "Free" : `NPR ${stats.revenue.toLocaleString()}`}
              >
                {stats.isFree ? "Free" : stats.revenue.toLocaleString()}
              </p>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">Revenue</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
})

const EventSettingsTabBar = memo(function EventSettingsTabBar({
  activeTab,
  activeTabButton,
  onTabChange,
  onPrefetchTab,
}: {
  activeTab: string
  activeTabButton: React.RefObject<HTMLButtonElement | null>
  onTabChange: (tabId: string) => void
  onPrefetchTab: (tabId: string) => void
}) {
  return (
    <Card className="border-border py-0 shadow-xs">
      <CardContent className="p-2 sm:p-4">
        <div className="relative">
          <div className="flex gap-1.5 rounded-xl bg-muted p-1 overflow-x-auto scrollbar-none snap-x touch-pan-x">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                ref={activeTab === tab.id ? activeTabButton : undefined}
                aria-current={activeTab === tab.id ? "page" : undefined}
                onMouseEnter={() => onPrefetchTab(tab.id)}
                onFocus={() => onPrefetchTab(tab.id)}
                onClick={() => onTabChange(tab.id)}
                className={cn(
                  "flex shrink-0 items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-all whitespace-nowrap snap-start",
                  activeTab === tab.id
                    ? "bg-primary text-primary-foreground shadow-md font-semibold"
                    : "text-muted-foreground hover:bg-primary/10 hover:text-primary"
                )}
              >
                <tab.icon className="h-4 w-4 shrink-0" />
                {tab.label}
              </button>
            ))}
          </div>
          {/* Subtle mobile right-edge fade indicator */}
          <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-card via-card/50 to-transparent sm:hidden rounded-r-xl" />
        </div>
      </CardContent>
    </Card>
  )
})

function PageConfigTabContent({
  eventId,
  eventSlug,
  onPendingChange,
}: {
  eventId: string
  eventSlug: string
  onPendingChange: (pending: boolean) => void
}) {
  const shared = useOptionalEventPageConfig()
  if (!shared) return null

  if (shared.failed) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
        Couldn’t load page settings.
        <Button variant="outline" size="sm" onClick={shared.retry}>Try again</Button>
      </div>
    )
  }

  if (shared.loading || !shared.config) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-24 w-full rounded-lg bg-muted" />
        <div className="h-48 w-full rounded-lg bg-muted" />
      </div>
    )
  }

  return (
    <EventPageConfigForm
      eventId={eventId}
      eventSlug={eventSlug}
      initialConfig={shared.config}
      onPendingChange={onPendingChange}
      onSaved={shared.setConfigData}
    />
  )
}
import {
  setEventStatus,
  deleteEvent,
  duplicateEvent,
} from "@/lib/actions/events-module/event-crud"
import { notifications } from "@/lib/notifications"
import type {
  EventModuleEvent,
  EventTicketType,
  EventAgendaItem,
  EventEmailTemplate,
  EventStatus,
} from "@/lib/types/events-module"
import type { FormSchema } from "@/lib/types/event-form-schema"
import type { EventPageConfig } from "@/lib/types/event-page-config"
import type { PartnerCategory, Partner, ContextPartnerDetailed } from "@/lib/types/partners"

interface SettingsData {
  event: EventModuleEvent
  stats: {
    total: number
    confirmed: number
    pending: number
    cancelled: number
    revenue: number
    formStatus: string
    formVersion: number
    ticketTypes: number
    isFree: boolean
  }
  ticketTypes: EventTicketType[]
}

const statusColors: Record<string, string> = {
  draft: "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-slate-300 font-semibold border-0",
  published: "bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-300 font-semibold border-0",
  disabled: "bg-yellow-100 text-yellow-800 dark:bg-yellow-950/60 dark:text-yellow-300 font-semibold border-0",
  archived: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300 font-semibold border-0",
}

const statusLabels: Record<EventStatus, string> = {
  draft: "Draft",
  published: "Published",
  disabled: "Disabled",
  archived: "Archived",
}

const tabs = [
  { label: "Details", id: "details", icon: FileText },
  { label: "Media", id: "media", icon: ImageIcon },
  { label: "Location", id: "location", icon: MapPin },
  { label: "Agenda", id: "agenda", icon: LayoutList },
  { label: "Tickets & Pricing", id: "pricing", icon: CreditCard },
  { label: "Registration Form", id: "form-builder", icon: FormInput },
  { label: "Email Templates", id: "email-templates", icon: Mail },
  { label: "Partners", id: "partners", icon: Users },
  { label: "Page & Highlights", id: "page-config", icon: LayoutTemplate },
  { label: "Promote", id: "promote", icon: Megaphone },
]

const VALID_TABS = tabs.map((t) => t.id)

interface EventSettingsClientProps {
  eventId: string
  initialData?: SettingsData
  initialPageConfig?: EventPageConfig
}

export function EventSettingsClient({
  eventId,
  initialData,
  initialPageConfig,
}: EventSettingsClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const tabParam = searchParams.get("tab")
  const [data, setData] = useState<SettingsData | null>(initialData ?? null)
  const [loading, setLoading] = useState(!initialData)
  const [activeTab, setActiveTab] = useState(
    tabParam && VALID_TABS.includes(tabParam) ? tabParam : "details"
  )

  // Synchronize tab state with browser forward/back navigation
  useEffect(() => {
    const handlePopState = () => {
      const p = new URLSearchParams(window.location.search).get("tab")
      if (p && VALID_TABS.includes(p)) {
        setActiveTab(p)
      } else {
        setActiveTab("details")
      }
    }
    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [])

  const activeTabButton = useRef<HTMLButtonElement>(null)
  const [pagePending, setPagePending] = useState(false)
  useEffect(() => {
    const button = activeTabButton.current
    const list = button?.parentElement
    if (!button || !list) return
    function revealActiveTab() {
      const tabRect = button!.getBoundingClientRect()
      const listRect = list!.getBoundingClientRect()
      if (tabRect.left < listRect.left || tabRect.right > listRect.right - 20) {
        list!.scrollLeft += tabRect.left - listRect.left - (listRect.width - tabRect.width) / 2
      }
    }
    const observer = new ResizeObserver(revealActiveTab)
    observer.observe(list)
    return () => observer.disconnect()
  }, [activeTab, loading])

  const handlePrefetchTab = useCallback((tabId: string) => {
    const loader = tabPrefetchers[tabId]
    if (loader) {
      void loader()
    }
  }, [])

  const handleTabChange = useCallback((newTab: string) => {
    if (newTab === activeTab) return
    if (activeTab === "page-config" && pagePending &&
        !window.confirm("Leave Page & highlights and discard unsaved changes?")) return
    setActiveTab(newTab)
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href)
      if (newTab === "details") {
        url.searchParams.delete("tab")
      } else {
        url.searchParams.set("tab", newTab)
      }
      window.history.replaceState(null, "", url.toString())
    }
  }, [activeTab, pagePending])
  const [isLoading, setIsLoading] = useState<string | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [duplicateDialogOpen, setDuplicateDialogOpen] = useState(false)
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false)
  const [agendaItems, setAgendaItems] = useState<EventAgendaItem[]>([])
  const [pricingItems, setPricingItems] = useState<EventTicketType[]>([])
  const [emailTemplates, setEmailTemplates] = useState<EventEmailTemplate[]>([])
  const [emailTemplatesVersion, setEmailTemplatesVersion] = useState(0)
  const emailTemplatesFetchedVersion = useRef(-1)
  const [formSchema, setFormSchema] = useState<FormSchema | null>(null)
  const [, setFormSchemaVersion] = useState(0)
  const [fetchedTabs, setFetchedTabs] = useState<Set<string>>(new Set())
  const [formSchemaLoaded, setFormSchemaLoaded] = useState(false)
  const [registerConfig, setRegisterConfig] = useState<{
    enabled: boolean
    label: string
    href: string
    eventId: string | null
    eventTitle: string | null
  } | null>(null)
  const [registerConfigSaving, setRegisterConfigSaving] = useState(false)
  const [partnersData, setPartnersData] = useState<{
    categories: PartnerCategory[]
    availablePartners: Partner[]
    linkedPartners: ContextPartnerDetailed[]
  } | null>(null)

  useEffect(() => {
    if (initialData) {
      setData(initialData)
      setLoading(false)
      return
    }
    async function fetchData() {
      try {
        const res = await fetch(`/api/admin/events/${eventId}/settings`)
        const json = await res.json()
        if (json.error) {
          notifications.showError({ description: json.error })
          return
        }
        setData(json)
      } catch {
        notifications.showError({ description: "Failed to load event settings" })
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [eventId, initialData])

  // Lazy-fetch form schema ONLY when the Registration Form tab is opened
  useEffect(() => {
    if (!data || activeTab !== "form-builder" || formSchemaLoaded) return

    fetch(`/api/admin/events/${eventId}/form-schema`)
      .then((r) => r.json())
      .then((json) => {
        if (json.schema) {
          setFormSchema(json.schema)
        } else {
          // No schema exists, use default
          setFormSchema({
            version: 1,
            steps: [
              {
                id: "personal",
                label: "Personal Details",
                description: "Please provide your contact information",
                order: 0,
                fields: [
                  {
                    id: "full_name",
                    type: "text",
                    label: "Full Name",
                    required: true,
                    storage: "core",
                    order: 0,
                  },
                  {
                    id: "email",
                    type: "email",
                    label: "Email Address",
                    required: true,
                    storage: "core",
                    order: 1,
                  },
                  {
                    id: "phone",
                    type: "tel",
                    label: "Phone Number",
                    required: false,
                    storage: "core",
                    order: 2,
                  },
                ],
              },
            ],
            metadata: {
              createdBy: "system",
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          })
        }
        setFormSchemaLoaded(true)
      })
      .catch(() => {
        // On error, still set loaded to true with default schema
        setFormSchemaLoaded(true)
      })
  }, [eventId, data, activeTab, formSchemaLoaded])

  useEffect(() => {
    if (!data) return
    if (activeTab === "agenda" && !fetchedTabs.has("agenda")) {
      fetch(`/api/admin/events/${eventId}/agenda`)
        .then((r) => r.json())
        .then((json) => {
          setAgendaItems(json.items || [])
          setFetchedTabs((prev) => new Set(prev).add("agenda"))
        })
        .catch(() => {})
    }
    if (activeTab === "pricing" && !fetchedTabs.has("pricing")) {
      fetch(`/api/admin/events/${eventId}/pricing`)
        .then((r) => r.json())
        .then((json) => {
          setPricingItems(json.ticketTypes || [])
          setFetchedTabs((prev) => new Set(prev).add("pricing"))
        })
        .catch(() => {})
    }
    if (
      activeTab === "email-templates" &&
      emailTemplatesFetchedVersion.current !== emailTemplatesVersion
    ) {
      emailTemplatesFetchedVersion.current = emailTemplatesVersion
      fetch(`/api/admin/events/${eventId}/email-templates`)
        .then((r) => r.json())
        .then((json) => {
          setEmailTemplates(json.templates || [])
          setFetchedTabs((prev) => new Set(prev).add("email-templates"))
        })
        .catch(() => {
          emailTemplatesFetchedVersion.current = -1
        })
    }
    if (activeTab === "promote" && !fetchedTabs.has("promote")) {
      fetch(`/api/admin/events/${eventId}/register-button`)
        .then((r) => r.json())
        .then((json) => {
          setRegisterConfig(json.config || { enabled: false, label: "Register", href: `/events/${data?.event?.slug || ""}`, eventId: null, eventTitle: null })
          setFetchedTabs((prev) => new Set(prev).add("promote"))
        })
        .catch(() => {
          setRegisterConfig({ enabled: false, label: "Register", href: `/events/${data?.event?.slug || ""}`, eventId: null, eventTitle: null })
          setFetchedTabs((prev) => new Set(prev).add("promote"))
        })
    }
    if (activeTab === "partners" && !fetchedTabs.has("partners")) {
      fetch(`/api/admin/events/${eventId}/partners`)
        .then((r) => r.json())
        .then((res) => {
          setPartnersData({
            categories: res.categories || [],
            availablePartners: res.availablePartners || [],
            linkedPartners: res.linkedPartners || [],
          })
          setFetchedTabs((prev) => new Set(prev).add("partners"))
        })
        .catch(() => {
          setPartnersData((prev) =>
            prev || {
              categories: [],
              availablePartners: [],
              linkedPartners: [],
            }
          )
          setFetchedTabs((prev) => new Set(prev).add("partners"))
        })
    }
  }, [activeTab, data, eventId, emailTemplatesVersion, fetchedTabs])

  // Reset unsaved guard when leaving Page & highlights (config stays cached in EventPageConfigProvider)
  useEffect(() => {
    if (activeTab !== "page-config") {
      setPagePending(false)
    }
  }, [activeTab])

  async function handleStatusChange(newStatus: EventStatus) {
    if (!data) return
    setIsLoading(newStatus)
    const result = await setEventStatus(data.event.id, newStatus)
    if (result.error) {
      notifications.showError({ description: result.error })
    } else {
      notifications.showSuccess({ description: `Event ${newStatus === "archived" ? "archived" : "updated"}.` })
      setData({ ...data, event: { ...data.event, status: newStatus } })
    }
    setIsLoading(null)
  }

  async function handleDelete() {
    if (!data) return
    setIsLoading("delete")
    const result = await deleteEvent(data.event.id)
    if (result.error) {
      notifications.showError({ description: result.error })
      setIsLoading(null)
    } else {
      notifications.showSuccess({ description: "Event deleted." })
      router.push("/admin/events")
    }
  }

  async function handleDuplicate() {
    if (!data) return
    setIsLoading("duplicate")
    const result = await duplicateEvent(data.event.id)
    if (result.error) {
      notifications.showError({ description: result.error })
    } else if (result.data) {
      notifications.showSuccess({ description: "Event duplicated. Redirecting..." })
      router.push(`/admin/events/${result.data.id}/settings`)
    }
    setIsLoading(null)
  }

  async function handleSaveRegisterButton() {
    if (!data || !registerConfig) return
    setRegisterConfigSaving(true)
    try {
      const { saveRegisterButtonConfig } = await import("@/lib/actions/admin-settings")
      const eventSlug = data.event.slug || data.event.id
      const result = await saveRegisterButtonConfig({
        enabled: registerConfig.enabled,
        label: registerConfig.label,
        href: registerConfig.enabled ? `/events/${eventSlug}` : registerConfig.href,
        eventId: registerConfig.enabled ? data.event.id : null,
        eventTitle: registerConfig.enabled ? data.event.title : null,
      })
      if (result.error) {
        notifications.showError({ title: "Cannot assign register button", description: result.error })
      } else {
        notifications.showSuccess({ description: "Register button config saved." })
        setFetchedTabs((prev) => {
          const next = new Set(prev)
          next.delete("promote")
          return next
        })
      }
    } catch {
      notifications.showError({ description: "Failed to save register button config" })
    } finally {
      setRegisterConfigSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Header skeleton */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-7 w-64 rounded-lg bg-gray-200" />
            <div className="h-4 w-24 rounded bg-gray-100" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-6 w-20 rounded-full bg-gray-200" />
            <div className="h-9 w-28 rounded-lg bg-gray-200" />
          </div>
        </div>

        {/* Stats cards skeleton */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="rounded-xl border border-gray-200 bg-white p-4">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-lg bg-gray-100" />
                <div className="space-y-1.5">
                  <div className="h-6 w-12 rounded bg-gray-200" />
                  <div className="h-3 w-16 rounded bg-gray-100" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Event overview skeleton */}
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="size-10 rounded-xl bg-gray-100" />
            <div className="space-y-1.5">
              <div className="h-5 w-40 rounded bg-gray-200" />
              <div className="h-3 w-56 rounded bg-gray-100" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="space-y-1.5">
                <div className="h-3 w-16 rounded bg-gray-100" />
                <div className="h-4 w-24 rounded bg-gray-200" />
              </div>
            ))}
          </div>
          <div className="mt-4 h-10 w-full rounded-lg bg-gray-50" />
        </div>

        {/* Tabs skeleton */}
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <div className="flex gap-1 rounded-xl bg-gray-100 p-1">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="flex-1 h-10 rounded-lg bg-gray-200" />
            ))}
          </div>
        </div>

        {/* Content skeleton */}
        <div className="space-y-4">
          <div className="h-6 w-40 rounded-lg bg-gray-200" />
          <div className="rounded-xl border border-gray-200 bg-white p-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="h-4 w-24 rounded bg-gray-100" />
                <div className="h-10 w-full rounded-lg bg-gray-100" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-24 rounded bg-gray-100" />
                <div className="h-10 w-full rounded-lg bg-gray-100" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="h-4 w-24 rounded bg-gray-100" />
                <div className="h-10 w-full rounded-lg bg-gray-100" />
              </div>
              <div className="space-y-2">
                <div className="h-4 w-24 rounded bg-gray-100" />
                <div className="h-10 w-full rounded-lg bg-gray-100" />
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        Event not found
      </div>
    )
  }

  const { event, stats } = data

  return (
    <EventPageConfigProvider eventId={eventId} initialConfig={initialPageConfig}>
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0 flex-1 lg:max-w-xl">
          <div className="flex items-center gap-2 mb-1">
            <Link
              href={`/admin/events/${event.id}`}
              className="group text-xs font-medium text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors"
            >
              <span className="inline-block transition-transform duration-150 group-hover:-translate-x-0.5">←</span>
              Back to Registrations
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground break-words">{event.title}</h1>
            <Badge className={cn("text-xs font-semibold px-2.5 py-0.5 shrink-0", statusColors[event.status])}>
              {statusLabels[event.status]}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground capitalize">{event.category}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:justify-end">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="group h-8 gap-1.5 text-xs transition-all duration-150 hover:border-primary/40 hover:bg-primary/5 active:scale-[0.97]"
          >
            <Link href={`/admin/events/${event.id}`}>
              <Users className="size-3.5 text-muted-foreground transition-colors duration-150 group-hover:text-primary" />
              Registrations ({stats.total})
            </Link>
          </Button>
          {event.status === "published" && (
            <Button
              asChild
              variant="outline"
              size="sm"
              className="group h-8 gap-1.5 text-xs transition-all duration-150 hover:border-foreground/25 hover:bg-muted/80 active:scale-[0.97]"
            >
              <Link href={`/events/${event.slug}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-3.5 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
                View Public
              </Link>
            </Button>
          )}

          <div className="hidden sm:block h-5 w-px bg-border mx-0.5" aria-hidden="true" />

          {(event.status === "draft" || event.status === "disabled") && (
            <Button
              size="sm"
              onClick={() => handleStatusChange("published")}
              disabled={isLoading !== null}
              className="group h-8 gap-1.5 text-xs bg-emerald-600 text-white transition-all duration-150 hover:-translate-y-px hover:bg-emerald-700 hover:shadow-sm active:translate-y-0 active:scale-[0.97] dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              {isLoading === "published" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Eye className="size-3.5 transition-transform duration-150 group-hover:scale-110" />
              )}
              {event.status === "draft" ? "Publish" : "Re-enable"}
            </Button>
          )}

          {event.status === "published" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleStatusChange("disabled")}
              disabled={isLoading !== null}
              className="group h-8 gap-1.5 text-xs transition-all duration-150 hover:border-amber-300 hover:bg-amber-50/70 hover:text-amber-800 active:scale-[0.97] dark:hover:border-amber-800/60 dark:hover:bg-amber-950/30 dark:hover:text-amber-300"
            >
              {isLoading === "disabled" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Pause className="size-3.5 text-amber-600 transition-transform duration-150 group-hover:scale-110 dark:text-amber-400" />
              )}
              Disable
            </Button>
          )}

          {(event.status === "published" || event.status === "disabled") && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setArchiveDialogOpen(true)}
              disabled={isLoading !== null}
              className="group h-8 gap-1.5 text-xs transition-all duration-150 hover:border-slate-300 hover:bg-muted/80 active:scale-[0.97] dark:hover:border-slate-700"
            >
              <Archive className="size-3.5 text-muted-foreground transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:text-foreground" />
              Archive
            </Button>
          )}

          {event.status === "archived" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleStatusChange("draft")}
              disabled={isLoading !== null}
              className="group h-8 gap-1.5 text-xs transition-all duration-150 hover:border-slate-300 hover:bg-muted/80 active:scale-[0.97] dark:hover:border-slate-700"
            >
              {isLoading === "draft" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <RotateCcw className="size-3.5 text-muted-foreground transition-transform duration-200 group-hover:-rotate-45 group-hover:text-foreground" />
              )}
              Restore
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => setDuplicateDialogOpen(true)}
            disabled={isLoading !== null}
            className="group h-8 gap-1.5 text-xs transition-all duration-150 hover:border-primary/40 hover:bg-primary/5 hover:text-primary active:scale-[0.97]"
          >
            <Copy className="size-3.5 text-muted-foreground transition-all duration-150 group-hover:scale-110 group-hover:text-primary" />
            Duplicate
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setDeleteDialogOpen(true)}
            disabled={isLoading !== null}
            className="group h-8 gap-1.5 text-xs border-rose-200 text-rose-600 transition-all duration-150 hover:-translate-y-px hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 hover:shadow-xs active:translate-y-0 active:scale-[0.97] dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
          >
            <Trash2 className="size-3.5 transition-transform duration-150 group-hover:scale-110 group-hover:-rotate-6" />
            Delete
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <EventStatsStrip eventId={eventId} stats={stats} />

      {/* Subtabs Bar */}
      <EventSettingsTabBar
        activeTab={activeTab}
        activeTabButton={activeTabButton}
        onTabChange={handleTabChange}
        onPrefetchTab={handlePrefetchTab}
      />

      {/* Tab Content */}
      <div>
        {activeTab === "details" && (
          <EventDetailsForm
            event={event}
            onSave={(updates) => setData((prev) => prev ? { ...prev, event: { ...prev.event, ...updates } } : prev)}
          />
        )}
        {activeTab === "media" && (
          <>
            <SectionVisibilitySwitch
              eventId={eventId}
              field="show_gallery_section"
              title="Show Gallery on Public Page"
              description="Toggle whether the photo gallery section appears on the public event page."
            />
            <EventMediaForm
              event={event}
              onSave={(updates) => setData((prev) => prev ? { ...prev, event: { ...prev.event, ...updates } } : prev)}
            />
          </>
        )}
        {activeTab === "location" && (
          <>
            <SectionVisibilitySwitch
              eventId={eventId}
              field="show_venue_map"
              title="Show Venue Map on Public Page"
              description="Toggle whether the embedded Google Map section appears on the public event page."
            />
            <EventLocationForm
              event={event}
              onSave={(updates) => setData((prev) => prev ? { ...prev, event: { ...prev.event, ...updates } } : prev)}
            />
          </>
        )}
        {activeTab === "agenda" && (
          fetchedTabs.has("agenda") ? (
            <AgendaEditor eventId={eventId} items={agendaItems} />
          ) : (
            <div className="space-y-6 animate-pulse">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="h-6 w-32 rounded-lg bg-gray-200" />
                  <div className="h-4 w-48 rounded-lg bg-gray-100" />
                </div>
                <div className="h-9 w-32 rounded-lg bg-gray-200" />
              </div>
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col gap-1">
                      <div className="size-6 rounded bg-gray-200" />
                      <div className="size-6 rounded bg-gray-200" />
                    </div>
                    <div className="size-7 rounded-full bg-gray-200" />
                    <div className="h-9 w-28 rounded-lg bg-gray-100" />
                    <span className="text-xs text-gray-200">—</span>
                    <div className="h-9 w-28 rounded-lg bg-gray-100" />
                    <div className="h-9 flex-1 rounded-lg bg-gray-100" />
                    <div className="size-8 rounded-lg bg-gray-200" />
                    <div className="size-8 rounded-lg bg-gray-200" />
                  </div>
                  <div className="ml-16 h-4 w-3/4 rounded bg-gray-100" />
                </div>
              ))}
            </div>
          )
        )}
        {activeTab === "pricing" && (
          fetchedTabs.has("pricing") ? (
            <>
              <PricingVisibilityControls eventId={eventId} />
              <PricingEditor
                eventId={eventId}
                ticketTypes={pricingItems}
                isFree={event.is_free}
              />
            </>
          ) : (
            <div className="space-y-6 animate-pulse">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="h-6 w-32 rounded-lg bg-gray-200" />
                  <div className="h-4 w-28 rounded-lg bg-gray-100" />
                </div>
                <div className="h-9 w-36 rounded-lg bg-gray-200" />
              </div>
              {[1, 2].map((i) => (
                <div key={i} className="rounded-xl border border-gray-200 bg-white p-4">
                  <div className="flex items-center gap-4">
                    <div className="size-12 rounded-xl bg-gray-200" />
                    <div className="flex-1 space-y-2">
                      <div className="h-5 w-32 rounded bg-gray-200" />
                      <div className="flex gap-4">
                        <div className="h-4 w-20 rounded bg-gray-100" />
                        <div className="h-4 w-16 rounded bg-gray-100" />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="size-10 rounded-full bg-gray-200" />
                      <div className="size-8 rounded-lg bg-gray-200" />
                      <div className="size-8 rounded-lg bg-gray-200" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
        {activeTab === "form-builder" && (
          <div>
          <RegistrationFormSourceControls eventId={eventId} />
          {formSchemaLoaded && formSchema ? (
            <EventFormBuilder
              key={formSchema.version}
              eventId={eventId}
              onSchemaSaved={(schema) => {
                setFormSchema(schema)
                setFormSchemaVersion((v) => v + 1)
              }}
              initialSchema={formSchema}
            />
          ) : (
            <div className="space-y-6 animate-pulse">
              <div className="flex items-center justify-between pb-4 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="h-6 w-16 rounded bg-gray-200" />
                  <div className="h-5 w-32 rounded bg-gray-100" />
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-8 w-20 rounded-lg bg-gray-200" />
                  <div className="h-8 w-20 rounded-lg bg-gray-200" />
                  <div className="h-9 w-28 rounded-lg bg-gray-200" />
                  <div className="h-9 w-24 rounded-lg bg-gray-200" />
                </div>
              </div>
              <div className="grid grid-cols-[220px_1fr_340px] gap-4">
                <div className="space-y-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-20 rounded-lg bg-gray-100" />
                  ))}
                </div>
                <div className="space-y-4">
                  <div className="h-12 rounded-xl bg-gray-100" />
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-32 rounded-xl border border-gray-200 bg-white p-4">
                      <div className="space-y-3">
                        <div className="h-5 w-40 rounded bg-gray-200" />
                        <div className="h-10 rounded-lg bg-gray-100" />
                        <div className="h-10 rounded-lg bg-gray-100" />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="space-y-3">
                  <div className="h-6 w-32 rounded bg-gray-200" />
                  <div className="h-10 rounded-lg bg-gray-100" />
                  <div className="h-10 rounded-lg bg-gray-100" />
                  <div className="h-24 rounded-lg bg-gray-100" />
                </div>
              </div>
            </div>
          )}
          </div>
        )}
        {activeTab === "email-templates" && (
          <EmailTemplateEditor
            eventId={eventId}
            templates={emailTemplates}
            onTemplatesChanged={() => setEmailTemplatesVersion((v) => v + 1)}
            eventTitle={data?.event?.title}
            eventDate={data?.event?.event_date}
            eventLocation={data?.event?.location}
          />
        )}
        {activeTab === "partners" && (
          <div>
            <SectionVisibilitySwitch
              eventId={eventId}
              field="show_partners"
              title="Show Partners on Public Page"
              description="Toggle whether linked partners & collaborators appear on the public event page."
            />
            {!partnersData ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-40 w-full rounded-lg bg-muted" />
                <div className="h-40 w-full rounded-lg bg-muted" />
              </div>
            ) : (
              <PartnersEditor
                eventId={eventId}
                categories={partnersData.categories}
                availablePartners={partnersData.availablePartners}
                linkedPartners={partnersData.linkedPartners}
                onUpdate={() => {
                  setFetchedTabs((prev) => {
                    const next = new Set(prev)
                    next.delete("partners")
                    return next
                  })
                }}
              />
            )}
          </div>
        )}
        {activeTab === "page-config" && (
          <PageConfigTabContent
            eventId={eventId}
            eventSlug={event.slug}
            onPendingChange={setPagePending}
          />
        )}
        {activeTab === "promote" && (
          <Card>
            <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5 sm:py-4">
              <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                <Megaphone className="h-5 w-5 text-primary" />
                Promote Event — Navbar Register Button
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 space-y-4 sm:space-y-6">
              {!registerConfig ? (
                <div className="space-y-4 animate-pulse">
                  <div className="h-10 w-full rounded-lg bg-muted" />
                  <div className="h-10 w-full rounded-lg bg-muted" />
                  <div className="h-10 w-3/4 rounded-lg bg-muted" />
                </div>
              ) : (
                <>
                  <div className="rounded-xl border border-primary/20 bg-primary/10 p-3.5 sm:p-4 text-xs sm:text-sm text-foreground">
                    <p className="font-semibold mb-1">How it works</p>
                    <p>Enable this to set <strong>{event.title}</strong> as the target of the <strong>Register</strong> button in the website navbar. Only one event can be assigned at a time.</p>
                  </div>

                  {/* Enable/Disable Toggle */}
                  {(() => {
                    const isAssignedToOther = registerConfig.eventId !== null && registerConfig.eventId !== event.id
                    return (
                      <div className={cn("flex flex-col sm:flex-row sm:items-center justify-between rounded-xl border p-3.5 sm:p-4 gap-3", isAssignedToOther ? "border-amber-500/20 bg-amber-500/10 text-amber-900 dark:text-amber-200" : "border-border bg-muted/40")}>
                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                          {registerConfig.enabled && !isAssignedToOther ? (
                            <ToggleRight className="h-7 w-7 sm:h-8 sm:w-8 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
                          ) : (
                            <ToggleLeft className="h-7 w-7 sm:h-8 sm:w-8 text-muted-foreground shrink-0 mt-0.5 sm:mt-0" />
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-sm sm:text-base text-foreground">Set as Navbar Register Button</p>
                            <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">
                              {isAssignedToOther
                                ? `Assigned to "${registerConfig.eventTitle}" — disable that event first`
                                : registerConfig.enabled
                                  ? `Currently pointing to: ${event.title}`
                                  : "Not active — navbar uses default link"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-border/60">
                          <span className="sm:hidden text-xs text-muted-foreground font-medium">Status:</span>
                          <button
                            onClick={() => {
                              if (isAssignedToOther) return
                              setRegisterConfig({ ...registerConfig, enabled: !registerConfig.enabled })
                            }}
                            disabled={isAssignedToOther}
                            className={cn(
                              "relative inline-flex h-7 w-12 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                              isAssignedToOther ? "cursor-not-allowed opacity-50" : "cursor-pointer",
                              registerConfig.enabled && !isAssignedToOther ? "bg-emerald-600" : "bg-muted-foreground/30"
                            )}
                          >
                            <span
                              className={cn(
                                "pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                                registerConfig.enabled && !isAssignedToOther ? "translate-x-5" : "translate-x-0"
                              )}
                            />
                          </button>
                        </div>
                      </div>
                    )
                  })()}

                  {/* Label */}
                  <div className="space-y-2">
                    <label className="text-xs sm:text-sm font-medium text-foreground">Button Label</label>
                    <input
                      type="text"
                      value={registerConfig.label}
                      onChange={(e) => setRegisterConfig({ ...registerConfig, label: e.target.value })}
                      placeholder="Register"
                      className="w-full rounded-lg border border-input bg-background px-4 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  {/* Preview */}
                  <div className="space-y-2">
                    <label className="text-xs sm:text-sm font-medium text-foreground">Preview</label>
                    <div className="rounded-xl border border-border bg-card p-3.5 sm:p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                        <div className="flex items-center gap-2 rounded-xl border border-primary/50 px-4 sm:px-6 py-2 sm:py-2.5 text-sm sm:text-[15px] font-medium text-primary w-fit">
                          <ClipboardList className="size-3.5" />
                          {registerConfig.label || "Register"}
                        </div>
                        <span className="text-xs text-muted-foreground truncate">→ {registerConfig.href}</span>
                      </div>
                    </div>
                  </div>

                  {/* Save Button */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-2">
                    {registerConfig.eventId && registerConfig.eventId !== event.id && (
                      <p className="text-xs text-amber-600 text-center sm:text-left">
                        Disable &quot;{registerConfig.eventTitle}&quot; first
                      </p>
                    )}
                    <Button
                      onClick={handleSaveRegisterButton}
                      disabled={registerConfigSaving || (registerConfig.eventId !== null && registerConfig.eventId !== event.id)}
                      className="w-full sm:w-auto h-10 sm:h-11"
                    >
                      {registerConfigSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Save Configuration
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* ── Archive Modal ── */}
      <Dialog open={archiveDialogOpen} onOpenChange={setArchiveDialogOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md mx-auto p-4 sm:p-6 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-500/15 text-slate-600 dark:text-slate-400">
                <Archive className="size-5" />
              </div>
              Archive Event
            </DialogTitle>
            <DialogDescription className="pt-1 text-sm leading-relaxed">
              Archive <strong className="text-foreground">{event.title}</strong>? It will be hidden from public listings.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-slate-500/20 bg-slate-500/10 p-4 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            The event can be <strong>restored to draft</strong> later if needed. Existing registrations will not be affected.
          </div>
          <DialogFooter className="gap-2 sm:gap-2 flex-col-reverse sm:flex-row">
            <Button variant="outline" onClick={() => setArchiveDialogOpen(false)} className="w-full sm:w-auto">Keep Active</Button>
            <Button onClick={() => { setArchiveDialogOpen(false); handleStatusChange("archived") }} disabled={isLoading === "archived"} className="bg-slate-700 hover:bg-slate-800 text-white w-full sm:w-auto">
              {isLoading === "archived" && <Loader2 className="mr-2 size-4 animate-spin" />}
              Yes, Archive
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Duplicate Modal ── */}
      <Dialog open={duplicateDialogOpen} onOpenChange={setDuplicateDialogOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md mx-auto p-4 sm:p-6 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Copy className="size-5" />
              </div>
              Duplicate Event
            </DialogTitle>
            <DialogDescription className="pt-1 text-sm leading-relaxed">
              Create a new draft event with the same details, agenda, ticket types, email templates, and form schema.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-border bg-muted/40 p-4 text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Registrations will <strong>NOT</strong> be copied. The new event will be created as a draft.
          </div>
          <DialogFooter className="gap-2 sm:gap-2 flex-col-reverse sm:flex-row">
            <Button variant="outline" onClick={() => setDuplicateDialogOpen(false)} className="w-full sm:w-auto">Cancel</Button>
            <Button onClick={handleDuplicate} disabled={isLoading === "duplicate"} className="w-full sm:w-auto">
              {isLoading === "duplicate" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Duplicate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Modal ── */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md mx-auto p-4 sm:p-6 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
                <AlertTriangle className="size-5" />
              </div>
              Delete Event
            </DialogTitle>
            <DialogDescription className="pt-1 text-sm leading-relaxed">
              Are you sure you want to delete &quot;{event.title}&quot;?
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-xs sm:text-sm text-rose-700 dark:text-rose-400 leading-relaxed">
            ⚠ <strong>This action cannot be undone.</strong> All event data, agenda, forms, and email templates will be permanently deleted.
          </div>
          <DialogFooter className="gap-2 sm:gap-2 flex-col-reverse sm:flex-row">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} className="w-full sm:w-auto">Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isLoading === "delete"} className="w-full sm:w-auto">
              {isLoading === "delete" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete Permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </EventPageConfigProvider>
  )
}
