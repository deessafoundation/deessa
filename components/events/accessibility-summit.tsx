import React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Camera,
  Clock,
  Download,
  Expand,
  FileText,
  Globe2,
  Map as MapIcon,
  MapPin,
  Navigation,
  Play,
  Sparkles,
  Users,
} from "lucide-react"
import thankYouPoster from "@/public/home/summit/nas-2026-thank-you.jpg"
import videoPoster from "@/public/home/summit/nas-2026-summit-glimpse-poster.jpg"
import { accessibilitySummit as event, type SummitStat } from "@/lib/data/accessibility-summit"
import { PartnersDisplay } from "@/components/shared/partners-display"
import { VideoDialog } from "@/components/homepage/video-dialog"
import { cn } from "@/lib/utils"
import styles from "./accessibility-summit.module.css"

const areas = [
  "Inclusive education",
  "Accessible health services",
  "Social protection",
  "Urban futures",
]

const STAT_ICONS: Record<SummitStat["tone"], typeof Users> = {
  sky: Users,
  sunny: MapPin,
  mint: MapIcon,
  lavender: Globe2,
}

function DeclarationButton({ className }: { className?: string }) {
  return (
    <a
      href={event.declaration.pdfUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Open Pokhara Declaration 2026 PDF (opens in a new tab)"
      className={cn(
        styles.primary,
        "inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2.5 rounded-full px-6 py-3 font-bold text-center",
        className,
      )}
    >
      <FileText className="size-5 shrink-0" aria-hidden="true" />
      <span>Pokhara Declaration</span>
      <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
      <span className="sr-only"> (opens PDF in a new tab)</span>
    </a>
  )
}

function FacebookEventLink({ className }: { className?: string }) {
  return (
    <a
      href={event.facebookUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Explore Nepal Accessibility Summit on Facebook (opens in a new tab)"
      className={cn(
        styles.secondary,
        "inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2.5 rounded-full border-2 px-6 py-3 font-bold text-center",
        className,
      )}
    >
      <span>Explore on Facebook</span>
      <ArrowUpRight className="size-5 shrink-0" aria-hidden="true" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

export function AccessibilitySummit() {
  const hasPhotosLink = Boolean(event.photosUrl.trim())

  return (
    <article aria-labelledby="summit-title" className={cn(styles.page, "overflow-x-hidden")}>
      {/* Hero Section */}
      <section aria-labelledby="summit-title" className={cn(styles.hero, "px-4 pb-10 pt-6 sm:px-8 sm:pb-14 sm:pt-8")}>
        <div className="mx-auto max-w-7xl">
          <Link
            href="/events"
            aria-label="Back to all events"
            className={cn(styles.back, "mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-bold sm:mb-7")}
          >
            <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
            <span>All events</span>
          </Link>

          <div className="mb-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <p className={styles.eyebrow}>Post-Summit Highlights &amp; Outcomes</p>
              <h1
                id="summit-title"
                className={cn(styles.title, "mt-2 text-3xl leading-tight sm:text-4xl md:text-5xl lg:text-6xl")}
              >
                {event.title}
              </h1>
              <p className={cn(styles.muted, "mt-3 max-w-2xl text-base leading-relaxed sm:mt-4 sm:text-lg md:text-xl")}>
                {event.short_description}
              </p>

              {/* Accessible Quick Navigation Jump Links */}
              <nav aria-label="Summit sections quick navigation" className={styles.quickNav}>
                <a href="#summit-overview" className={styles.quickNavLink}>
                  Overview
                </a>
                <a href="#summit-declaration" className={styles.quickNavLink}>
                  Declaration
                </a>
                <a href="#summit-agenda" className={styles.quickNavLink}>
                  Action Agenda
                </a>
                <a href="#summit-glimpses" className={styles.quickNavLink}>
                  Summit Glimpses
                </a>
                <a href="#summit-photos" className={styles.quickNavLink}>
                  Photos
                </a>
                <a href="#summit-partners" className={styles.quickNavLink}>
                  Partners
                </a>
              </nav>
            </div>

            <div className="flex w-full flex-col gap-3 self-stretch sm:w-auto sm:flex-row sm:self-start lg:flex-col lg:self-auto">
              <DeclarationButton />
              <FacebookEventLink />
            </div>
          </div>

          <Image
            src={event.inner_poster}
            width={1600}
            height={609}
            alt="Nepal Accessibility Summit 2026 poster with event information: Accessible Nepal: inclusive education, health, social protection and urban futures. Taking place November 30 to December 1, 2026 in Pokhara, Nepal."
            sizes="(min-width: 1344px) 1280px, 100vw"
            loading="eager"
            priority
            className="h-auto w-full rounded-xl border border-slate-200"
          />

          <dl className={cn(styles.facts, "mt-7 grid grid-cols-1 gap-6 border-t pt-7 sm:grid-cols-2 lg:grid-cols-3")}>
            <div className="flex gap-3">
              <CalendarDays className={cn(styles.factIcon, "mt-1 size-5 shrink-0")} aria-hidden="true" />
              <div>
                <dt className={cn(styles.muted, "text-sm")}>Dates</dt>
                <dd className="mt-1 text-base font-bold sm:text-lg text-slate-900">
                  <time dateTime="2026-11-30">30 November</time>
                  <span aria-hidden="true"> – </span>
                  <span className="sr-only"> to </span>
                  <time dateTime="2026-12-01">1 December 2026</time>
                </dd>
              </div>
            </div>

            <div className="flex gap-3">
              <Clock className={cn(styles.factIcon, "mt-1 size-5 shrink-0")} aria-hidden="true" />
              <div>
                <dt className={cn(styles.muted, "text-sm")}>Two-day summit · Nepal time</dt>
                <dd className="mt-1 text-base font-bold sm:text-lg text-slate-900">
                  8:30 AM – 5:00 PM across two days
                </dd>
              </div>
            </div>

            <div className="flex gap-3 sm:col-span-2 lg:col-span-1">
              <MapPin className={cn(styles.factIcon, "mt-1 size-5 shrink-0")} aria-hidden="true" />
              <div>
                <dt className={cn(styles.muted, "text-sm")}>Location &amp; Venue</dt>
                <dd className="mt-1 text-base font-bold sm:text-lg text-slate-900">{event.venue_name}</dd>
                <dd className={cn(styles.muted, "mt-0.5 text-sm")}>{event.location}</dd>
                <a
                  href={event.venueMapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(styles.link, "mt-1.5 inline-flex items-center gap-1 text-xs font-bold")}
                >
                  <Navigation className="size-3.5" aria-hidden="true" />
                  <span>View venue location on map</span>
                  <span className="sr-only"> (opens Google Maps in a new tab)</span>
                </a>
              </div>
            </div>
          </dl>
        </div>
      </section>

      {/* Summit Impact Stats Strip */}
      <section aria-label="Summit reach at a glance" className={cn(styles.statsBand, "px-4 py-8 sm:px-8 sm:py-10")}>
        <div className="mx-auto max-w-7xl">
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {event.stats.map((stat) => {
              const Icon = STAT_ICONS[stat.tone]
              return (
                <li
                  key={stat.label}
                  data-tone={stat.tone}
                  className={cn(styles.statTile, "flex items-center gap-3.5 p-4 sm:p-5")}
                >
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

      {/* Overview Section */}
      <div id="summit-overview" className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.45fr_1fr] lg:items-start lg:gap-14">
          <section aria-labelledby="why-summit">
            <p className={styles.eyebrow}>Summit Overview</p>
            <h2 id="why-summit" className={cn(styles.title, "mt-2 text-2xl sm:text-3xl md:text-4xl")}>
              From commitments to everyday access.
            </h2>
            <div className={cn(styles.muted, "mt-4 space-y-4 text-base leading-7 sm:mt-5 sm:text-lg sm:leading-8")}>
              <p>
                Nepal has strong constitutional and legal commitments to disability inclusion. Yet many persons with
                disabilities still face persistent barriers in education, healthcare, employment, transport, public
                spaces, and digital communication.
              </p>
              <p>
                Over two days in Pokhara, the summit brought together more than 500 participants across 60+ districts,
                all 7 provinces, and 10 countries — uniting policymakers, persons with lived experience, technical
                experts, and advocates to bridge the gap between policy and daily reality through universal design and
                robust accessibility standards.
              </p>
              <p>
                At the heart of the summit were persons with disabilities, including those with complex and multiple
                disabilities from remote mountainous regions across Nepal.
              </p>
            </div>
          </section>

          <section aria-labelledby="summit-focus" className={cn(styles.partners, "rounded-2xl p-6 sm:p-8")}>
            <p className={styles.eyebrow}>Core Pillars</p>
            <h2 id="summit-focus" className={cn(styles.title, "mt-1.5 text-2xl sm:text-3xl")}>
              What we explored
            </h2>
            <ul className={cn(styles.areas, "mt-4 divide-y")}>
              {areas.map((area, index) => (
                <li key={area} className="flex items-center gap-3.5 py-3.5 text-base font-semibold text-slate-800 sm:py-4 sm:text-lg">
                  <span className={styles.principleNumber} aria-hidden="true">
                    {index + 1}
                  </span>
                  <span>{area}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {/* Pokhara Declaration & Full 10-Point Action Agenda */}
      <section
        id="summit-declaration"
        aria-labelledby="declaration-heading"
        className={cn(styles.tintedSection, "px-4 py-14 sm:px-8 sm:py-20")}
      >
        <div className="mx-auto max-w-7xl space-y-12">
          {/* Declaration Highlight Banner */}
          <div className={cn(styles.declarationBanner, "rounded-3xl p-6 sm:p-10 lg:p-12")}>
            <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-3xl">
                <span className={styles.declarationBadge}>
                  <Sparkles className="size-4 shrink-0" aria-hidden="true" />
                  <span>
                    Official Outcome Document · {event.declaration.issuedDate} · Pokhara
                  </span>
                </span>
                <h2
                  id="declaration-heading"
                  className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[2.625rem]"
                >
                  {event.declaration.title}
                </h2>
                <p lang="ne" className={cn(styles.declarationSubtitle, "mt-1.5 text-lg font-semibold sm:text-xl")}>
                  {event.declaration.nepaliTitle}
                </p>
                <p className={cn(styles.declarationBody, "mt-4 text-base leading-relaxed sm:text-lg")}>
                  {event.declaration.summary}
                </p>
              </div>

              <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row lg:flex-col">
                <a
                  href={event.declaration.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Read full Pokhara Declaration 2026 PDF (opens in a new tab)"
                  className={cn(
                    styles.bannerPrimaryBtn,
                    "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full px-6 py-3 text-sm font-bold sm:text-base",
                  )}
                >
                  <FileText className="size-5 shrink-0" aria-hidden="true" />
                  <span>Read Full Declaration (PDF)</span>
                  <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                <a
                  href={event.declaration.pdfUrl}
                  download="Pokhara-Declaration-2026.pdf"
                  className={cn(
                    styles.bannerSecondaryBtn,
                    "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full px-6 py-3 text-sm font-bold sm:text-base",
                  )}
                >
                  <Download className="size-4 shrink-0" aria-hidden="true" />
                  <span>Download PDF</span>
                </a>
              </div>
            </div>
          </div>

          {/* 10 Guiding Principles */}
          <div>
            <p className={styles.eyebrow}>Guiding Principles · मार्गदर्शक सिद्धान्तहरु</p>
            <h3 className={cn(styles.title, "mt-1.5 text-2xl sm:text-3xl")}>
              Ten principles grounding our collective commitment
            </h3>
            <ol className="mt-5 flex flex-wrap gap-2.5 sm:gap-3">
              {event.declaration.guidingPrinciples.map((principle, idx) => (
                <li key={principle} className={styles.principleChip}>
                  <span className={styles.principleNumber} aria-hidden="true">
                    {idx + 1}
                  </span>
                  <span>{principle}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Full 10-Point Action Agenda */}
          <div id="summit-agenda">
            <div className="max-w-3xl">
              <p lang="ne" className={styles.eyebrow}>मुख्य प्रतिबद्धता तथा आगामी कार्ययोजना</p>
              <h3 className={cn(styles.title, "mt-1.5 text-2xl sm:text-3xl md:text-4xl")}>
                10-Point National Accessibility Agenda
              </h3>
              <p className={cn(styles.muted, "mt-2.5 text-base leading-relaxed sm:text-lg")}>
                These summaries cover all ten commitments in the Pokhara Declaration. The full text is available
                in the Nepali PDF above.
              </p>
            </div>

            <ol className="mt-8 grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
              {event.declaration.actionAgenda.map((item) => (
                <li key={item.number} className={cn(styles.agendaCard, "flex gap-4 p-5 sm:p-6")}>
                  <span className={cn(styles.agendaNumber, "shrink-0")} aria-hidden="true">
                    {item.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h4 className={cn(styles.agendaTitle, "text-lg font-bold leading-snug sm:text-xl")}>
                      {item.title}
                    </h4>
                    <p lang="ne" className={cn(styles.agendaNepali, "mt-1 text-sm font-semibold")}>{item.nepaliTitle}</p>
                    <p className={cn(styles.muted, "mt-2.5 text-sm leading-relaxed sm:text-base")}>{item.summary}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Summit Glimpses & Photos Section */}
      <section
        id="summit-glimpses"
        aria-labelledby="glimpses-heading"
        className="px-4 py-14 sm:px-8 sm:py-20"
      >
        <div className="mx-auto max-w-7xl space-y-10">
          <div className="max-w-3xl">
            <p className={styles.eyebrow}>Glimpses &amp; Highlights</p>
            <h2 id="glimpses-heading" className={cn(styles.title, "mt-1.5 text-2xl sm:text-3xl md:text-4xl")}>
              Relive the Summit
            </h2>
            <p className={cn(styles.muted, "mt-2.5 text-base leading-relaxed sm:text-lg")}>
              Watch highlights from Pokhara with subtitles and Nepali Sign Language.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.25fr_1fr] lg:items-start">
            {/* Summit Glimpse Video Card */}
            <div className={styles.mediaCard}>
              <VideoDialog
                url={event.glimpseVideo.url}
                poster={event.glimpseVideo.poster}
                title={event.glimpseVideo.title}
                description={event.glimpseVideo.description}
                aria-label="Play Nepal Accessibility Summit 2026 glimpse video (with subtitles and Nepali Sign Language)"
                className={cn(styles.videoTrigger, "group")}
              >
                <div className="relative aspect-video w-full">
                  <Image
                    src={videoPoster}
                    alt="Still frame from the Nepal Accessibility Summit 2026 closing glimpse video"
                    placeholder="blur"
                    sizes="(max-width: 1023px) calc(100vw - 32px), 700px"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                  <div className={cn(styles.videoOverlay, "absolute inset-0 flex flex-col items-center justify-center p-6 text-center")}>
                    <span
                      aria-hidden="true"
                      className={cn(
                        styles.playCircle,
                        "flex size-16 items-center justify-center rounded-full sm:size-20",
                      )}
                    >
                      <Play className="ml-1 size-7 fill-current sm:size-8" />
                    </span>
                    <span
                      className={cn(
                        styles.videoLabel,
                        "mt-4 inline-flex items-center rounded-full px-4 py-1.5 text-sm font-bold",
                      )}
                    >
                      Watch Summit Glimpse
                    </span>
                  </div>
                </div>
              </VideoDialog>
              <div className="p-5 sm:p-6">
                <h3 className={cn(styles.title, "text-xl font-bold")}>Summit Closing Glimpse</h3>
                <p className={cn(styles.muted, "mt-1.5 text-sm leading-relaxed sm:text-base")}>
                  Highlights from two inspiring days in Pokhara, featuring voices of participants, speakers, and
                  partners. Includes subtitles and Nepali Sign Language interpretation.
                </p>
              </div>
            </div>

            {/* Thank-You Flyer Card */}
            <div className={styles.mediaCard}>
              <a
                href={thankYouPoster.src}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(styles.flyerLink, "group relative block overflow-hidden")}
              >
                <Image
                  src={thankYouPoster}
                  alt="Nepal Accessibility Summit 2026 thank-you flyer: Together for an inclusive Nepal — 500+ participants from 60+ districts, 7 provinces and 10 countries."
                  placeholder="blur"
                  sizes="(max-width: 1023px) calc(100vw - 32px), 480px"
                  className="h-auto w-full transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
                <span
                  className={cn(
                    styles.flyerChip,
                    "absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold shadow-md",
                  )}
                >
                  <Expand className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>View full size</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </span>
              </a>
              <div className="p-5 sm:p-6">
                <h3 className={cn(styles.title, "text-xl font-bold")}>With Gratitude</h3>
                <p className={cn(styles.muted, "mt-1.5 text-sm leading-relaxed sm:text-base")}>
                  Thank you to every participant, speaker, partner, and volunteer who helped build an accessible and
                  inclusive Nepal.
                </p>
              </div>
            </div>
          </div>

          {/* All Summit Photos Card */}
          <div id="summit-photos" className={cn(styles.photosCard, "p-6 sm:p-8")}>
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <span
                  className={cn(
                    styles.photosIconBox,
                    "flex size-12 shrink-0 items-center justify-center rounded-2xl sm:size-14",
                  )}
                >
                  <Camera className="size-6 sm:size-7" aria-hidden="true" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className={cn(styles.title, "text-xl font-bold sm:text-2xl")}>All Summit Photos</h3>
                    {!hasPhotosLink && (
                      <span
                        className={cn(
                          styles.comingSoonPill,
                          "inline-flex items-center rounded-full px-3 py-0.5 text-xs font-bold",
                        )}
                      >
                        Coming Soon
                      </span>
                    )}
                  </div>
                  <p className={cn(styles.muted, "mt-1.5 max-w-2xl text-sm leading-relaxed sm:text-base")}>
                    {hasPhotosLink
                      ? "Browse and download high-resolution photographs from sessions, panels, cultural moments, and community gatherings across both days of the summit."
                      : "We’ll share the full photo album here when it’s ready."}
                  </p>
                </div>
              </div>

              <div className="shrink-0">
                {hasPhotosLink && (
                  <a
                    href={event.photosUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open all Nepal Accessibility Summit 2026 photos (opens in a new tab)"
                    className={cn(
                      styles.primary,
                      "inline-flex min-h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold",
                    )}
                  >
                    <span>Open Photo Album</span>
                    <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width Finalized Partners & Collaborators Display */}
      <PartnersDisplay id="summit-partners" />
    </article>
  )
}
