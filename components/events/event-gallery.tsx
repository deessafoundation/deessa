"use client"

import { useState, useEffect, useCallback } from "react"
import Image from "next/image"
import { ArrowUpRight, ChevronLeft, ChevronRight, Expand, X } from "lucide-react"
import { cn } from "@/lib/utils"
import styles from "./event-gallery.module.css"

interface EventGalleryProps {
  images: string[]
  eventTitle: string
  albumUrl?: string
  albumLabel?: string
}

const ALLOWED_IMAGE_HOSTS = ["images.unsplash.com", "lh3.googleusercontent.com", "img.youtube.com"]

function isOptimizableImage(src: string): boolean {
  if (!src) return false
  if (src.startsWith("/")) return true
  if (src.includes(".supabase.co")) return true
  try {
    return ALLOWED_IMAGE_HOSTS.includes(new URL(src).hostname)
  } catch {
    return false
  }
}

function getTileSpanClass(index: number, total: number): string {
  if (total === 1) return "col-span-2 sm:col-span-3 lg:col-span-4 aspect-[16/9] max-h-[520px]"
  if (index === 0) return "col-span-2 row-span-2 aspect-square"
  if (index === 5 && total >= 7) return "col-span-2 aspect-[16/10]"
  if (index === 10 && total >= 12) return "col-span-2 aspect-[16/10]"
  return "aspect-square"
}

export function EventGallery({
  images,
  eventTitle,
  albumUrl,
  albumLabel = "View All Photos",
}: EventGalleryProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const total = images.length
  const hasAlbumUrl = Boolean(albumUrl?.trim())

  const handleClose = useCallback(() => setActiveIndex(null), [])
  const handlePrev = useCallback(() => {
    setActiveIndex((prev) => (prev === null ? null : (prev - 1 + total) % total))
  }, [total])
  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev === null ? null : (prev + 1) % total))
  }, [total])

  useEffect(() => {
    if (activeIndex === null) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") handleClose()
      else if (e.key === "ArrowLeft") handlePrev()
      else if (e.key === "ArrowRight") handleNext()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [activeIndex, handleClose, handlePrev, handleNext])

  return (
    <div className="space-y-6">
      {/* Mosaic / Bento Grid */}
      <div className="grid grid-cols-2 grid-flow-dense gap-2.5 sm:grid-cols-3 md:gap-3.5 lg:grid-cols-4">
        {images.map((url, idx) => (
          <button
            key={`${url}-${idx}`}
            type="button"
            onClick={() => setActiveIndex(idx)}
            aria-label={`Open photo ${idx + 1} of ${total} for ${eventTitle}`}
            className={cn(styles.tile, getTileSpanClass(idx, total), "group")}
          >
            {isOptimizableImage(url) ? (
              <Image
                src={url}
                alt={`${eventTitle} - Photo ${idx + 1}`}
                fill
                sizes={
                  idx === 0
                    ? "(max-width: 640px) 100vw, (max-width: 1024px) 66vw, 50vw"
                    : "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                }
                className={cn(styles.tileImage, "object-cover")}
              />
            ) : (
              <img
                src={url}
                alt={`${eventTitle} - Photo ${idx + 1}`}
                loading="lazy"
                className={cn(styles.tileImage, "h-full w-full object-cover")}
              />
            )}

            <span className={styles.tileOverlay} aria-hidden="true">
              <span className={styles.expandPill}>
                <Expand className="size-3.5" />
                <span>View</span>
              </span>
              <span className={styles.expandPill}>
                {idx + 1} / {total}
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* Lightbox Modal */}
      {activeIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${eventTitle} photo ${activeIndex + 1} of ${total}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={handleClose}
        >
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close photo viewer"
            className="absolute right-4 top-4 z-10 flex size-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            <X className="size-5" />
          </button>

          {total > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                handlePrev()
              }}
              aria-label="Previous photo"
              className="absolute left-3 sm:left-6 z-10 flex size-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              <ChevronLeft className="size-6" />
            </button>
          )}

          <div
            className="relative flex max-h-[85vh] max-w-5xl flex-col items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={images[activeIndex]}
              alt={`${eventTitle} - Photo ${activeIndex + 1}`}
              className="max-h-[80vh] max-w-full rounded-lg object-contain shadow-2xl"
            />
            <div className="mt-3 flex items-center gap-4 text-sm font-semibold text-white/90">
              <span>
                {activeIndex + 1} / {total}
              </span>
              {hasAlbumUrl && (
                <a
                  href={albumUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white hover:bg-white/25"
                >
                  <span>{albumLabel}</span>
                  <ArrowUpRight className="size-3.5" />
                </a>
              )}
            </div>
          </div>

          {total > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                handleNext()
              }}
              aria-label="Next photo"
              className="absolute right-3 sm:right-6 z-10 flex size-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              <ChevronRight className="size-6" />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
