"use client"

import type React from "react"
import { useState } from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { ExternalLink, X } from "lucide-react"
import { Dialog, DialogOverlay, DialogPortal, DialogTrigger } from "@/components/ui/dialog"
import { getVideoEmbed } from "@/lib/video-embed"
import { notifyMediaPlaying } from "@/lib/tts/media-coordinator"
import { cn } from "@/lib/utils"
import styles from "./video-dialog.module.css"

type TriggerProps = Omit<React.ComponentPropsWithoutRef<"button">, "title" | "onClick">

interface VideoDialogProps extends TriggerProps {
  /** Google Drive, YouTube, or direct video-file link entered in the CMS. */
  url: string | undefined
  /** Dialog heading; also the iframe title for screen readers. */
  title: string
  description?: string
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

/**
 * A trigger button that plays a video in an accessible modal (focus trap, Esc, focus return).
 * The player mounts only while open, so nothing is downloaded until a visitor clicks.
 * Unsupported links fall back to a new-tab link; empty or invalid links render nothing.
 */
export function VideoDialog({ url, title, description, onOpenChange, children, className, ...triggerProps }: VideoDialogProps) {
  const [open, setOpen] = useState(false)
  const embed = getVideoEmbed(url)
  if (!embed) return null

  if (embed.kind === "external") {
    return (
      <a
        href={embed.openUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        aria-label={`${title} (opens in a new tab)`}
        {...(triggerProps as React.ComponentPropsWithoutRef<"a">)}
      >
        {children}
      </a>
    )
  }

  const handleOpenChange = (next: boolean) => {
    // Iframe players emit no DOM `play` event; tell text-to-speech to stop so only one audio source plays.
    if (next) notifyMediaPlaying()
    setOpen(next)
    onOpenChange?.(next)
  }

  const sourceLabel = embed.kind === "iframe" ? (embed.source === "drive" ? "Google Drive" : "YouTube") : "a new tab"

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger type="button" className={className} {...triggerProps}>
        {children}
      </DialogTrigger>
      <DialogPortal>
        <DialogOverlay className={cn(styles.overlay, "bg-slate-950/85")} />
        <DialogPrimitive.Content
          data-tts-ignore=""
          className={cn(
            styles.panel,
            "fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-5xl -translate-x-1/2 -translate-y-1/2 outline-none",
            "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
            "motion-reduce:animate-none",
          )}
          {...(description ? {} : { "aria-describedby": undefined })}
        >
          <div className="mb-3 flex items-start justify-between gap-4 px-1">
            <div className="min-w-0">
              <DialogPrimitive.Title className="font-comic text-lg font-bold leading-tight text-white sm:text-2xl">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="mt-1 font-comic text-sm text-white/75">
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            <DialogPrimitive.Close
              className={cn(
                styles.close,
                "flex size-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition-colors",
                "hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
              )}
              aria-label="Close video"
            >
              <X aria-hidden="true" className="size-5" />
            </DialogPrimitive.Close>
          </div>

          <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-2xl ring-1 ring-white/10">
            {embed.kind === "iframe" ? (
              <iframe
                src={embed.src}
                title={title}
                className="absolute inset-0 h-full w-full border-0"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            ) : (
              <video src={embed.src} title={title} controls autoPlay playsInline preload="metadata" className="absolute inset-0 h-full w-full">
                Your browser cannot play this video. <a href={embed.openUrl}>Download it instead</a>.
              </video>
            )}
          </div>

          <p className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 font-comic text-sm text-white/70">
            <span className="hidden sm:inline">
              Press <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-white/90">Esc</kbd> to close
            </span>
            <a
              href={embed.openUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(styles.openLink, "inline-flex items-center gap-1.5 text-white underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded")}
            >
              Video not loading? Open in {sourceLabel}
              <ExternalLink aria-hidden="true" className="size-4" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </p>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  )
}
