import { Suspense } from "react"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import {
  Calendar,
  MapPin,
  Clock,
  ChevronLeft,
  ArrowRight,
  ArrowUpRight,
  Users,
  Mail,
  Ticket,
  CheckCircle2,
  Sparkles,
  Sun,
  ExternalLink,
  CalendarDays,
  ImageOff,
  MapPinned,
  QrCode,
  FileText,
  Download,
  Camera,
  Play,
  Expand,
  Globe2,
  Map as MapIcon,
  Navigation,
} from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { createClient as createStaticClient } from "@/lib/supabase/static"
import type { EventModuleEvent, EventAgendaItem } from "@/lib/types/events-module"
import type { StatTone } from "@/lib/types/event-page-config"
import { getEventPageConfig } from "@/lib/data/event-page-config"
import { declarationBackground, documentDownloadUrl, SUMMIT_DECLARATION_SUMMARY, SUMMIT_SLUG } from "@/lib/types/event-declaration"
import { DeclarationFormatsPanel } from "@/components/events/declaration-formats-panel"
import { DeclarationVideo } from "@/components/events/declaration-video"
import { ShareEventButton } from "@/components/events/share-event-button"
import { EventGallery } from "@/components/events/event-gallery"
import { FlyerLightbox } from "@/components/events/flyer-lightbox"
import { PartnersDisplay, PartnersDisplaySkeleton } from "@/components/shared/partners-display"
import { VideoDialog } from "@/components/homepage/video-dialog"
import { getVideoEmbed } from "@/lib/video-embed"
import { generateSEOMetadata, extractExcerpt, getOGImageUrl } from "@/lib/seo/metadata-utils"
import { StructuredData } from "@/components/seo/structured-data"
import { getEventStructuredData, getBreadcrumbStructuredData } from "@/lib/seo/structured-data"
import { cn } from "@/lib/utils"
import styles from "./event-detail.module.css"

export const revalidate = 300

export async function generateStaticParams() {
  try {
    const supabase = createStaticClient()
    const { data } = await supabase
      .from("events")
      .select("slug")
      .eq("status", "published")
      .limit(50)

    return (data || []).map((event: { slug: string }) => ({
      slug: event.slug,
    }))
  } catch (error) {
    console.warn("[generateStaticParams] Could not pre-generate event slugs at build time:", error)
    return []
  }
}

const SMALL_WORDS = new Set(["a", "an", "and", "as", "at", "by", "for", "in", "of", "on", "or", "the", "to", "with"])

function formatDisplayTitle(rawTitle: string): string {
  const trimmed = rawTitle.trim()
  if (!trimmed) return trimmed
  // Only normalize if the stored title is completely uppercase (e.g. "NEPAL ACCESSIBILITY SUMMIT 2026")
  if (trimmed === trimmed.toUpperCase() && trimmed !== trimmed.toLowerCase()) {
    return trimmed
      .toLowerCase()
      .split(/\s+/)
      .map((word, index) =>
        index > 0 && SMALL_WORDS.has(word)
          ? word
          : word.charAt(0).toUpperCase() + word.slice(1)
      )
      .join(" ")
  }
  return trimmed
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const event = await getEvent(slug)

  if (!event) return { title: "Event Not Found" }

  const displayTitle = formatDisplayTitle(event.title)
  const imageUrl = getOGImageUrl(event.banner_url || event.image)
  const description = extractExcerpt(event.short_description || event.description || displayTitle, 155)

  return generateSEOMetadata({
    title: displayTitle,
    description,
    path: `/events/${slug}`,
    image: imageUrl,
    imageAlt: displayTitle,
    keywords: [event.category, "Nepal event", "community event", "in-person event"],
    type: "article",
    section: "Events",
  })
}

async function getEvent(slug: string): Promise<EventModuleEvent | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .single()
  if (error) return null
  return data as EventModuleEvent
}

async function getAgenda(eventId: string): Promise<EventAgendaItem[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from("event_agenda_items")
    .select("*")
    .eq("event_id", eventId)
    .order("day_number")
    .order("sort_order")
  return (data || []) as EventAgendaItem[]
}

async function getTicketTypes(eventId: string) {
  const supabase = await createClient()
  const { data } = await supabase
    .from("event_ticket_types")
    .select("*")
    .eq("event_id", eventId)
    .eq("is_active", true)
    .order("sort_order")
  return data || []
}

const categoryLabels: Record<string, string> = {
  conference: "Conference",
  workshop: "Workshop",
  seminar: "Seminar",
  meetup: "Meetup",
  general: "Event",
}

const STAT_ICONS: Record<StatTone, typeof Users> = {
  sky: Users,
  sunny: MapPin,
  mint: MapIcon,
  lavender: Globe2,
}

const ALLOWED_IMAGE_HOSTS = ["images.unsplash.com", "lh3.googleusercontent.com", "img.youtube.com"]

function isSafeImageSrc(src: string | null | undefined): boolean {
  if (!src) return false
  if (src.startsWith("/")) return true
  if (src.includes(".supabase.co")) return true
  try {
    return ALLOWED_IMAGE_HOSTS.includes(new URL(src).hostname)
  } catch {
    return false
  }
}

