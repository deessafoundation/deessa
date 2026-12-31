"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Pause, Play, ArrowRight, ExternalLink } from "lucide-react"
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

const MIN_ITEMS_PER_ROW = 8

interface RowConfig {
  id: string
  items: Array<{ partner: GlobalPartnerItem; isRepeat: boolean }>
  trackClass: string
  durationSeconds: number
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
  if (partners.length === 0) return []

  const row1: GlobalPartnerItem[] = []
  const row2: GlobalPartnerItem[] = []
  const row3: GlobalPartnerItem[] = []

  // Split ALL partners evenly across 3 rows (preserving alphabetical order top-to-bottom)
  partners.forEach((partner, index) => {
    const bucket = index % 3
    if (bucket === 0) row1.push(partner)
    else if (bucket === 1) row2.push(partner)
    else row3.push(partner)
  })

  // Always render 3 alternating rows cleanly (if <3 total partners, reuse the list).
  const safeRow1 = padRow(row1.length > 0 ? row1 : partners)
  const safeRow2 = padRow(row2.length > 0 ? row2 : partners)
  const safeRow3 = padRow(row3.length > 0 ? row3 : partners)

  // Scale loop duration dynamically with row length so visual speed stays calm and readable
  return [
    {
      id: "row-1",
      items: safeRow1,
      trackClass: styles.trackLeftSlow,
      durationSeconds: Math.max(35, Math.round(safeRow1.length * 4.2)),
    },
    {
      id: "row-2",
      items: safeRow2,
      trackClass: styles.trackRight,
      durationSeconds: Math.max(42, Math.round(safeRow2.length * 4.8)),
    },
    {
      id: "row-3",
      items: safeRow3,
      trackClass: styles.trackLeftFast,
      durationSeconds: Math.max(30, Math.round(safeRow3.length * 3.8)),
    },
  ]
}

function LogoTile({
  tileKey,
  partner,
  isClone,
  isActive,
  onTouchActivate,
}: {
  tileKey: string
  partner: GlobalPartnerItem
  isClone: boolean
  isActive: boolean
  onTouchActivate: (tileKey: string) => void
}) {
  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    if (typeof window === "undefined") return
    const isTouchNoHover = window.matchMedia("(hover: none)").matches
    if (!isTouchNoHover) return

    // First tap on touch devices: reveal full color + name bar and pause marquee.
    // Second tap on the same active card: allow normal link navigation.
    if (!isActive) {
      e.preventDefault()
      onTouchActivate(tileKey)
    }
  }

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
            fetchPriority={isClone ? "low" : "auto"}
            draggable={false}
          />
        ) : (
          <span className={styles.logoFallback}>{partner.name}</span>
        )}
      </div>
      <div className={styles.logoHoverOverlay} aria-hidden="true">
        <span className={styles.logoOverlayName}>{partner.name}</span>
        {partner.website && isActive && (
          <ExternalLink className={styles.logoOverlayIcon} />
        )}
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
        data-active={isActive ? "true" : "false"}
        onClick={handleClick}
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
      data-active={isActive ? "true" : "false"}
      onClick={handleClick}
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
  const [activeTileKey, setActiveTileKey] = useState<string | null>(null)
  const marqueeRegionRef = useRef<HTMLDivElement>(null)

  // Tapping outside any logo card (including gaps/margins or elsewhere on the page)
  // clears the active touch selection and resumes scrolling.
  useEffect(() => {
    if (!activeTileKey) return
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null
      if (!target || !marqueeRegionRef.current) {
        setActiveTileKey(null)
        return
      }
      const clickedTile = target.closest(`.${styles.logoItem}`)
      if (!clickedTile || !marqueeRegionRef.current.contains(clickedTile)) {
        setActiveTileKey(null)
      }
    }
    document.addEventListener("pointerdown", handleOutside)
    return () => document.removeEventListener("pointerdown", handleOutside)
  }, [activeTileKey])

  const effectivePaused = isPaused || activeTileKey !== null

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

        {/* 3-Row Alternating Infinite Marquee (all partners split evenly across 3 rows) */}
        <div
          ref={marqueeRegionRef}
          className={styles.marqueeRegion}
          data-paused={effectivePaused ? "true" : "false"}
          role="region"
          aria-label="Partner logos showcase"
          aria-describedby={`${id}-sr-summary`}
        >
          <p id={`${id}-sr-summary`} className="sr-only">
            {`Showing all ${partners.length} partner${partners.length === 1 ? "" : "s"} in a moving 3-row showcase. Use the Pause button to stop scrolling, or View all Partners to search the list.`}
          </p>

          <div className={styles.marqueeMask}>
            <div className="flex flex-col gap-4">
              {rows.map((row) => (
                <div key={row.id} className={styles.marqueeRow}>
                  <div
                    className={cn(styles.track, row.trackClass)}
                    style={{ animationDuration: `${row.durationSeconds}s` }}
                  >
                    {/* Primary Track */}
                    <div className={styles.trackGroup}>
                      {row.items.map(({ partner, isRepeat }, idx) => {
                        const tileKey = `${row.id}-a-${partner.id}-${idx}`
                        return (
                          <LogoTile
                            key={tileKey}
                            tileKey={tileKey}
                            partner={partner}
                            isClone={isRepeat}
                            isActive={activeTileKey === tileKey}
                            onTouchActivate={setActiveTileKey}
                          />
                        )
                      })}
                    </div>
                    {/* Duplicated Track for seamless -50% loop (hidden from SR & keyboard) */}
                    <div
                      className={cn(styles.trackGroup, styles.trackGroupClone)}
                      aria-hidden="true"
                    >
                      {row.items.map(({ partner }, idx) => {
                        const tileKey = `${row.id}-b-${partner.id}-${idx}`
                        return (
                          <LogoTile
                            key={tileKey}
                            tileKey={tileKey}
                            partner={partner}
                            isClone={true}
                            isActive={activeTileKey === tileKey}
                            onTouchActivate={setActiveTileKey}
                          />
                        )
                      })}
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
