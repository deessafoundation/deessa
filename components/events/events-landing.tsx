"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowDown,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Clock,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react"
import type { HeroImage } from "@/lib/events/hero"
import type { EventModuleEvent } from "@/lib/types/events-module"
import { cn } from "@/lib/utils"
import { EventsHeroCollage } from "./events-hero-collage"
import styles from "./events-landing.module.css"

export type ListingEvent = Pick<
  EventModuleEvent,
  | "id"
  | "title"
  | "slug"
  | "short_description"
  | "event_date"
  | "event_end_date"
  | "event_time"
  | "location"
  | "venue_name"
  | "image"
  | "banner_url"
  | "category"
  | "is_free"
>

const categories: Record<string, string> = {
  conference: "Conference",
  workshop: "Workshop",
  seminar: "Seminar",
  meetup: "Meetup",
  general: "Event",
}

function dateLabel(date: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(
    new Date(`${date.slice(0, 10)}T12:00:00Z`)
  )
}

function formatDateRangeText(start: string, end?: string | null) {
  const startDate = start.slice(0, 10)
  const endDate = end?.slice(0, 10)
  if (!endDate || endDate <= startDate) {
    return dateLabel(start, { weekday: "short", month: "short", day: "numeric", year: "numeric" })
  }
  const sameYear = startDate.slice(0, 4) === endDate.slice(0, 4)
  const sameMonth = sameYear && startDate.slice(0, 7) === endDate.slice(0, 7)
  if (sameMonth) {
    return `${dateLabel(start, { month: "short" })} ${dateLabel(start, { day: "numeric" })}–${dateLabel(endDate, { day: "numeric" })}, ${dateLabel(start, { year: "numeric" })}`
  }
  if (sameYear) {
    return `${dateLabel(start, { month: "short", day: "numeric" })} – ${dateLabel(endDate, { month: "short", day: "numeric" })}, ${dateLabel(start, { year: "numeric" })}`
  }
  return `${dateLabel(start, { month: "short", day: "numeric", year: "numeric" })} – ${dateLabel(endDate, { month: "short", day: "numeric", year: "numeric" })}`
}

function EventDateBadge({ start, end }: { start: string; end?: string | null }) {
  const startDate = start.slice(0, 10)
  const endDate = end?.slice(0, 10)
  const isMultiDay = Boolean(endDate && endDate > startDate)
  const sameYear = isMultiDay && startDate.slice(0, 4) === endDate!.slice(0, 4)
  const sameMonth = sameYear && startDate.slice(0, 7) === endDate!.slice(0, 7)

  const accessibleRange = isMultiDay
    ? `${dateLabel(start, { weekday: "long", month: "long", day: "numeric", year: "numeric" })} to ${dateLabel(endDate!, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}`
    : dateLabel(start, { weekday: "long", month: "long", day: "numeric", year: "numeric" })

  return (
    <time
      dateTime={startDate}
      aria-label={`Event date: ${accessibleRange}`}
      className={cn(styles.dateBadge, "flex w-20 shrink-0 flex-col items-center justify-center rounded-xl px-2 py-3 text-center")}
    >
      {isMultiDay && !sameMonth ? (
        <>
          <span className="text-xs font-bold uppercase tracking-wider leading-tight">
            {dateLabel(start, { month: "short", day: "numeric" })}
          </span>
          <span aria-hidden="true" className="my-0.5 text-xs opacity-70">
            to
          </span>
          <span className="text-xs font-bold uppercase tracking-wider leading-tight">
            {dateLabel(endDate!, { month: "short", day: "numeric" })}
          </span>
          <span className="mt-1 text-xs opacity-80">{dateLabel(endDate!, { year: "numeric" })}</span>
        </>
      ) : (
        <>
          <span className="text-xs font-bold uppercase tracking-wider">
            {dateLabel(start, { month: "short" })}
          </span>
          <span
            className={cn(
              "font-bold leading-none tracking-tight tabular-nums",
              isMultiDay ? "text-xl mt-0.5" : "text-3xl mt-0.5"
            )}
          >
            {isMultiDay
              ? `${dateLabel(start, { day: "numeric" })}–${dateLabel(endDate!, { day: "numeric" })}`
              : dateLabel(start, { day: "2-digit" })}
          </span>
          <span className="mt-1 text-xs opacity-80">{dateLabel(start, { year: "numeric" })}</span>
        </>
      )}
    </time>
  )
}