function SafeImage({
  src,
  alt,
  fill,
  priority,
  quality,
  sizes,
  className,
  style,
}: {
  src: string
  alt: string
  fill?: boolean
  priority?: boolean
  quality?: number
  sizes?: string
  className?: string
  style?: React.CSSProperties
}) {
  if (isSafeImageSrc(src)) {
    return (
      <Image
        src={src}
        alt={alt}
        fill={fill}
        priority={priority}
        quality={quality}
        sizes={sizes}
        className={className}
        style={style}
      />
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      className={className?.replace(/absolute/g, "")}
      style={{ ...style, width: "100%", height: "100%", objectFit: "cover" }}
    />
  )
}

function resolveVideoPoster(poster: string | undefined, url: string | undefined): string {
  const trimmed = poster?.trim()
  if (trimmed) return trimmed
  const embed = getVideoEmbed(url)
  return embed?.kind === "iframe" && embed.thumbnailUrl ? embed.thumbnailUrl : ""
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}

function formatShortDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  })
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const event = await getEvent(slug)
  if (!event) notFound()

  const [agenda, ticketTypes, pageConfig] = await Promise.all([
    getAgenda(event.id),
    getTicketTypes(event.id),
    getEventPageConfig(event.id, event.slug),
  ])

  const pricedTickets = ticketTypes.filter((t) => !t.price_tbd)
  const lowestPrice = pricedTickets.length > 0 ? Math.min(...pricedTickets.map((t) => t.price)) : null
  const highestPrice = pricedTickets.length > 0 ? Math.max(...pricedTickets.map((t) => t.price)) : null
  const hasPriceRange = lowestPrice !== null && highestPrice !== null && lowestPrice !== highestPrice

  const groupedAgenda = agenda.reduce(
    (acc, item) => {
      const day = item.day_number
      if (!acc[day]) acc[day] = { label: item.day_label, items: [] }
      acc[day].items.push(item)
      return acc
    },
    {} as Record<number, { label: string | null; items: EventAgendaItem[] }>
  )

  const hasAgenda = agenda.length > 0
  const hasGallery = Array.isArray(event.gallery) && event.gallery.length > 0
  const hasMap = event.latitude != null && event.longitude != null
  const catLabel = categoryLabels[event.category] ?? categoryLabels.general
  const displayTitle = formatDisplayTitle(event.title)
  const bannerImage = event.banner_url || event.image

  // Registration status
  const now = new Date()
  const eventEndOrStart = new Date(event.event_end_date || event.event_date)
  eventEndOrStart.setHours(23, 59, 59, 999)
  const isPastEvent = eventEndOrStart < now
  const isRegistrationClosedByDate = !!(
    event.registration_close_at && new Date(event.registration_close_at) < now
  )
  const isRegistrationClosed = isPastEvent || isRegistrationClosedByDate || !event.registration_enabled

  // Visibility controls from Admin Page & Highlights settings
  const showPricingSidebar =
    pageConfig.show_pricing_sidebar === "show" ||
    (pageConfig.show_pricing_sidebar === "auto" && !isPastEvent)

  const showPaymentQr =
    !event.is_free &&
    Boolean(event.payment_qr_image_url || event.payment_bank_name) &&
    (pageConfig.show_payment_qr === "show" ||
      (pageConfig.show_payment_qr === "auto" && !isRegistrationClosed))

  const hasDeclaration = pageConfig.declaration.enabled && Boolean(pageConfig.declaration.title)
  const { declaration } = pageConfig
  const originalFilename = declaration.download_filename || "Declaration.pdf"
  const background = declarationBackground(slug, declaration)
  const summit = slug === SUMMIT_SLUG
  const summary = declaration.summary?.trim() || (summit ? SUMMIT_DECLARATION_SUMMARY : "")
  const hasStats = pageConfig.stats.enabled && pageConfig.stats.items.length > 0
  const hasCorePillars = pageConfig.core_pillars.enabled && pageConfig.core_pillars.items.length > 0
  const featuredVideo = pageConfig.glimpses.featured_video
  const featuredVideoPoster = resolveVideoPoster(featuredVideo.poster, featuredVideo.url)
  const shortVideoPoster = resolveVideoPoster(pageConfig.glimpses.video.poster, pageConfig.glimpses.video.url)
  const hasFeaturedVideo =
    featuredVideo.enabled && Boolean(featuredVideo.url?.trim())
  const hasShortVideo =
    pageConfig.glimpses.video.enabled && Boolean(pageConfig.glimpses.video.url?.trim())
  const hasFlyer =
    pageConfig.glimpses.flyer.enabled && Boolean(pageConfig.glimpses.flyer.image_url?.trim())
  const hasGlimpses =
    pageConfig.glimpses.enabled && (hasFeaturedVideo || hasShortVideo || hasFlyer)

  const hasPhotosUrl = pageConfig.glimpses.photos_card.enabled && Boolean(pageConfig.glimpses.photos_card.url?.trim())

  const useExternalRegistration =
    pageConfig.registration_cta.mode === "external" &&
    Boolean(pageConfig.registration_cta.external_url?.trim())
  const registrationHref = useExternalRegistration
    ? pageConfig.registration_cta.external_url.trim()
    : `/events/${event.slug}/register`
  const registrationLabel = pageConfig.registration_cta.label?.trim() || "Register Now"

  // Quick-nav items based on active sections
  const quickNavItems = [
    { href: "#event-overview", label: "Overview", show: true },
    { href: "#event-schedule", label: "Schedule", show: hasAgenda },
    { href: "#event-declaration", label: "Declaration", show: hasDeclaration },
    { href: "#event-glimpses", label: "Highlights", show: hasGlimpses },
    { href: "#event-gallery", label: "Gallery", show: pageConfig.show_gallery_section && (hasGallery || hasPhotosUrl) },
    { href: "#event-venue", label: "Venue", show: pageConfig.show_venue_map && hasMap },
    { href: "#event-partners", label: "Partners", show: pageConfig.show_partners },
  ].filter((item) => item.show)

  // SEO structured data
  const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://deessafoundation.com"
  const eventStructuredData = getEventStructuredData({
    title: event.title,
    description: event.short_description || event.description || event.title,
    slug: event.slug,
    startDate: event.event_date,
    endDate: event.event_end_date || event.event_date,
    location: event.location ? { name: event.location, address: event.location } : undefined,
    image: event.banner_url || event.image || undefined,
    isOnline: false,
    registrationUrl: event.registration_enabled ? `${SITE_URL}/events/${event.slug}/register` : undefined,
  })
  const breadcrumbStructuredData = getBreadcrumbStructuredData([
    { name: "Home", url: SITE_URL },
    { name: "Events", url: `${SITE_URL}/events` },
    { name: event.title, url: `${SITE_URL}/events/${event.slug}` },
  ])

  const mapsHref = hasMap
    ? `https://www.google.com/maps?q=${event.latitude},${event.longitude}`
    : null

  return (
    <div className={cn(styles.page, "flex flex-col pb-24 lg:pb-0")}>
      <StructuredData data={[eventStructuredData, breadcrumbStructuredData]} />

      {/* ═══════════════════════════════════════════
          HERO (Editorial Poster OR Photo Overlay)
          ═══════════════════════════════════════════ */}
      {pageConfig.hero_layout === "editorial_poster" ? (
        <section aria-labelledby="event-title" className={cn(styles.editorialHero, "px-4 pb-10 pt-6 sm:px-8 sm:pb-14 sm:pt-8")}>
          <div className="mx-auto max-w-7xl">
            <Link
              href="/events"
              aria-label="Back to all events"
              className={cn(styles.backLink, "mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-bold sm:mb-7")}
            >
              <ChevronLeft className="size-4 shrink-0" aria-hidden="true" />
              <span>All events</span>
            </Link>

            <div className="mb-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center gap-2.5 mb-2">
                  <span
                    data-category={event.category}
                    className={cn(styles.categoryBadge, "inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-widest")}
                  >
                    {catLabel}
                  </span>
                  {pageConfig.eyebrow && (
                    <p className={styles.eyebrow}>{pageConfig.eyebrow}</p>
                  )}
                </div>

                <h1 id="event-title" className={cn(styles.title, "mt-2 text-3xl leading-tight sm:text-4xl md:text-5xl lg:text-6xl")}>
                  {displayTitle}
                </h1>

                {event.short_description && (
                  <p className={cn(styles.muted, "mt-3 max-w-2xl text-base leading-relaxed sm:mt-4 sm:text-lg md:text-xl")}>
                    {event.short_description}
                  </p>
                )}

                {pageConfig.show_quick_nav && quickNavItems.length > 1 && (
                  <nav aria-label="Event sections quick navigation" className={styles.quickNav}>
                    {quickNavItems.map((item) => (
                      <a key={item.href} href={item.href} className={styles.quickNavLink}>
                        {item.label}
                      </a>
                    ))}
                  </nav>
                )}
              </div>

              <div className="flex w-full flex-col gap-3 self-stretch sm:w-auto sm:flex-row sm:self-start lg:flex-col lg:self-auto">
                {!isRegistrationClosed ? (
                  useExternalRegistration ? (
                    <a
                      href={registrationHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        styles.primaryBtn,
                        "inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2.5 rounded-full px-6 py-3 font-bold text-center"
                      )}
                    >
                      <span>{registrationLabel}</span>
                      <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      href={registrationHref}
                      className={cn(
                        styles.primaryBtn,
                        "inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2.5 rounded-full px-6 py-3 font-bold text-center"
                      )}
                    >
                      <span>{registrationLabel}</span>
                      <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                    </Link>
                  )
                ) : (
                  hasDeclaration &&
                  pageConfig.declaration.pdf_url && (
                    <a
                      href={pageConfig.declaration.pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        styles.primaryBtn,
                        "inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2.5 rounded-full px-6 py-3 font-bold text-center"
                      )}
                    >
                      <FileText className="size-5 shrink-0" aria-hidden="true" />
                      <span>{pageConfig.declaration.title}</span>
                      <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                    </a>
                  )
                )}

                {pageConfig.external_link.enabled && pageConfig.external_link.url && (
                  <a
                    href={pageConfig.external_link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      styles.secondaryBtn,
                      "inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2.5 rounded-full border-2 px-6 py-3 font-bold text-center"
                    )}
                  >
                    <span>{pageConfig.external_link.label || "Learn More"}</span>
                    <ArrowUpRight className="size-5 shrink-0" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>

            {bannerImage && (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <img
                  src={bannerImage}
                  alt={event.title}
                  className="h-auto w-full object-contain"
                />
              </div>
            )}

            <dl className={cn(styles.facts, "mt-7 grid grid-cols-1 gap-6 border-t pt-7 sm:grid-cols-2 lg:grid-cols-3")}>
              <div className="flex gap-3">
                <Calendar className={cn(styles.factIcon, "mt-1 size-5 shrink-0")} aria-hidden="true" />
                <div>
                  <dt className={cn(styles.muted, "text-sm")}>Dates</dt>
                  <dd className="mt-1 text-base font-bold sm:text-lg text-slate-900">
                    {formatShortDate(event.event_date)}
                    {event.event_end_date && event.event_end_date !== event.event_date && (
                      <> – {formatShortDate(event.event_end_date)}</>
                    )}
                  </dd>
                </div>
              </div>

              {event.event_time && (
                <div className="flex gap-3">
                  <Clock className={cn(styles.factIcon, "mt-1 size-5 shrink-0")} aria-hidden="true" />
                  <div>
                    <dt className={cn(styles.muted, "text-sm")}>Time</dt>
                    <dd className="mt-1 text-base font-bold sm:text-lg text-slate-900">{event.event_time}</dd>
                  </div>
                </div>
              )}

              <div className="flex gap-3 sm:col-span-2 lg:col-span-1">
                <MapPin className={cn(styles.factIcon, "mt-1 size-5 shrink-0")} aria-hidden="true" />
                <div>
                  <dt className={cn(styles.muted, "text-sm")}>Location &amp; Venue</dt>
                  <dd className="mt-1 text-base font-bold sm:text-lg text-slate-900">
                    {event.venue_name || event.location}
                  </dd>
                  {event.venue_name && event.location && (
                    <dd className={cn(styles.muted, "mt-0.5 text-sm")}>{event.location}</dd>
                  )}
                  {mapsHref && (
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(styles.mapLink, "mt-1.5 inline-flex items-center gap-1 text-xs font-bold hover:underline")}
                    >
                      <Navigation className="size-3.5" aria-hidden="true" />
                      <span>View venue location on map</span>
                    </a>
                  )}
                </div>
              </div>
            </dl>
          </div>
        </section>
      ) : (
        <>
          <section data-a11y-hero="photo" className="relative isolate overflow-hidden">
            <div className="relative min-h-[420px] w-full md:min-h-[520px]">
              {bannerImage ? (
                <>
                  <SafeImage
                    src={bannerImage}
                    alt={event.title}
                    fill
                    priority
                    quality={90}
                    sizes="100vw"
                    style={{ objectFit: "cover", objectPosition: "center 20%" }}
                    className="absolute inset-0"
                  />
                  {pageConfig.show_hero_overlay_text && (
                    <div data-a11y-shade className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/60 to-black/40" />
                  )}
                </>
              ) : (
                <div data-a11y-shade className={cn(styles.heroFallbackGradient, "absolute inset-0")} />
              )}

              {pageConfig.show_hero_overlay_text ? (
                <div data-a11y-hero-copy className="relative min-h-[inherit] pt-16 flex items-end">
                  <div className="w-full px-4 pb-8 md:px-8 md:pb-12">
                    <div className="mx-auto max-w-7xl">
                      <Link href="/events" className="group mb-8 inline-flex items-center gap-2 text-white/80 transition-colors hover:text-white">
                        <ChevronLeft className="size-4 transition-transform group-hover:-translate-x-1" />
                        <span className="text-sm font-semibold">All Events</span>
                      </Link>

                      <div className="flex flex-wrap items-center gap-3 mb-4">
                        <span
                          data-category={event.category}
                          className={cn(styles.categoryBadge, "inline-flex items-center rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest")}
                        >
                          {catLabel}
                        </span>
                        {event.is_free && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-white">
                            <Ticket className="size-3" /> Free
                          </span>
                        )}
                        {pageConfig.eyebrow && (
                          <span className="text-xs font-bold uppercase tracking-widest text-white/85">
                            {pageConfig.eyebrow}
                          </span>
                        )}
                      </div>

                      <h1 className="mb-5 max-w-4xl text-4xl font-black leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                        {displayTitle}
                      </h1>

                      {event.short_description && (
                        <p className="max-w-[60ch] text-base leading-relaxed text-white/90 md:text-lg">
                          {event.short_description}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="relative min-h-[inherit] pt-6">
                  <div className="mx-auto max-w-7xl px-4 md:px-8">
                    <Link
                      href="/events"
                      className="group inline-flex items-center gap-2 rounded-full bg-black/55 px-3.5 py-1.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-black/75"
                    >
                      <ChevronLeft className="size-4 transition-transform group-hover:-translate-x-1" />
                      <span>All Events</span>
                    </Link>
                    <h1 className="sr-only">{event.title}</h1>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* INFO STRIP — single source of truth for date, time, location, capacity */}
          <section className="relative z-10 -mt-6">
            <div className="mx-auto max-w-7xl px-4 md:px-8">
              <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 sm:p-5 lg:flex lg:flex-wrap lg:items-center lg:gap-10">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <Calendar className="size-5 text-primary" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Date</p>
                    <p className="truncate text-sm font-bold text-slate-900 tabular-nums">
                      {formatShortDate(event.event_date)}
                      {event.event_end_date && event.event_end_date !== event.event_date && (
                        <> – {formatShortDate(event.event_end_date)}</>
                      )}
                    </p>
                  </div>
                </div>

                {event.event_time && (
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                      <Clock className="size-5 text-primary" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Time</p>
                      <p className="truncate text-sm font-bold text-slate-900 tabular-nums">{event.event_time}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3 min-w-0">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <MapPin className="size-5 text-primary" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Location &amp; Venue</p>
                    <p className="truncate text-sm font-bold text-slate-900">{event.venue_name || event.location}</p>
                    {event.venue_name && event.location && (
                      <p className="truncate text-xs text-slate-600">{event.location}</p>
                    )}
                    {mapsHref && (
                      <a
                        href={mapsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn(styles.mapLink, "mt-1 inline-flex items-center gap-1 text-xs font-bold hover:underline")}
                      >
                        <Navigation className="size-3" aria-hidden="true" />
                        <span>View venue location on map</span>
                      </a>
                    )}
                  </div>
                </div>

                {event.max_capacity && (
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                      <Users className="size-5 text-primary" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Capacity</p>
                      <p className="truncate text-sm font-bold text-slate-900 tabular-nums">
                        {event.max_capacity.toLocaleString()}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {pageConfig.show_quick_nav && quickNavItems.length > 1 && (
                <nav aria-label="Event sections quick navigation" className={styles.quickNav}>
                  {quickNavItems.map((item) => (
                    <a key={item.href} href={item.href} className={styles.quickNavLink}>
                      {item.label}
                    </a>
                  ))}
                </nav>
              )}
            </div>
          </section>
        </>
      )}

      {/* ═══════════════════════════════════════════
          IMPACT STATS STRIP (Optional / Post-Event)
          ═══════════════════════════════════════════ */}
      {hasStats && (
        <section aria-label="Event reach at a glance" className={cn(styles.statsBand, "px-4 py-8 sm:px-8 sm:py-10")}>
          <div className="mx-auto max-w-7xl">
            <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {pageConfig.stats.items.map((stat, idx) => {
                const Icon = STAT_ICONS[stat.tone] ?? Users
                return (
                  <li key={`${stat.label}-${idx}`} className={cn(styles.statTile, "flex items-center gap-3.5 p-4 sm:p-5")}>
                    <span data-tone={stat.tone} className={cn(styles.statIcon, "size-11 shrink-0 sm:size-12")}>
                      <Icon className="size-5 sm:size-6" aria-hidden="true" strokeWidth={1.8} />
                    </span>
                    <div>
                      <span className={cn(styles.statValue, "block text-2xl font-extrabold leading-none sm:text-3xl")}>
                        {stat.value}
                      </span>
                      <span className={cn(styles.muted, "mt-1 block text-xs font-bold sm:text-sm")}>{stat.label}</span>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          MAIN CONTENT & CONFIGURABLE SIDEBAR
          ═══════════════════════════════════════════ */}
      <section id="event-overview" className="pt-12 md:pt-16">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-10">
            {/* Left: About & Schedule */}
            <div className="min-w-0 space-y-14">
              <div>
                <h2 className="mb-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  About This Event
                </h2>
                <div className={cn(styles.accentBar, "mb-6")} />
                <div className="max-w-[65ch] text-base leading-[1.75] text-slate-700 sm:text-[17px]">
                  {event.description.split("\n").map((p, i) => (
                    <p key={i} className="mb-4 last:mb-0">
                      {p}
                    </p>
                  ))}
                </div>
              </div>

              {(hasAgenda || !isPastEvent) && (
                <div id="event-schedule">
                  <h2 className="mb-2 text-2xl font-black tracking-tight text-black">Event Schedule</h2>
                  <div data-accent="purple" className={cn(styles.accentBar, "mb-6")} />

                  {hasAgenda ? (
                    <div className="space-y-8">
                      {Object.entries(groupedAgenda)
                        .sort(([a], [b]) => Number(a) - Number(b))
                        .map(([day, { label, items }]) => (
                          <div key={day}>
                            <div className="mb-4 flex items-center gap-3">
                              <span className="rounded-lg bg-primary px-3 py-1.5 text-xs font-black uppercase tracking-wider text-white">
                                Day {day}
                              </span>
                              {label && <span className="text-sm font-bold text-black">{label}</span>}
                              <div className="flex-1 border-b border-gray-200" />
                            </div>

                            <div className="space-y-3">
                              {items.map((item, idx) => (
                                <div
                                  key={item.id}
                                  className={`group flex flex-col sm:flex-row gap-3 sm:gap-5 rounded-xl p-3.5 sm:p-4 transition-all ${
                                    item.highlighted
                                      ? "bg-primary/5 ring-1 ring-primary/15"
                                      : "bg-white hover:bg-gray-50/80"
                                  }`}
                                >
                                  <div className="flex sm:flex-col items-center sm:items-stretch gap-2 sm:gap-0 sm:w-28 shrink-0 pt-0.5 text-left sm:text-center">
                                    <p className={`text-sm font-bold ${item.highlighted ? "text-primary" : "text-black/50"}`}>
                                      {item.start_time || "TBA"}
                                    </p>
                                    {item.end_time && (
                                      <>
                                        <p className="text-[10px] text-black/25 leading-tight text-center hidden sm:block">to</p>
                                        <span className="text-xs text-black/30 sm:hidden">–</span>
                                        <p className={`text-sm font-bold ${item.highlighted ? "text-primary" : "text-black/50"}`}>
                                          {item.end_time}
                                        </p>
                                      </>
                                    )}
                                  </div>

                                  <div className="hidden sm:flex relative flex-col items-center pt-1.5">
                                    <div
                                      className={`size-2.5 shrink-0 rounded-full ${
                                        item.highlighted ? "bg-primary shadow-sm shadow-primary/30" : "bg-gray-300"
                                      }`}
                                    />
                                    {idx < items.length - 1 && <div className="w-px flex-1 bg-gray-200" />}
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <h4 className="text-[15px] font-bold leading-snug text-black">{item.title}</h4>
                                    {item.speaker_name && (
                                      <p className="mt-1 text-sm text-black/60">
                                        {item.speaker_name}
                                        {item.speaker_title && <span className="text-black/40"> · {item.speaker_title}</span>}
                                      </p>
                                    )}
                                    {item.description && (
                                      <p className="mt-2 text-sm leading-relaxed text-black/50">{item.description}</p>
                                    )}
                                    {item.track_or_room && (
                                      <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-primary/8 px-2 py-0.5 text-[11px] font-semibold text-primary">
                                        <MapPin className="size-2.5" />
                                        {item.track_or_room}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 py-14 text-center">
                      <CalendarDays className="mb-4 size-10 text-gray-300" />
                      <p className="text-base font-semibold text-black">Schedule coming soon</p>
                      <p className="mt-1 max-w-xs text-sm text-black/40">Check back later for session details and timings.</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right: Sticky Registration / Event Status Sidebar */}
            <div className="lg:pt-0">
              <div className="sticky top-8 space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  {showPricingSidebar && (
                    <>
                      {event.is_free ? (
                        <div className="mb-4">
                          <p className="text-3xl font-extrabold text-emerald-700">Free</p>
                          <p className="text-xs font-medium text-slate-600">No registration fee</p>
                        </div>
                      ) : lowestPrice !== null ? (
                        <div className="mb-4">
                          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-600">From</p>
                          <p className="text-3xl font-extrabold text-slate-900 tabular-nums">
                            NPR {lowestPrice.toLocaleString()}
                          </p>
                          {hasPriceRange && (
                            <p className="text-xs font-medium text-slate-600">Multiple ticket types available</p>
                          )}
                        </div>
                      ) : (
                        <div className="mb-4">
                          <p className="text-3xl font-extrabold text-slate-900">TBA</p>
                          <p className="text-xs font-medium text-slate-600">Pricing announced soon</p>
                        </div>
                      )}

                      {ticketTypes.length > 0 && !event.is_free && (
                        <div className="mb-5 space-y-1.5">
                          {ticketTypes.slice(0, 4).map((t) => (
                            <div
                              key={t.id}
                              className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm"
                            >
                              <span className="font-medium text-slate-900">{t.name}</span>
                              <span className={`font-bold tabular-nums ${t.price_tbd ? "text-slate-600" : "text-primary"}`}>
                                {t.price_tbd ? "TBD" : `NPR ${t.price.toLocaleString()}`}
                              </span>
                            </div>
                          ))}
                          {ticketTypes.length > 4 && (
                            <p className="text-center text-xs font-medium text-slate-600">
                              +{ticketTypes.length - 4} more
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {showPaymentQr && (
                    <div className="mb-5 rounded-xl border border-dashed border-primary/30 bg-primary/5 p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <QrCode className="size-4 text-primary" aria-hidden="true" />
                        <p className="text-sm font-bold text-primary">Scan to Pay</p>
                      </div>
                      {event.payment_qr_image_url && (
                        <div className="flex justify-center mb-3">
                          <img
                            src={event.payment_qr_image_url}
                            alt={`Payment QR Code for ${event.title}`}
                            className="h-48 w-48 object-contain rounded-lg bg-white p-2 shadow-sm"
                          />
                        </div>
                      )}
                      {event.payment_instructions && (
                        <p className="text-xs text-slate-700 text-center leading-relaxed">{event.payment_instructions}</p>
                      )}

                      {(event.payment_bank_name || event.payment_account_name || event.payment_account_number) && (
                        <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50/70 p-3">
                          <p className="text-xs font-bold text-blue-800 mb-2">Or Transfer to Bank</p>
                          <div className="grid gap-1 text-xs text-slate-800">
                            {event.payment_bank_name && (
                              <div className="flex gap-2">
                                <span className="text-blue-700 font-medium">Bank:</span>
                                <span>{event.payment_bank_name}</span>
                              </div>
                            )}
                            {event.payment_account_name && (
                              <div className="flex gap-2">
                                <span className="text-blue-700 font-medium">Name:</span>
                                <span>{event.payment_account_name}</span>
                              </div>
                            )}
                            {event.payment_account_number && (
                              <div className="flex gap-2">
                                <span className="text-blue-700 font-medium">A/C:</span>
                                <span className="font-mono tabular-nums">{event.payment_account_number}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      <p className="mt-2 text-[11px] text-primary text-center font-medium">
                        Upload your payment screenshot during registration
                      </p>
                    </div>
                  )}

                  {isRegistrationClosed ? (
                    <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-bold text-slate-700">
                      <CheckCircle2 className="size-4 text-slate-600" aria-hidden="true" />
                      <span>{isPastEvent ? "Event Has Ended" : "Registration Closed"}</span>
                    </div>
                  ) : useExternalRegistration ? (
                    <a
                      href={registrationHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-primary/90 active:scale-[0.99]"
                    >
                      <span>{registrationLabel}</span>
                      <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      href={registrationHref}
                      className="group flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-sm transition-all hover:bg-primary/90 active:scale-[0.99]"
                    >
                      <span>{registrationLabel}</span>
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </Link>
                  )}

                  <div className="mt-4">
                    <ShareEventButton title={event.title} description={event.short_description || event.description} />
                  </div>
                </div>

                {event.contact_email && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="mb-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-600">
                      <Mail className="mr-1 inline size-3.5" aria-hidden="true" /> Contact
                    </p>
                    <a href={`mailto:${event.contact_email}`} className="text-sm font-semibold text-primary hover:underline">
                      {event.contact_email}
                    </a>
                  </div>
                )}

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="mb-3 text-[11px] font-bold uppercase tracking-widest text-slate-600">Explore</p>
                  <div className="space-y-1">
                    {[
                      { href: "/events", label: "All Events" },
                      { href: "/get-involved", label: "Get Involved" },
                      { href: "/contact", label: "Contact Us" },
                    ].map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        className="group flex min-h-10 items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                      >
                        {link.label}
                        <ArrowRight className="size-3.5 text-slate-500 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          CORE PILLARS ("What we explored"), full width
          ═══════════════════════════════════════════ */}
      {hasCorePillars && (
        <section className="mt-12 md:mt-16">
          <div className="mx-auto max-w-7xl px-4 md:px-8">
            <div className={cn(styles.pillarsCard, "rounded-2xl p-6 sm:p-8 lg:p-10")}>
              <div className="mb-6">
                {pageConfig.core_pillars.eyebrow && (
                  <p className={styles.eyebrow}>{pageConfig.core_pillars.eyebrow}</p>
                )}
                <h2 className={cn(styles.title, "mt-1.5 text-2xl sm:text-3xl")}>
                  {pageConfig.core_pillars.title}
                </h2>
              </div>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {pageConfig.core_pillars.items.map((pillar, idx) => (
                  <li
                    key={`${pillar}-${idx}`}
                    className={styles.principleCard}
                  >
                    <span className={cn(styles.principleNumber, "tabular-nums")} aria-hidden="true">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0">{pillar}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          OUTCOME DECLARATION & ACTION AGENDA (Optional)
          ═══════════════════════════════════════════ */}
      {hasDeclaration && (
        <section
          id="event-declaration"
          aria-labelledby="declaration-heading"
          className={cn(styles.tintedSection, "scroll-mt-20 py-9")}
        >
          <div className="mx-auto max-w-7xl space-y-5 px-4 md:space-y-6 md:px-8">
            <div className={cn(styles.declarationBanner, "relative isolate overflow-hidden rounded-[1.25rem] p-5 sm:px-8 sm:py-6")}>
              {background && (
                <div className={cn(styles.declarationScene, "absolute inset-y-0 right-0 -z-10 w-full lg:w-[58%]")} aria-hidden="true">
                  <Image
                    src={background}
                    alt=""
                    fill
                    sizes="(min-width: 1280px) 706px, (min-width: 1024px) 58vw, 100vw"
                    className="object-cover object-[78%_top]"
                  />
                </div>
              )}
              <div className="space-y-4 [overflow-wrap:anywhere] lg:max-w-[64%]">
                <div>
                  {declaration.badge_text && (
                    <span className={styles.declarationBadge}>
                      <Sun className="size-5 shrink-0" aria-hidden="true" />
                      <span>{declaration.badge_text}</span>
                    </span>
                  )}
                  <h2 id="declaration-heading" className="mt-3 text-[clamp(1.5rem,6.8vw,2.5rem)] leading-[1.15] font-extrabold tracking-tight text-white">
                    {declaration.title}
                  </h2>
                  {declaration.nepali_title && (
                    <p lang="ne" className={cn(styles.declarationSubtitle, "mt-1.5 text-xl leading-snug font-semibold sm:text-2xl")}>
                      {declaration.nepali_title}
                    </p>
                  )}
                  {summary && (
                    <p className={cn(styles.declarationBody, "mt-2 text-base leading-relaxed")}>
                      {summary}
                    </p>
                  )}
                </div>

                {declaration.pdf_url && (
                  <div className="flex flex-col flex-wrap gap-3 sm:flex-row">
                    <a
                      href={declaration.pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        styles.bannerPrimaryBtn,
                        "inline-flex min-h-12 max-w-full items-center justify-center gap-2.5 rounded-full px-4 py-2.5 text-center text-[0.9375rem] font-bold sm:px-6"
                      )}
                    >
                      <FileText className="size-5 shrink-0" aria-hidden="true" />
                      <span>Read Full Declaration<span className="sr-only"> (original PDF, opens in a new tab)</span></span>
                      <ArrowUpRight className="size-5 shrink-0" aria-hidden="true" />
                    </a>
                    <a
                      href={documentDownloadUrl(declaration.pdf_url, originalFilename)}
                      download={originalFilename}
                      className={cn(
                        styles.bannerSecondaryBtn,
                        "inline-flex min-h-12 max-w-full items-center justify-center gap-2.5 rounded-full px-4 py-2.5 text-center text-[0.9375rem] font-bold sm:px-6"
                      )}
                    >
                      <Download className="size-5 shrink-0" aria-hidden="true" />
                      <span>Download PDF<span className="sr-only"> (original declaration)</span></span>
                    </a>
                  </div>
                )}
              </div>
            </div>
            {declaration.show_sign_language && declaration.sign_language_video.stream_url.trim() && (
              <DeclarationVideo config={declaration.sign_language_video} />
            )}
            <DeclarationFormatsPanel eventTitle={displayTitle} declaration={declaration} summit={summit} />
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          GLIMPSES & HIGHLIGHTS (Video + Flyer)
          ═══════════════════════════════════════════ */}
      {hasGlimpses && (
        <section id="event-glimpses" aria-labelledby="glimpses-heading" className="px-4 py-14 sm:px-8 sm:py-20">
          <div className="mx-auto max-w-7xl space-y-10">
            <div className="max-w-3xl">
              {pageConfig.glimpses.eyebrow && <p className={styles.eyebrow}>{pageConfig.glimpses.eyebrow}</p>}
              <h2 id="glimpses-heading" className={cn(styles.title, "mt-1.5 text-2xl sm:text-3xl md:text-4xl")}>
                {pageConfig.glimpses.title}
              </h2>
              {pageConfig.glimpses.subtitle && (
                <p className={cn(styles.muted, "mt-2.5 text-base leading-relaxed sm:text-lg")}>
                  {pageConfig.glimpses.subtitle}
                </p>
              )}
            </div>

            {hasFeaturedVideo && (
              <div className={cn(styles.mediaCard, "grid grid-cols-1 lg:grid-cols-[1.35fr_1fr]")}>
                <VideoDialog
                  url={featuredVideo.url}
                  poster={featuredVideoPoster}
                  title={featuredVideo.dialog_title || featuredVideo.card_title || event.title}
                  description={featuredVideo.dialog_description}
                  aria-label={`Play ${featuredVideo.dialog_title || featuredVideo.card_title || event.title} video`}
                  className={cn(styles.videoTrigger, "group h-full")}
                >
                  <div className="relative aspect-video h-full w-full bg-slate-900">
                    {featuredVideoPoster && (
                      <img
                        src={featuredVideoPoster}
                        alt={featuredVideo.card_title || "Featured event highlight video poster"}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    )}
                    <div className={cn(styles.videoOverlay, "absolute inset-0 flex flex-col items-center justify-center p-6 text-center")}>
                      <span aria-hidden="true" className={cn(styles.playCircle, "flex size-16 items-center justify-center rounded-full sm:size-20")}>
                        <Play className="ml-1 size-7 fill-current sm:size-8" />
                      </span>
                      <span className={cn(styles.videoLabel, "mt-4 inline-flex items-center rounded-full px-4 py-1.5 text-sm font-bold")}>
                        {featuredVideo.dialog_title || "Watch Full Highlight"}
                      </span>
                    </div>
                  </div>
                </VideoDialog>
                <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
                  {featuredVideo.badge && (
                    <span className={cn(styles.featuredBadge, "mb-3 inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-bold tracking-wide")}>
                      {featuredVideo.badge}
                    </span>
                  )}
                  <h3 className={cn(styles.title, "text-2xl font-bold sm:text-3xl")}>
                    {featuredVideo.card_title || "Full Event Highlight"}
                  </h3>
                  {featuredVideo.card_description && (
                    <p className={cn(styles.muted, "mt-3 text-sm leading-relaxed sm:text-base")}>
                      {featuredVideo.card_description}
                    </p>
                  )}
                  <div className="mt-6">
                    <VideoDialog
                      url={featuredVideo.url}
                      poster={featuredVideoPoster}
                      title={featuredVideo.dialog_title || featuredVideo.card_title || event.title}
                      description={featuredVideo.dialog_description}
                      className={cn(
                        styles.primaryBtn,
                        "inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2.5 rounded-full px-6 py-3 text-sm font-bold"
                      )}
                    >
                      <Play className="size-4 fill-current shrink-0" aria-hidden="true" />
                      <span>{featuredVideo.dialog_title || "Watch Full Highlight"}</span>
                    </VideoDialog>
                  </div>
                </div>
              </div>
            )}

            {(hasShortVideo || hasFlyer) && (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-stretch">
                {hasShortVideo && (
                  <div className={cn(styles.mediaCard, "flex h-full flex-col")}>
                    <VideoDialog
                      url={pageConfig.glimpses.video.url}
                      poster={shortVideoPoster}
                      title={pageConfig.glimpses.video.dialog_title || event.title}
                      description={pageConfig.glimpses.video.dialog_description}
                      aria-label={`Play ${pageConfig.glimpses.video.dialog_title || event.title} video`}
                      className={cn(styles.videoTrigger, "group")}
                    >
                      <div className="relative aspect-[16/10] w-full bg-slate-900">
                        {shortVideoPoster && (
                          <img
                            src={shortVideoPoster}
                            alt={pageConfig.glimpses.video.card_title || "Event video poster"}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        )}
                        <div className={cn(styles.videoOverlay, "absolute inset-0 flex flex-col items-center justify-center p-6 text-center")}>
                          <span aria-hidden="true" className={cn(styles.playCircle, "flex size-16 items-center justify-center rounded-full sm:size-20")}>
                            <Play className="ml-1 size-7 fill-current sm:size-8" />
                          </span>
                          <span className={cn(styles.videoLabel, "mt-4 inline-flex items-center rounded-full px-4 py-1.5 text-sm font-bold")}>
                            {pageConfig.glimpses.video.dialog_title || "Watch Highlights"}
                          </span>
                        </div>
                      </div>
                    </VideoDialog>
                    <div className="flex-1 p-5 sm:p-6">
                      {pageConfig.glimpses.video.badge && (
                        <span className={cn(styles.featuredBadge, "mb-2.5 inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-bold tracking-wide")}>
                          {pageConfig.glimpses.video.badge}
                        </span>
                      )}
                      <h3 className={cn(styles.title, "text-xl font-bold")}>{pageConfig.glimpses.video.card_title}</h3>
                      {pageConfig.glimpses.video.card_description && (
                        <p className={cn(styles.muted, "mt-1.5 text-sm leading-relaxed sm:text-base")}>
                          {pageConfig.glimpses.video.card_description}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {hasFlyer && (
                  <div className={cn(styles.mediaCard, "flex h-full flex-col")}>
                    <FlyerLightbox
                      imageUrl={pageConfig.glimpses.flyer.image_url}
                      altText={pageConfig.glimpses.flyer.alt_text || displayTitle}
                      chipClassName={styles.flyerChip}
                    />
                    <div className="flex-1 p-5 sm:p-6">
                      <h3 className={cn(styles.title, "text-xl font-bold")}>{pageConfig.glimpses.flyer.card_title}</h3>
                      {pageConfig.glimpses.flyer.card_description && (
                        <p className={cn(styles.muted, "mt-1.5 text-sm leading-relaxed sm:text-base")}>
                          {pageConfig.glimpses.flyer.card_description}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          GALLERY, full width
          ═══════════════════════════════════════════ */}
      {pageConfig.show_gallery_section && (hasGallery || hasPhotosUrl || !isPastEvent) && (
        <section id="event-gallery" className="mt-12 md:mt-16">
          <div className="mx-auto max-w-7xl px-4 md:px-8">
            <h2 className="mb-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Gallery</h2>
            <div className={cn(styles.accentBar, "mb-6")} />

            {hasGallery ? (
              <div className="space-y-6">
                <EventGallery
                  images={event.gallery}
                  eventTitle={event.title}
                  albumUrl={hasPhotosUrl ? pageConfig.glimpses.photos_card.url : ""}
                  albumLabel={pageConfig.glimpses.photos_card.button_label || "See All Photos"}
                />

                {hasPhotosUrl && (
                  <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 px-6 py-5 text-center sm:flex-row sm:text-left">
                    <div className="flex flex-col items-center gap-3.5 sm:flex-row">
                      <span className={cn(styles.photosIconBox, "flex size-11 shrink-0 items-center justify-center rounded-xl")}>
                        <Camera className="size-5" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-base font-bold text-slate-900">
                          {pageConfig.glimpses.photos_card.title || "Want to see more from this event?"}
                        </p>
                        <p className="text-sm text-slate-600">
                          {pageConfig.glimpses.photos_card.description_ready ||
                            "Explore the complete high-resolution photo album."}
                        </p>
                      </div>
                    </div>
                    <a
                      href={pageConfig.glimpses.photos_card.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        styles.primaryBtn,
                        "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
                      )}
                    >
                      <span>{pageConfig.glimpses.photos_card.button_label || "See All Photos"}</span>
                      <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>
            ) : hasPhotosUrl ? (
              <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <span className={cn(styles.photosIconBox, "flex size-12 shrink-0 items-center justify-center rounded-2xl")}>
                    <Camera className="size-6" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-base font-bold text-slate-900">
                      {pageConfig.glimpses.photos_card.title || "Event Photo Album"}
                    </p>
                    <p className="text-sm text-slate-600">
                      {pageConfig.glimpses.photos_card.description_ready ||
                        "Browse and download high-resolution photographs from this event."}
                    </p>
                  </div>
                </div>
                <a
                  href={pageConfig.glimpses.photos_card.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    styles.primaryBtn,
                    "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold"
                  )}
                >
                  <span>{pageConfig.glimpses.photos_card.button_label || "See All Photos"}</span>
                  <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                </a>
              </div>
            ) : (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 py-14 text-center">
                <ImageOff className="mb-4 size-10 text-slate-400" aria-hidden="true" />
                <p className="text-base font-semibold text-slate-900">No photos yet</p>
                <p className="mt-1 max-w-xs text-sm text-slate-600">Gallery images will appear here once uploaded.</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          VENUE, full width
          ═══════════════════════════════════════════ */}
      {pageConfig.show_venue_map && (hasMap || !isPastEvent) && (
        <section id="event-venue" className="mt-12 md:mt-16">
          <div className="mx-auto max-w-7xl px-4 md:px-8">
            <h2 className="mb-2 text-2xl font-black tracking-tight text-black">Venue</h2>
            <div data-accent="cyan" className={cn(styles.accentBar, "mb-6")} />

            {hasMap ? (
              <div className="overflow-hidden rounded-2xl border border-gray-200">
                <div className="h-[280px] sm:h-[350px] md:h-[420px] w-full">
                  <iframe
                    src={`https://maps.google.com/maps?q=${event.latitude},${event.longitude}&output=embed&z=16`}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title="Event location map"
                  />
                </div>
                {(event.venue_name || event.address) && (
                  <div className="flex items-start gap-3 bg-white p-5">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1">
                      {event.venue_name && <p className="font-bold text-black">{event.venue_name}</p>}
                      {event.address && <p className="text-sm text-black/50">{event.address}</p>}
                      {mapsHref && (
                        <a
                          href={mapsHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                        >
                          Open in Google Maps <ExternalLink className="size-3" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 py-14 text-center">
                <MapPinned className="mb-4 size-10 text-gray-300" />
                <p className="text-base font-semibold text-black">Location to be announced</p>
                <p className="mt-1 max-w-xs text-sm text-black/40">The venue details will be shared soon.</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════
          PARTNERS, full width (from DB)
          ═══════════════════════════════════════════ */}
      {pageConfig.show_partners && (
        <Suspense fallback={<PartnersDisplaySkeleton />}>
          <PartnersDisplay contextType="event" contextId={event.id} id="event-partners" className="mt-12 md:mt-16" />
        </Suspense>
      )}

      {/* ═══════════════════════════════════════════
          CTA
          ═══════════════════════════════════════════ */}
      <section className={cn(styles.ctaBand, "mt-16 px-4 py-16 md:py-20")}>
        <div className="mx-auto max-w-3xl text-center">
          <div className={cn(styles.ctaBadge, "mb-5 inline-flex items-center gap-2 rounded-full px-4 py-2")}>
            <Sparkles className="size-4" aria-hidden="true" />
            <span className="text-xs font-bold uppercase tracking-wider">Join the community</span>
          </div>
          <h2 className="mb-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Don&apos;t miss future events
          </h2>
          <p className="mx-auto mb-8 max-w-xl text-base leading-relaxed text-white/85">
            Stay connected with deessa Foundation and be the first to know about upcoming gatherings, workshops, and community events.
          </p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/events"
              className={cn(
                styles.ctaPrimaryBtn,
                "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-8 py-3 text-sm font-bold shadow-sm transition-transform hover:-translate-y-0.5"
              )}
            >
              Browse all events
            </Link>
            <Link
              href="/get-involved"
              className={cn(
                styles.ctaSecondaryBtn,
                "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-8 py-3 text-sm font-bold transition-colors"
              )}
            >
              Get involved
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════
          MOBILE FLOATING REGISTRATION BAR (< lg)
          ═══════════════════════════════════════════ */}
      <div className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-md shadow-2xl lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-between gap-4">
          {showPricingSidebar ? (
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-black/40">Admission</p>
              <p className="truncate text-base font-black text-black">
                {event.is_free ? (
                  <span className="text-emerald-600">Free</span>
                ) : lowestPrice !== null ? (
                  `NPR ${lowestPrice.toLocaleString()}`
                ) : (
                  "TBA"
                )}
              </p>
            </div>
          ) : (
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-black/40">Status</p>
              <p className="truncate text-sm font-bold text-black">{isPastEvent ? "Event Ended" : "Registration Closed"}</p>
            </div>
          )}

          {isRegistrationClosed ? (
            hasDeclaration && pageConfig.declaration.pdf_url ? (
              <a
                href={pageConfig.declaration.pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-md"
              >
                <FileText className="size-4" />
                <span>Declaration</span>
              </a>
            ) : (
              <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-100 px-4 py-2.5 text-xs font-bold text-black/50">
                <CheckCircle2 className="size-3.5" />
                <span>{isPastEvent ? "Event Ended" : "Closed"}</span>
              </div>
            )
          ) : useExternalRegistration ? (
            <a
              href={registrationHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-primary/20 transition-all active:scale-95"
            >
              <span>{registrationLabel}</span>
              <ArrowUpRight className="size-4" />
            </a>
          ) : (
            <Link
              href={registrationHref}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-primary/20 transition-all active:scale-95"
            >
              <span>{registrationLabel}</span>
              <ArrowRight className="size-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
