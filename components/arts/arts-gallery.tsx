"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import {
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Link2,
  Maximize2,
  Search,
  Shuffle,
  Sparkles,
  Star,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  ARTWORK_COLLECTION_LABELS,
  ARTWORK_COLLECTIONS,
  artworkAnchor,
  getArtworkCollection,
  isNewArtwork,
  type Artwork,
  type ArtworkCollection,
} from "@/lib/arts/types"
import { ArtColourDots, ArtDoodle, ArtTape, type ArtTapeColor } from "./art-decor"
import styles from "./arts.module.css"

const pad = (n: number) => String(n).padStart(2, "0")

// Taped-polaroid cards (homepage art language): a slight tilt and tape colour by position.
const CARD_TILTS = ["-rotate-[1.25deg]", "rotate-[1deg]", "-rotate-[0.5deg]"]
const CARD_TAPES: ArtTapeColor[] = ["yellow", "blue", "cream"]

const PAGE_SIZE = 9

type SortKey = "curated" | "newest" | "oldest" | "az"
type Density = "cozy" | "compact"
type CollectionFilter = "all" | ArtworkCollection

const iconButton = cn(
  styles.iconBtn,
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0B5F8A]",
  "transition-colors duration-200 hover:border-[#3FABDE] hover:bg-[#E8F6FC] disabled:cursor-not-allowed disabled:opacity-40",
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#3FABDE]/45",
)

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "curated", label: "Curated order" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "az", label: "Title A–Z" },
]