function EventImage({
  event,
  featured = false,
  variant = "upcoming",
}: {
  event: ListingEvent
  featured?: boolean
  variant?: "upcoming" | "past"
}) {
  const src = event.image || event.banner_url
  const [failed, setFailed] = useState(false)
  const sizes =
    variant === "upcoming"
      ? "(min-width: 1024px) 44vw, 100vw"
      : "(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw"

  return (
    <div
      className={cn(
        styles.media,
        variant === "past" && styles.pastMedia,
        "relative flex h-full w-full items-center justify-center overflow-hidden"
      )}
    >
      {src && !failed ? (
        <Image
          src={src.startsWith("http") || src.startsWith("/") ? src : `/${src}`}
          alt=""
          aria-hidden="true"
          fill
          unoptimized
          loading={featured ? "eager" : "lazy"}
          sizes={sizes}
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          className={cn(styles.mediaFallback, "flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center")}
          aria-label="Event artwork unavailable"
        >
          <span className={cn(styles.mediaFallbackIcon, "flex size-14 items-center justify-center rounded-2xl border")}>
            <CalendarDays className="size-7" aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold">deessa Foundation</span>
        </div>
      )}
    </div>
  )
}

function EventMeta({
  event,
  showDate = false,
}: {
  event: ListingEvent
  showDate?: boolean
}) {
  const locationText = [event.venue_name, event.location].filter(Boolean).join(" · ") || "Location to be announced"

  return (
    <div className={cn(styles.muted, "space-y-1.5 text-sm leading-6")}>
      {showDate && (
        <p className="flex items-start gap-2">
          <CalendarDays className={cn(styles.accent, "mt-1 size-4 shrink-0")} aria-hidden="true" />
          <span>{formatDateRangeText(event.event_date, event.event_end_date)}</span>
        </p>
      )}
      {event.event_time && (
        <p className="flex items-start gap-2">
          <Clock className={cn(styles.accent, "mt-1 size-4 shrink-0")} aria-hidden="true" />
          <span>{event.event_time}</span>
        </p>
      )}
      <p className="flex items-start gap-2">
        <MapPin className={cn(styles.accent, "mt-1 size-4 shrink-0")} aria-hidden="true" />
        <span className="line-clamp-2">{locationText}</span>
      </p>
    </div>
  )
}

