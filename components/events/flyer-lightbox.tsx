"use client"

import { useState, useEffect } from "react"
import { Expand, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface FlyerLightboxProps {
  imageUrl: string
  altText: string
  chipClassName?: string
}

export function FlyerLightbox({ imageUrl, altText, chipClassName }: FlyerLightboxProps) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`View full size: ${altText}`}
        className="group relative block aspect-[16/10] w-full cursor-pointer overflow-hidden bg-slate-100 text-left"
      >
        <img
          src={imageUrl}
          alt={altText}
          className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.02]"
        />
        <span
          className={cn(
            chipClassName,
            "absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold shadow-md"
          )}
        >
          <Expand className="size-3.5 shrink-0" aria-hidden="true" />
          <span>View full size</span>
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={altText}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close flyer viewer"
            className="absolute right-4 top-4 z-10 flex size-11 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
          >
            <X className="size-5" />
          </button>

          <div
            className="relative flex max-h-[90vh] max-w-5xl items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={imageUrl}
              alt={altText}
              className="max-h-[88vh] max-w-full rounded-lg object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </>
  )
}
