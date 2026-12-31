"use client"

import { useMemo, useState } from "react"
import { Pause, Play, ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  GlobalPartnersModal,
  type GlobalPartnerItem,
  type GlobalPartnerCategoryItem,
} from "./global-partners-modal"
import styles from "./global-partners-display.module.css"

interface GlobalPartnersMarqueeProps {
  partners: GlobalPartnerItem[]
  categories: GlobalPartnerCategoryItem[]
  eyebrow?: string
  title?: string
  subtitle?: string
  className?: string
  id?: string
}

const MAX_MARQUEE_PARTNERS = 36
const MIN_ITEMS_PER_ROW = 8

interface RowConfig {
  id: string
  items: Array<{ partner: GlobalPartnerItem; isRepeat: boolean }>
  trackClass: string
}

function padRow(items: GlobalPartnerItem[]): Array<{ partner: GlobalPartnerItem; isRepeat: boolean }> {
  if (items.length === 0) return []
  const result: Array<{ partner: GlobalPartnerItem; isRepeat: boolean }> = items.map((partner) => ({
    partner,
    isRepeat: false,
  }))
  // Repeat gently within a single base track only when there are very few partners,
  // marking repeats aria-hidden & tabIndex=-1 so keyboard/SR users see each partner once.
  let idx = 0
  while (result.length < MIN_ITEMS_PER_ROW) {
    result.push({ partner: items[idx % items.length], isRepeat: true })
    idx++
  }
  return result
}

function buildRows(partners: GlobalPartnerItem[]): RowConfig[] {
  const curated = partners.slice(0, MAX_MARQUEE_PARTNERS)
  if (curated.length === 0) return []

  const row1: GlobalPartnerItem[] = []
  const row2: GlobalPartnerItem[] = []
  const row3: GlobalPartnerItem[] = []

  curated.forEach((partner, index) => {
    const bucket = index % 3
    if (bucket === 0) row1.push(partner)
    else if (bucket === 1) row2.push(partner)
    else row3.push(partner)
  })

  // Always render 3 alternating rows cleanly (if <3 total partners, reuse the curated list).
  const safeRow1 = row1.length > 0 ? row1 : curated
  const safeRow2 = row2.length > 0 ? row2 : curated
  const safeRow3 = row3.length > 0 ? row3 : curated

  return [
    { id: "row-1", items: padRow(safeRow1), trackClass: styles.trackLeftSlow },
    { id: "row-2", items: padRow(safeRow2), trackClass: styles.trackRight },
    { id: "row-3", items: padRow(safeRow3), trackClass: styles.trackLeftFast },
  ]
}

function LogoTile({
  partner,
  isClone,
}: {
  partner: GlobalPartnerItem
  isClone: boolean
}) {
  const inner = (
    <>
      <div className={styles.logoBox}>
        {partner.logoUrl ? (
          <img
            src={partner.logoUrl}
            alt={isClone ? "" : `${partner.name} logo`}
            className={styles.logoImg}
            loading="eager"
            decoding="async"
          />
        ) : (
          <span className={styles.logoFallback}>{partner.name}</span>
        )}
      </div>
      <div className={styles.logoHoverOverlay} aria-hidden="true">
        <span className={styles.logoOverlayName}>{partner.name}</span>
      </div>
    </>
  )

  if (partner.website) {
    return (
      <a
        href={partner.website}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.logoItem}
        title={isClone ? undefined : partner.name}
        tabIndex={isClone ? -1 : undefined}
        aria-hidden={isClone ? true : undefined}
        aria-label={isClone ? undefined : `Visit ${partner.name} website (opens in a new tab)`}
      >
        {inner}
      </a>
    )
  }

  return (
    <div
      className={styles.logoItem}
      title={isClone ? undefined : partner.name}
      aria-hidden={isClone ? true : undefined}
    >
      {inner}
    </div>
  )
}

export function GlobalPartnersMarquee({
  partners,
  categories,
  eyebrow = "OUR PARTNERS",
  title = "Trusted by Organizations Driving Inclusion",
  subtitle = "We collaborate with global institutions, community networks, and allies committed to building a more accessible future.",
  className,
  id = "global-partners-section",
}: GlobalPartnersMarqueeProps) {
  const [isPaused, setIsPaused] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const rows = useMemo(() => buildRows(partners), [partners])
  const viewAllLabel = "View all Partners"

  if (partners.length === 0) return null

  return (
    <section
      id={id}
      className={cn(styles.section, className)}
      aria-labelledby={`${id}-title`}
    >
      <div className={styles.headerContainer}>
        {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
        <h2 id={`${id}-title`} className={styles.title}>
          {title}
        </h2>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>

      <div className={styles.contentStack}>
        {/* Controls placed FIRST in DOM order for keyboard/screen-reader users, visually rendered below marquee */}
        <div className={styles.controls}>
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className={styles.primaryButton}
          >
            <span>{viewAllLabel}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setIsPaused((prev) => !prev)}
            aria-pressed={isPaused}
            data-paused={isPaused ? "true" : "false"}
            aria-label="Pause partner logos marquee"
            title={isPaused ? "Resume scrolling" : "Pause scrolling"}
            className={styles.toggleButton}
          >
            {isPaused ? (
              <Play className="size-4 translate-x-[1px]" aria-hidden="true" />
            ) : (
              <Pause className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* 3-Row Alternating Infinite Marquee (capped at 36 curated partners) */}
        <div
          className={styles.marqueeRegion}
          data-paused={isPaused ? "true" : "false"}
          role="region"
          aria-label="Partner logos showcase"
          aria-describedby={`${id}-sr-summary`}
        >
          <p id={`${id}-sr-summary`} className="sr-only">
            {partners.length > MAX_MARQUEE_PARTNERS
              ? `Showing ${MAX_MARQUEE_PARTNERS} of ${partners.length} partners in a moving showcase. Use the View all Partners button to search the complete list.`
              : `Showing ${partners.length} partner${partners.length === 1 ? "" : "s"} in a moving showcase. Use the Pause button to stop scrolling.`}
          </p>

          <div className={styles.marqueeMask}>
            <div className="flex flex-col gap-4">
              {rows.map((row) => (
                <div key={row.id} className={styles.marqueeRow}>
                  <div className={cn(styles.track, row.trackClass)}>
                    {/* Primary Track */}
                    <div className={styles.trackGroup}>
                      {row.items.map(({ partner, isRepeat }, idx) => (
                        <LogoTile
                          key={`${row.id}-a-${partner.id}-${idx}`}
                          partner={partner}
                          isClone={isRepeat}
                        />
                      ))}
                    </div>
                    {/* Duplicated Track for seamless -50% loop (hidden from SR & keyboard) */}
                    <div
                      className={cn(styles.trackGroup, styles.trackGroupClone)}
                      aria-hidden="true"
                    >
                      {row.items.map(({ partner }, idx) => (
                        <LogoTile
                          key={`${row.id}-b-${partner.id}-${idx}`}
                          partner={partner}
                          isClone={true}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Accessible Full Directory Modal with Live Search */}
      <GlobalPartnersModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        partners={partners}
        title="Our Partners"
      />
    </section>
  )
}