export function ArtsGallery({ artworks }: { artworks: Artwork[] }) {
  const [query, setQuery] = useState("")
  const [collection, setCollection] = useState<CollectionFilter>("all")
  const [sort, setSort] = useState<SortKey>("curated")
  const [density, setDensity] = useState<Density>("cozy")
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)
  const [showBackTop, setShowBackTop] = useState(false)
  const touchStart = useRef<number | null>(null)
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([])
  const stripRef = useRef<HTMLDivElement | null>(null)

  const total = artworks.length

  // Original (curated) position per piece — the stable tiebreak for every sort,
  // and the order the lightbox deep links resolve against.
  const curatedIndexById = useMemo(() => {
    const map = new Map<string, number>()
    artworks.forEach((artwork, index) => map.set(artwork.id, index))
    return map
  }, [artworks])

  const collectionById = useMemo(() => {
    const map = new Map<string, ArtworkCollection>()
    artworks.forEach((artwork) => map.set(artwork.id, getArtworkCollection(artwork)))
    return map
  }, [artworks])

  const collectionCounts = useMemo(() => {
    const counts = new Map<ArtworkCollection, number>()
    for (const value of collectionById.values()) counts.set(value, (counts.get(value) ?? 0) + 1)
    return ARTWORK_COLLECTIONS.filter((key) => (counts.get(key) ?? 0) > 0).map((key) => ({
      key,
      label: ARTWORK_COLLECTION_LABELS[key],
      count: counts.get(key) ?? 0,
    }))
  }, [collectionById])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = artworks.filter((artwork) => {
      if (collection !== "all" && collectionById.get(artwork.id) !== collection) return false
      if (!q) return true
      const haystack = `${artwork.title} ${artwork.credit} ${artwork.alt} ${artwork.description ?? ""}`.toLowerCase()
      return q.split(/\s+/).every((token) => haystack.includes(token))
    })

    const byCurated = (a: Artwork, b: Artwork) =>
      (curatedIndexById.get(a.id) ?? 0) - (curatedIndexById.get(b.id) ?? 0)
    const createdTime = (a: Artwork) => {
      const time = a.createdAt ? new Date(a.createdAt).getTime() : 0
      return Number.isNaN(time) ? 0 : time
    }

    switch (sort) {
      case "newest":
        return [...list].sort((a, b) => createdTime(b) - createdTime(a) || byCurated(a, b))
      case "oldest":
        return [...list].sort((a, b) => createdTime(a) - createdTime(b) || byCurated(a, b))
      case "az":
        return [...list].sort((a, b) => a.title.localeCompare(b.title) || byCurated(a, b))
      default:
        return list
    }
  }, [artworks, collection, collectionById, curatedIndexById, query, sort])

  const filteredTotal = filtered.length
  const visible = filtered.slice(0, visibleCount)
  const current = openIndex !== null ? filtered[openIndex] : undefined
  const isFiltered = query.trim() !== "" || collection !== "all" || sort !== "curated"

  const setHash = useCallback((id: string | null) => {
    const url = new URL(window.location.href)
    url.hash = id ? artworkAnchor(id) : ""
    window.history.replaceState(window.history.state, "", url.toString())
  }, [])

  const open = useCallback(
    (index: number) => {
      setOpenIndex(index)
      setHash(filtered[index]?.id ?? null)
    },
    [filtered, setHash],
  )

  const close = useCallback(() => {
    setOpenIndex(null)
    setHash(null)
  }, [setHash])

  const step = useCallback(
    (delta: number) => {
      setOpenIndex((i) => {
        if (i === null || filteredTotal < 2) return i
        const next = (i + delta + filteredTotal) % filteredTotal
        setHash(filtered[next]?.id ?? null)
        return next
      })
    },
    [filtered, filteredTotal, setHash],
  )

  const resetToFirstPage = useCallback(() => setVisibleCount(PAGE_SIZE), [])

  const handleQuery = (value: string) => {
    setQuery(value)
    resetToFirstPage()
    if (openIndex !== null) close()
  }

  const handleCollection = (value: CollectionFilter) => {
    setCollection(value)
    resetToFirstPage()
    if (openIndex !== null) close()
  }

  const handleSort = (value: SortKey) => {
    setSort(value)
    resetToFirstPage()
    if (openIndex !== null) close()
  }

  const clearFilters = useCallback(() => {
    setQuery("")
    setCollection("all")
    setSort("curated")
    setVisibleCount(PAGE_SIZE)
    if (openIndex !== null) close()
  }, [close, openIndex])

  const openRandom = useCallback(() => {
    if (artworks.length === 0) return
    // With an empty filter result there is nothing to pick — reset to the
    // full curated list first so the lightbox index lines up on re-render.
    const pool = filteredTotal > 0 ? filtered : artworks
    if (filteredTotal === 0) {
      setQuery("")
      setCollection("all")
      setSort("curated")
    }
    let next = Math.floor(Math.random() * pool.length)
    if (pool.length > 1 && openIndex !== null && next === openIndex) next = (next + 1) % pool.length
    // The picked piece may sit beyond the revealed pages — reveal up to it.
    setVisibleCount((count) => Math.max(count, PAGE_SIZE, next + 1))
    setOpenIndex(next)
    setHash(pool[next].id)
  }, [artworks, filtered, filteredTotal, openIndex, setHash])

  const copyLink = useCallback(async () => {
    if (!current) return
    const url = new URL(window.location.href)
    url.hash = artworkAnchor(current.id)
    try {
      await navigator.clipboard.writeText(url.toString())
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }, [current])

  // Reset the "copied" tick whenever the open piece changes.
  useEffect(() => {
    setCopied(false)
  }, [openIndex])

  // Deep links: /arts#artwork-{id} opens that piece (homepage cards use this).
  // Resolve against the full curated list and clear filters so the lightbox
  // index always matches the list the user sees on close.
  useEffect(() => {
    const syncFromHash = () => {
      const id = window.location.hash.replace(/^#artwork-/, "")
      const index = artworks.findIndex((a) => a.id === id)
      if (index >= 0) {
        setQuery("")
        setCollection("all")
        setSort("curated")
        setVisibleCount((count) => Math.max(count, PAGE_SIZE, index + 1))
        setOpenIndex(index)
      }
    }
    syncFromHash()
    window.addEventListener("hashchange", syncFromHash)
    return () => window.removeEventListener("hashchange", syncFromHash)
  }, [artworks])

  // Reveal the floating "back to top" only after the user has scrolled a while.
  useEffect(() => {
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      window.requestAnimationFrame(() => {
        setShowBackTop(window.scrollY > 900)
        ticking = false
      })
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // Keep the active filmstrip thumbnail centred inside its own strip.
  // Scroll only the strip container — scrollIntoView would also drag the
  // whole (mobile, vertically scrolling) lightbox down to the thumbnails.
  useEffect(() => {
    if (openIndex === null) return
    const strip = stripRef.current
    const thumb = thumbRefs.current[openIndex]
    if (!strip || !thumb) return
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    strip.scrollTo({
      left: Math.max(0, thumb.offsetLeft - (strip.clientWidth - thumb.clientWidth) / 2),
      behavior: reduced ? "auto" : "smooth",
    })
  }, [openIndex])

  const scrollToTop = () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (filteredTotal < 2) return
    if (e.key === "ArrowRight") {
      e.preventDefault()
      step(1)
    } else if (e.key === "ArrowLeft") {
      e.preventDefault()
      step(-1)
    }
  }

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStart.current === null || filteredTotal < 2) return
    const dx = e.changedTouches[0].clientX - touchStart.current
    touchStart.current = null
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1)
  }

  const compact = density === "compact"
  const gridSizes = compact
    ? "(min-width: 1280px) 300px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
    : "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"

  return (
    <>
      {/* ── Discovery toolbar ─────────────────────────────────────────── */}
      <div className={cn(styles.toolbar, "sticky top-[68px] z-30 mb-6 rounded-2xl p-3 sm:mb-8 sm:p-4")}>
        <form
          role="search"
          aria-label="Search the artwork collection"
          className="flex flex-col gap-3 lg:flex-row lg:items-center"
          onSubmit={(e) => e.preventDefault()}
        >
          <div className="relative flex-1">
            <label htmlFor="arts-search" className="sr-only">
              Search by title or artist
            </label>
            <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">
              <Search className="h-5 w-5" />
            </span>
            <input
              id="arts-search"
              type="search"
              value={query}
              onChange={(e) => handleQuery(e.target.value)}
              placeholder="Search a title or artist…"
              autoComplete="off"
              className={cn(styles.fieldInput, styles.searchField, "w-full text-base")}
            />
            {query && (
              <button
                type="button"
                onClick={() => handleQuery("")}
                aria-label="Clear search"
                className={cn(styles.iconBtn, "absolute right-1 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-[#0B5F8A]")}
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div>
              <label htmlFor="arts-sort" className="sr-only">
                Sort artworks
              </label>
              <select
                id="arts-sort"
                value={sort}
                onChange={(e) => handleSort(e.target.value as SortKey)}
                className={cn(styles.fieldSelect, "w-full text-base sm:w-auto")}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div role="group" aria-label="Gallery density" className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Cozy view"
                aria-pressed={!compact}
                data-active={!compact}
                onClick={() => setDensity("cozy")}
                className={cn(styles.controlBtn, "text-sm sm:text-base")}
              >
                <Sparkles aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span aria-hidden="true" className="hidden min-[420px]:inline">
                  Cozy
                </span>
              </button>
              <button
                type="button"
                aria-label="Compact view"
                aria-pressed={compact}
                data-active={compact}
                onClick={() => setDensity("compact")}
                className={cn(styles.controlBtn, "text-sm sm:text-base")}
              >
                <LayoutGrid aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span aria-hidden="true" className="hidden min-[420px]:inline">
                  Compact
                </span>
              </button>
            </div>

            <button
              type="button"
              aria-label="Surprise me — open a random artwork"
              onClick={openRandom}
              className={cn(styles.controlBtn, "text-sm sm:text-base")}
            >
              <Shuffle aria-hidden="true" className="h-5 w-5 shrink-0" />
              <span aria-hidden="true" className="hidden min-[420px]:inline">
                Surprise me
              </span>
            </button>
          </div>
        </form>

        {collectionCounts.length > 1 && (
          <div
            role="group"
            aria-label="Filter by collection"
            className={cn(styles.noScrollbar, "-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 pt-3")}
          >
            <button
              type="button"
              aria-pressed={collection === "all"}
              data-active={collection === "all"}
              aria-label={`All pieces, ${total} pieces`}
              onClick={() => handleCollection("all")}
              className={cn(styles.chip, "text-sm sm:text-base")}
            >
              All pieces
              <span aria-hidden="true" className="ml-1.5 text-[0.8em] opacity-70">
                {total}
              </span>
            </button>
            {collectionCounts.map(({ key, label, count }) => (
              <button
                key={key}
                type="button"
                aria-pressed={collection === key}
                data-active={collection === key}
                aria-label={`${label}, ${count} ${count === 1 ? "piece" : "pieces"}`}
                onClick={() => handleCollection(key)}
                className={cn(styles.chip, "text-sm sm:text-base")}
              >
                {label}
                <span aria-hidden="true" className="ml-1.5 text-[0.8em] opacity-70">
                  {count}
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 pt-2">
          <p aria-live="polite" className="text-sm text-slate-600 sm:text-base">
            Showing <span className="font-bold text-[#0B5F8A]">{visible.length}</span> of {filteredTotal}
            {filteredTotal !== total && <> matching pieces</>}
            {query.trim() && (
              <>
                {" "}
                for <span className="font-bold">“{query.trim()}”</span>
              </>
            )}
            {collection !== "all" && <> in {ARTWORK_COLLECTION_LABELS[collection]}</>}
          </p>
          {isFiltered && (
            <button type="button" onClick={clearFilters} className={cn(styles.clearBtn, "text-sm sm:text-base")}>
              <X aria-hidden="true" className="h-4 w-4" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* ── Gallery grid ──────────────────────────────────────────────── */}
      {filteredTotal > 0 ? (
        <ul
          role="list"
          className={
            compact
              ? "grid grid-cols-2 gap-x-3 gap-y-9 pt-2 sm:gap-x-5 lg:grid-cols-3 lg:gap-y-11 xl:grid-cols-4"
              : "grid grid-cols-1 gap-x-6 gap-y-12 pt-2 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-14"
          }
        >
          {visible.map((artwork, index) => {
            const isNew = isNewArtwork(artwork)
            return (
              <li key={artwork.id} id={artworkAnchor(artwork.id)} className="scroll-mt-60 lg:scroll-mt-52">
                <button
                  type="button"
                  onClick={() => open(index)}
                  aria-haspopup="dialog"
                  aria-label={artwork.credit ? `Open “${artwork.title}” by ${artwork.credit}` : `Open “${artwork.title}”`}
                  className={cn(
                    styles.card,
                    styles.tilt,
                    "group relative flex h-full w-full flex-col rounded-[2px] border-2 border-[#e5ded3] bg-[#fffdf8] text-left",
                    compact ? "p-2 sm:p-2.5" : "p-2.5 sm:p-3",
                    "shadow-[inset_0_0_0_2px_#fff,inset_0_0_0_5px_#f1eae0,0_18px_25px_-12px_rgba(93,65,30,0.35)]",
                    compact ? "rotate-0" : CARD_TILTS[index % CARD_TILTS.length],
                    "transition-[translate,rotate,box-shadow] duration-300 ease-out",
                    "hover:-translate-y-1.5 hover:rotate-0 hover:shadow-[0_22px_30px_-12px_rgba(93,65,30,0.4)]",
                    "focus-visible:-translate-y-1.5 focus-visible:rotate-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0B5F8A] focus-visible:ring-offset-4",
                    "motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:focus-visible:translate-y-0",
                  )}
                >
                  <ArtTape color={CARD_TAPES[index % CARD_TAPES.length]} />
                  {isNew && (
                    <span className={cn(styles.newBadge, "absolute left-2 top-2 z-10 sm:left-3 sm:top-3")}>New</span>
                  )}
                  {/* Gallery mat: fixed frame, painting contained — never cropped. */}
                  <span className={cn(styles.mat, "relative block aspect-[4/3] overflow-hidden border border-[#d8d2c5] bg-[#f5f0e7]")}>
                    <Image
                      src={artwork.src}
                      alt={artwork.alt}
                      fill
                      loading={index < 3 ? "eager" : "lazy"}
                      sizes={gridSizes}
                      className="object-contain p-3 transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                    />
                  </span>
                  <span className={cn("flex flex-1 items-center justify-between gap-3", compact ? "px-2 pb-1.5 pt-3" : "px-3 pb-2 pt-4")}>
                    <span className="min-w-0">
                      <span
                        className={cn(
                          styles.heading,
                          "block truncate leading-tight text-[#084e70] [-webkit-text-stroke:0.35px_currentColor]",
                          compact ? "font-marissa text-lg sm:text-xl" : "font-marissa text-[1.375rem]",
                        )}
                      >
                        {artwork.title}
                      </span>
                      <span className={cn(styles.muted, "mt-1 flex items-center gap-1.5 font-comic text-xs uppercase tracking-[0.14em] text-slate-600")}>
                        {artwork.credit ? `${artwork.credit} · ` : ""}
                        No. {pad(index + 1)}
                        {artwork.isFeatured && (
                          <>
                            <Star aria-hidden="true" className="h-3.5 w-3.5 shrink-0 fill-[#d9a521] text-[#d9a521]" />
                            <span className="sr-only">featured piece</span>
                          </>
                        )}
                      </span>
                    </span>
                    {!compact && (
                      <span
                        aria-hidden="true"
                        className={cn(
                          styles.iconBtn,
                          "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E8F6FC] text-[#0B5F8A]",
                          "transition-colors duration-200 group-hover:bg-[#0B5F8A] group-hover:text-white",
                        )}
                      >
                        <Maximize2 className="h-4 w-4" />
                      </span>
                    )}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <div
          role="status"
          className={cn(
            styles.card,
            "relative mx-auto mt-2 max-w-xl rounded-[2px] border-2 border-[#e5ded3] bg-[#fffdf8] px-6 py-12 text-center",
            "shadow-[inset_0_0_0_2px_#fff,inset_0_0_0_5px_#f1eae0,0_18px_25px_-12px_rgba(93,65,30,0.35)]",
          )}
        >
          <ArtTape color="yellow" />
          <span
            aria-hidden="true"
            className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#fff3d6]"
          >
            <ArtDoodle kind="flower" className="h-9 w-9 text-[#0B5F8A]" />
          </span>
          <h3 className={cn(styles.heading, "font-marissa text-2xl text-[#084e70]")}>No pieces match — yet!</h3>
          <p className={cn(styles.muted, "mt-3 font-comic text-base text-slate-600")}>
            {query.trim()
              ? `We couldn't find an artwork matching “${query.trim()}”. Try a different title or artist name.`
              : "This collection is still empty. Try another collection above."}
          </p>
          <button type="button" onClick={clearFilters} className={cn(styles.loadMoreBtn, "mt-6 text-base")}>
            Show all pieces
          </button>
        </div>
      )}

      {/* ── Load more / end of collection ─────────────────────────────── */}
      {filteredTotal > visible.length ? (
        <div className="mt-12 flex flex-col items-center gap-3 text-center sm:mt-14">
          <button
            type="button"
            onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            className={cn(styles.loadMoreBtn, "text-base sm:text-lg")}
          >
            Show more pieces
          </button>
          <p className={cn(styles.muted, "font-comic text-sm text-slate-600")}>
            Showing {visible.length} of {filteredTotal} pieces
          </p>
        </div>
      ) : (
        filteredTotal > PAGE_SIZE && (
          <div className="mt-14 flex flex-col items-center gap-3 text-center">
            <ArtColourDots dotClassName="h-5 w-5" />
            <p className={cn(styles.muted, "font-comic text-base text-slate-600")}>
              You&rsquo;ve seen all {filteredTotal} {filteredTotal === 1 ? "piece" : "pieces"} — thank you for exploring!
            </p>
          </div>
        )
      )}

      {/* ── Back to top ───────────────────────────────────────────────── */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Back to top of the gallery"
        aria-hidden={!showBackTop || current !== undefined}
        tabIndex={showBackTop && current === undefined ? 0 : -1}
        className={cn(
          styles.backTop,
          "fixed bottom-5 right-4 z-40 sm:right-6",
          "transition-[opacity,translate] duration-300 motion-reduce:transition-none",
          showBackTop && current === undefined ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
        )}
      >
        <ArrowUp aria-hidden="true" className="h-5 w-5" />
      </button>

      {/* ── Lightbox ──────────────────────────────────────────────────── */}
      <DialogPrimitive.Root open={current !== undefined} onOpenChange={(value) => !value && close()}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-[#f7f3ec]/95 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
          {current && openIndex !== null && (
            <DialogPrimitive.Content
              onKeyDown={onKeyDown}
              onTouchStart={(e) => (touchStart.current = e.touches[0].clientX)}
              onTouchEnd={onTouchEnd}
              className={cn(
                styles.lightbox,
                "fixed inset-0 z-[61] flex flex-col overflow-y-auto focus:outline-none",
                "lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:overflow-hidden",
              )}
            >
              {/* Artwork */}
              <div className="relative flex min-h-[55vh] flex-1 items-center justify-center p-4 pt-16 sm:p-8 sm:pt-20 lg:min-h-0 lg:p-12">
                <div
                  key={current.id}
                  className={cn(styles.lightboxImage, "relative w-full")}
                  style={{
                    aspectRatio: `${current.width} / ${current.height}`,
                    // Fit inside the stage at the artwork's own proportions.
                    maxWidth: `min(100%, calc(72vh * ${current.width / current.height}))`,
                  }}
                >
                  <Image
                    src={current.src}
                    alt={current.alt}
                    fill
                    sizes="(min-width: 1024px) 65vw, 100vw"
                    className="rounded-2xl object-contain shadow-[0_30px_60px_-30px_rgba(26,26,46,0.45)]"
                  />
                </div>
              </div>

              {/* Details */}
              <aside className="border-t border-slate-200/80 bg-white px-5 py-6 sm:px-8 lg:flex lg:flex-col lg:justify-center lg:overflow-y-auto lg:border-l lg:border-t-0 lg:py-10">
                <p className={cn(styles.eyebrow, "flex flex-wrap items-center gap-2 font-comic text-xs font-bold uppercase tracking-[0.2em] text-slate-500")}>
                  <span>
                    No. {pad(openIndex + 1)} of {pad(filteredTotal)}
                  </span>
                  <span aria-hidden="true" className="normal-case tracking-normal text-slate-300">
                    ·
                  </span>
                  <span>{ARTWORK_COLLECTION_LABELS[collectionById.get(current.id) ?? "more"]}</span>
                  {isNewArtwork(current) && <span className={styles.newBadge}>New</span>}
                </p>
                <DialogPrimitive.Title
                  className={cn(
                    styles.heading,
                    "mt-2 font-marissa text-3xl leading-tight text-[#0B5F8A] [-webkit-text-stroke:0.5px_currentColor] lg:text-4xl",
                  )}
                >
                  {current.title}
                </DialogPrimitive.Title>
                {current.credit ? (
                  <p className="mt-2 font-comic text-base font-bold text-[#1a1a2e]">{current.credit}</p>
                ) : null}
                {current.description ? (
                  <DialogPrimitive.Description className={cn(styles.muted, "mt-5 whitespace-pre-line font-comic text-base leading-relaxed text-slate-600")}>
                    {current.description}
                  </DialogPrimitive.Description>
                ) : (
                  <DialogPrimitive.Description className="sr-only">{current.alt}</DialogPrimitive.Description>
                )}

                {filteredTotal > 1 && (
                  <div className="mt-8 border-t border-slate-200/80 pt-6">
                    <div className="flex flex-wrap items-center gap-3">
                      <button type="button" onClick={() => step(-1)} className={iconButton} aria-label="Previous artwork">
                        <ChevronLeft aria-hidden="true" className="h-5 w-5" />
                      </button>
                      <button type="button" onClick={() => step(1)} className={iconButton} aria-label="Next artwork">
                        <ChevronRight aria-hidden="true" className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={copyLink}
                        aria-live="polite"
                        className={cn(styles.controlBtn, "text-sm sm:text-base")}
                      >
                        {copied ? (
                          <>
                            <Check aria-hidden="true" className="h-5 w-5 shrink-0" />
                            Link copied
                          </>
                        ) : (
                          <>
                            <Link2 aria-hidden="true" className="h-5 w-5 shrink-0" />
                            Copy link
                          </>
                        )}
                      </button>
                      <span className={cn(styles.muted, "ml-1 hidden font-comic text-sm text-slate-500 sm:block")}>
                        Use ← → keys <span className="lg:hidden">or swipe</span>
                      </span>
                    </div>

                    {/* Filmstrip: jump to any piece without closing the lightbox. */}
                    <nav aria-label="Choose an artwork" className="mt-5">
                      <p className={cn(styles.eyebrow, "mb-2 font-comic text-xs font-bold uppercase tracking-[0.2em] text-slate-500")}>
                        Browse pieces
                      </p>
                      <div
                        ref={stripRef}
                        className={cn(styles.noScrollbar, "relative -mx-1 flex gap-2 overflow-x-auto px-1 py-1")}
                      >
                        {filtered.map((artwork, index) => (
                          <button
                            key={artwork.id}
                            type="button"
                            ref={(el) => {
                              thumbRefs.current[index] = el
                            }}
                            data-active={index === openIndex}
                            aria-current={index === openIndex ? "true" : undefined}
                            aria-label={`View “${artwork.title}”`}
                            onClick={() => open(index)}
                            className={styles.filmThumb}
                          >
                            <Image src={artwork.src} alt="" fill sizes="60px" className="object-cover" />
                          </button>
                        ))}
                      </div>
                    </nav>
                  </div>
                )}
              </aside>

              <DialogPrimitive.Close className={cn(iconButton, "fixed right-4 top-4 z-10 shadow-sm sm:right-6 sm:top-6")} aria-label="Close artwork">
                <X aria-hidden="true" className="h-5 w-5" />
              </DialogPrimitive.Close>

              <p aria-live="polite" className="sr-only">
                {`Showing ${current.title}, ${openIndex + 1} of ${filteredTotal}`}
              </p>
            </DialogPrimitive.Content>
          )}
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  )
}