export function EventsLanding({
  events,
  unavailable,
  today,
  heroImages,
}: {
  events: ListingEvent[]
  unavailable: boolean
  today: string
  heroImages?: HeroImage[]
}) {
  const [category, setCategory] = useState("all")
  const [query, setQuery] = useState("")
  const [freeOnly, setFreeOnly] = useState(false)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  const isPast = (event: ListingEvent) => (event.event_end_date || event.event_date).slice(0, 10) < today
  const upcomingTotal = events.filter((event) => !isPast(event))
  const pastTotal = events.filter(isPast)
  const featured = upcomingTotal[0]

  const presentCategories = Object.entries(categories).filter(([key]) =>
    events.some((event) => event.category === key)
  )

  const visible = events.filter(
    (event) =>
      (category === "all" || event.category === category) &&
      (!freeOnly || event.is_free) &&
      `${event.title} ${event.short_description || ""} ${event.location} ${event.venue_name || ""}`
        .toLowerCase()
        .includes(query.trim().toLowerCase())
  )

  const visibleUpcoming = visible.filter((event) => !isPast(event))
  const visiblePast = visible.filter(isPast).sort((a, b) => b.event_date.localeCompare(a.event_date))

  const activeFilterCount = (query.trim() ? 1 : 0) + (category !== "all" ? 1 : 0) + (freeOnly ? 1 : 0)
  const isFilterActive = activeFilterCount > 0

  function resetFilters() {
    setQuery("")
    setCategory("all")
    setFreeOnly(false)
  }

  return (
    <div className={styles.page}>
      {/* Hero Section (untouched) */}
      <section id="events-hero" aria-labelledby="events-title" className={styles.hero}>
        <div className={cn(styles.heroLayout, "relative mx-auto grid items-center")}>
          <div className={cn(styles.heroCopy, "min-w-0")}>
            <p className={styles.foundationLabel}>deessa Foundation</p>
            <h1 id="events-title" className={cn(styles.title, styles.heroTitle, "text-7xl leading-none")}>
              Events
            </h1>
            <p className={cn(styles.title, styles.heroTagline)}>
              Come together.
              <br />
              Grow together.
            </p>
            <p className={cn(styles.muted, styles.heroDescription)}>
              Workshops, seminars, and community gatherings that create a more inclusive and understanding society.
            </p>
            <div className={cn(styles.heroActions, "flex flex-wrap gap-3")}>
              <a
                href="#events-calendar"
                className={cn(
                  styles.primary,
                  "inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-3 rounded-full px-5 py-2.5 text-sm font-bold"
                )}
              >
                <span>Explore events</span>
                <ArrowDown className="size-4" aria-hidden="true" />
              </a>
              <Link
                href="/contact"
                className={cn(
                  styles.secondary,
                  "inline-flex min-h-11 w-full sm:w-auto items-center justify-center gap-3 rounded-full border px-5 py-2.5 text-sm font-bold"
                )}
              >
                <span>Host an event with us</span>
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <EventsHeroCollage images={heroImages} />
        </div>
      </section>

      {/* Calendar & Listings Section */}
      <section
        id="events-calendar"
        aria-labelledby="calendar-heading"
        className={cn(styles.calendar, "scroll-mt-24 py-8 sm:py-12")}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Compact header + jump bar */}
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 id="calendar-heading" className={cn(styles.title, "text-3xl leading-tight sm:text-4xl")}>
                Events calendar
              </h2>
              <p className={cn(styles.muted, "mt-1.5 text-base leading-7")}>
                Find your next gathering, or look back on moments our community has shared.
              </p>
            </div>

            <nav aria-label="Jump to events by date" className={cn(styles.jumpBar, "w-fit")}>
              <a
                href="#upcoming"
                data-period="upcoming"
                className={cn(
                  styles.jumpLink,
                  "inline-flex min-h-10 items-center gap-2.5 rounded-full px-4 py-1.5 text-sm font-bold"
                )}
              >
                <span>Upcoming</span>
                <span className={cn(styles.jumpCount, "rounded-full px-2 py-0.5 text-xs font-bold tabular-nums")}>
                  {unavailable ? "—" : isFilterActive ? visibleUpcoming.length : upcomingTotal.length}
                </span>
              </a>
              <a
                href="#past"
                data-period="past"
                className={cn(
                  styles.jumpLink,
                  "inline-flex min-h-10 items-center gap-2.5 rounded-full px-4 py-1.5 text-sm font-bold"
                )}
              >
                <span>Past events</span>
                <span className={cn(styles.jumpCount, "rounded-full px-2 py-0.5 text-xs font-bold tabular-nums")}>
                  {unavailable ? "—" : isFilterActive ? visiblePast.length : pastTotal.length}
                </span>
              </a>
            </nav>
          </div>

          {/* Search & filter bar: inline on desktop, collapsible on mobile */}
          {events.length > 1 && (
            <div className={cn(styles.filterContainer, "mb-8 overflow-hidden rounded-2xl border")}>
              {/* Mobile toggle header */}
              <div className="flex items-center justify-between gap-3 p-3.5 md:hidden">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((prev) => !prev)}
                  aria-expanded={mobileFiltersOpen || isFilterActive}
                  aria-controls="events-filter-panel"
                  className={cn(
                    styles.filterToggle,
                    "inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full px-4 text-sm font-bold"
                  )}
                >
                  <SlidersHorizontal className="size-4 shrink-0" aria-hidden="true" />
                  <span>Search & filter</span>
                  {activeFilterCount > 0 && (
                    <span className={cn(styles.filterBadge, "inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-bold tabular-nums")}>
                      {activeFilterCount}
                    </span>
                  )}
                  <ChevronDown
                    className={cn(
                      "size-4 shrink-0 transition-transform duration-200",
                      (mobileFiltersOpen || isFilterActive) && "rotate-180"
                    )}
                    aria-hidden="true"
                  />
                </button>
                {isFilterActive && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className={cn(styles.textLink, "inline-flex min-h-11 cursor-pointer items-center gap-1.5 px-2 text-xs font-bold")}
                  >
                    <span>Reset</span>
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Filter controls panel */}
              <div
                id="events-filter-panel"
                className={cn(
                  styles.filterDivider,
                  mobileFiltersOpen || isFilterActive ? "block border-t md:border-t-0" : "hidden md:block",
                  "p-3.5 sm:p-4"
                )}
              >
                <div className="flex flex-col gap-3.5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-1">
                      <div className="relative w-full sm:max-w-sm">
                        <label htmlFor="event-search" className="sr-only">
                          Search events by name, description, or location
                        </label>
                        <Search
                          className={cn(styles.muted, "pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2")}
                          aria-hidden="true"
                        />
                        <input
                          id="event-search"
                          type="search"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder="Search events or places"
                          className={cn(styles.input, "min-h-11 w-full rounded-xl border py-2.5 pl-10 pr-11 text-sm sm:text-base")}
                        />
                        {query && (
                          <button
                            type="button"
                            onClick={() => setQuery("")}
                            className={cn(
                              styles.clearSearchBtn,
                              "absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg"
                            )}
                            aria-label="Clear search input"
                          >
                            <X className="size-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      <label
                        className={cn(
                          styles.freeToggle,
                          "inline-flex min-h-11 w-fit cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 text-sm font-bold select-none"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={freeOnly}
                          onChange={(e) => setFreeOnly(e.target.checked)}
                          className="size-4 rounded"
                        />
                        <span>Free events only</span>
                      </label>
                    </div>

                    {isFilterActive && (
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span className={cn(styles.muted, "text-xs font-bold tabular-nums sm:text-sm")}>
                          Showing {visible.length} of {events.length}
                        </span>
                        <button
                          type="button"
                          onClick={resetFilters}
                          className={cn(
                            styles.textLink,
                            "hidden md:inline-flex min-h-10 cursor-pointer items-center gap-1.5 px-2 text-sm font-bold"
                          )}
                        >
                          <span>Reset filters</span>
                          <X className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>

                  {presentCategories.length > 1 && (
                    <div
                      className="flex w-full items-center gap-2 overflow-x-auto pb-0.5 pt-0.5"
                      role="group"
                      aria-label="Filter by event type"
                    >
                      <button
                        type="button"
                        onClick={() => setCategory("all")}
                        aria-pressed={category === "all"}
                        className={cn(
                          styles.filter,
                          "min-h-10 shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-xs font-bold sm:text-sm"
                        )}
                      >
                        All types
                      </button>
                      {presentCategories.map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setCategory(key)}
                          aria-pressed={category === key}
                          className={cn(
                            styles.filter,
                            "min-h-10 shrink-0 cursor-pointer rounded-full border px-4 py-1.5 text-xs font-bold sm:text-sm"
                          )}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
            {unavailable
              ? "Events could not be loaded."
              : `${visibleUpcoming.length} upcoming and ${visiblePast.length} past events${isFilterActive ? " matching your filters" : ""}`}
          </p>

          {/* Upcoming Events Section */}
          <section id="upcoming" aria-labelledby="upcoming-heading" className={cn(styles.eventSection, "scroll-mt-24")}>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className={cn(styles.muted, "mb-1.5 text-xs font-bold uppercase tracking-widest")}>
                  Join the community
                </p>
                <h2 id="upcoming-heading" className={cn(styles.title, "text-2xl sm:text-3xl")}>
                  Upcoming events
                </h2>
              </div>
              {!unavailable && (
                <span className={cn(styles.sectionCount, "rounded-full px-3.5 py-1 text-xs font-bold tabular-nums sm:text-sm")}>
                  {visibleUpcoming.length} {visibleUpcoming.length === 1 ? "event" : "events"}
                  {isFilterActive ? " found" : ""}
                </span>
              )}
            </div>

            {visibleUpcoming.length ? (
              <ul className="space-y-6" aria-label="Upcoming events listings">
                {visibleUpcoming.map((event) => {
                  const isLive = event.event_date.slice(0, 10) <= today
                  return (
                    <li key={event.id}>
                      <article
                        className={cn(
                          styles.eventRow,
                          "group relative grid min-w-0 overflow-hidden rounded-2xl border lg:grid-cols-[0.85fr_1.15fr]"
                        )}
                      >
                        <div className="relative aspect-[16/10] sm:aspect-video lg:aspect-auto min-h-52 sm:min-h-60 lg:min-h-full overflow-hidden">
                          <EventImage
                            key={`${event.id}-${event.image}`}
                            event={event}
                            featured={event.id === featured?.id}
                            variant="upcoming"
                          />
                        </div>
                        <div className="min-w-0 p-5 sm:p-6 lg:p-7">
                          <div className={cn(styles.summary, "flex items-start gap-5")}>
                            <EventDateBadge start={event.event_date} end={event.event_end_date} />
                            <div className="min-w-0 flex-1">
                              <div className="mb-3 flex flex-wrap items-center gap-2">
                                <span
                                  data-status={isLive ? "live" : "upcoming"}
                                  className={cn(
                                    styles.eventStatus,
                                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold"
                                  )}
                                >
                                  {isLive && <span className={styles.liveDot} aria-hidden="true" />}
                                  <span>{isLive ? "Happening now" : "Upcoming"}</span>
                                </span>
                                <span className={cn(styles.categoryChip, "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold")}>
                                  {categories[event.category] || "Event"}
                                </span>
                                {event.is_free && (
                                  <span className={cn(styles.freeChip, "inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold")}>
                                    Free entry
                                  </span>
                                )}
                              </div>

                              <h3 className={cn(styles.title, "text-2xl leading-tight sm:text-3xl")}>
                                <Link
                                  href={`/events/${event.slug}`}
                                  className={cn(styles.eventTitle, "hover:underline after:absolute after:inset-0 after:z-0")}
                                >
                                  {event.title}
                                </Link>
                              </h3>

                              {event.short_description && (
                                <p className={cn(styles.muted, "mb-4 mt-2.5 line-clamp-3 text-base leading-7")}>
                                  {event.short_description}
                                </p>
                              )}

                              <EventMeta event={event} />

                              <div className="mt-5 flex flex-wrap items-center gap-3">
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    styles.primary,
                                    styles.primaryCta,
                                    "inline-flex min-h-11 items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-bold"
                                  )}
                                >
                                  <span>View event details</span>
                                  <ArrowUpRight className="size-4" aria-hidden="true" />
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </article>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className={cn(styles.empty, "rounded-2xl border border-dashed px-6 py-10 text-center")}>
                <span className={cn(styles.emptyIcon, "mx-auto mb-4 flex size-12 items-center justify-center rounded-full")}>
                  <CalendarDays className="size-6" aria-hidden="true" />
                </span>
                <h3 className={cn(styles.title, "text-xl sm:text-2xl")}>
                  {unavailable
                    ? "We couldn’t load the events."
                    : isFilterActive
                      ? "No upcoming gatherings match just yet."
                      : "More moments together are on the way."}
                </h3>
                <p className={cn(styles.muted, "mx-auto mt-2.5 max-w-lg text-sm leading-7 sm:text-base")}>
                  {unavailable
                    ? "Try refreshing the page to load the latest schedule, or contact us if this keeps happening."
                    : isFilterActive
                      ? "Try another event type or clear your filters to see everything scheduled."
                      : "Check back soon for new dates, or browse past events to see how our community gathers."}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  {unavailable && (
                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className={cn(
                        styles.primary,
                        "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold"
                      )}
                    >
                      <RefreshCw className="size-4" aria-hidden="true" />
                      <span>Try again</span>
                    </button>
                  )}
                  {isFilterActive && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className={cn(
                        styles.secondary,
                        "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-bold"
                      )}
                    >
                      <span>Clear filters</span>
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  )}
                  {!unavailable && !isFilterActive && pastTotal.length > 0 && (
                    <a
                      href="#past"
                      className={cn(
                        styles.secondary,
                        "inline-flex min-h-11 items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-bold"
                      )}
                    >
                      <span>Browse past events</span>
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Past Events Archive Grid */}
          <section
            id="past"
            aria-labelledby="past-heading"
            className={cn(styles.eventSection, styles.pastSection, "scroll-mt-24")}
          >
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className={cn(styles.muted, "mb-1.5 text-xs font-bold uppercase tracking-widest")}>
                  Our shared moments
                </p>
                <h2 id="past-heading" className={cn(styles.title, "text-2xl sm:text-3xl")}>
                  Past events
                </h2>
              </div>
              {!unavailable && (
                <span className={cn(styles.sectionCount, "rounded-full px-3.5 py-1 text-xs font-bold tabular-nums sm:text-sm")}>
                  {visiblePast.length} {visiblePast.length === 1 ? "event" : "events"}
                  {isFilterActive ? " found" : ""}
                </span>
              )}
            </div>

            {visiblePast.length ? (
              <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3" aria-label="Past events archive">
                {visiblePast.map((event) => (
                  <li key={event.id} className="flex">
                    <article
                      className={cn(
                        styles.pastCard,
                        "group relative flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border"
                      )}
                    >
                      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden">
                        <EventImage key={`${event.id}-${event.image}`} event={event} variant="past" />
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <div className="mb-2.5 flex flex-wrap items-center gap-2">
                          <span
                            data-status="past"
                            className={cn(
                              styles.eventStatus,
                              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold"
                            )}
                          >
                            Past event
                          </span>
                          <span className={cn(styles.categoryChip, "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold")}>
                            {categories[event.category] || "Event"}
                          </span>
                        </div>

                        <h3 className={cn(styles.title, "text-xl leading-snug")}>
                          <Link
                            href={`/events/${event.slug}`}
                            className={cn(styles.eventTitle, "hover:underline after:absolute after:inset-0 after:z-0")}
                          >
                            {event.title}
                          </Link>
                        </h3>

                        {event.short_description && (
                          <p className={cn(styles.muted, "mt-2 line-clamp-2 text-sm leading-6")}>
                            {event.short_description}
                          </p>
                        )}

                        <div className="mt-3.5">
                          <EventMeta event={event} showDate />
                        </div>

                        <div className="mt-auto pt-5">
                          <span
                            aria-hidden="true"
                            className={cn(
                              styles.secondary,
                              styles.secondaryCta,
                              "inline-flex min-h-10 items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold sm:text-sm"
                            )}
                          >
                            <span>Explore recap</span>
                            <ArrowUpRight className="size-4" aria-hidden="true" />
                          </span>
                        </div>
                      </div>
                    </article>
                  </li>
                ))}
              </ul>
            ) : (
              <div className={cn(styles.empty, "rounded-2xl border border-dashed px-6 py-10 text-center")}>
                <span className={cn(styles.emptyIcon, "mx-auto mb-4 flex size-12 items-center justify-center rounded-full")}>
                  <Sparkles className="size-6" aria-hidden="true" />
                </span>
                <h3 className={cn(styles.title, "text-xl sm:text-2xl")}>
                  {unavailable
                    ? "We couldn’t load past events."
                    : isFilterActive
                      ? "No past events match your filters."
                      : "Our shared moments will live here."}
                </h3>
                <p className={cn(styles.muted, "mx-auto mt-2.5 max-w-lg text-sm leading-7 sm:text-base")}>
                  {unavailable
                    ? "Refresh the page to try again, or contact us for help."
                    : isFilterActive
                      ? "Try clearing your search or choosing another event type."
                      : "Once events have taken place, you’ll find them here to look back on."}
                </p>
                {isFilterActive && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className={cn(
                      styles.secondary,
                      "mt-5 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-bold"
                    )}
                  >
                    <span>Clear filters</span>
                    <X className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </section>

      {/* Collaborate & Host Section */}
      <section aria-labelledby="join-heading" className={cn(styles.joinSection, "py-10 sm:py-14")}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div
            className={cn(
              styles.join,
              "flex flex-col justify-between gap-6 rounded-2xl border p-6 sm:flex-row sm:items-center sm:p-9"
            )}
          >
            <div className="max-w-2xl">
              <p className={cn(styles.muted, "mb-1.5 text-xs font-bold uppercase tracking-widest")}>
                Collaborate with deessa
              </p>
              <h2 id="join-heading" className={cn(styles.title, "text-2xl sm:text-3xl")}>
                Have an idea worth bringing together?
              </h2>
              <p className={cn(styles.muted, "mt-2 text-base leading-7")}>
                Partner with us to create a meaningful workshop, seminar, or community gathering.
              </p>
            </div>
            <Link
              href="/contact"
              className={cn(
                styles.primary,
                "inline-flex min-h-12 w-full sm:w-auto shrink-0 items-center justify-center gap-2.5 rounded-full px-6 py-3 text-sm font-bold sm:text-base"
              )}
            >
              <span>Propose an event</span>
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
