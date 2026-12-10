"use client"

import type React from "react"
import { useEffect, useRef, useState } from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { ExternalLink, Maximize2, X } from "lucide-react"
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
  /** Still frame shown before a direct video file starts. */
  poster?: string
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

/**
 * A trigger button that plays a video in an accessible modal (focus trap, Esc, focus return).
 * The player mounts only while open, so nothing is downloaded until a visitor clicks.
 * Unsupported links fall back to a new-tab link; empty or invalid links render nothing.
 */
export function VideoDialog({ url, title, description, poster, onOpenChange, children, className, ...triggerProps }: VideoDialogProps) {
  const [open, setOpen] = useState(false)
  const [canFullscreen, setCanFullscreen] = useState(false)
  const playerRef = useRef<HTMLDivElement>(null)
  const embed = getVideoEmbed(url)

  // iPhone Safari cannot fullscreen an iframe; hide the button there instead of showing a dead control.
  useEffect(() => {
    setCanFullscreen(typeof document !== "undefined" && document.fullscreenEnabled === true)
  }, [])

  if (!embed) return null

  const goFullscreen = async () => {
    try {
      await playerRef.current?.requestFullscreen()
      // Phones: landscape suits a 16:9 video. Unsupported browsers just ignore the lock.
      await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })
        .lock?.("landscape")
        .catch(() => {})
    } catch {
      /* fullscreen refused: the player still works inline */
    }
  }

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

  const sourceLabel = embed.kind === "iframe" && embed.source === "drive" ? "Google Drive" : "YouTube"

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger type="button" className={className} {...triggerProps}>
        {children}
      </DialogTrigger>
      <DialogPortal>
        <DialogOverlay className={cn(styles.overlay, "bg-slate-950/85")} />
        <DialogPrimitive.Content
          data-tts-ignore=""
          onOpenAutoFocus={(e) => {
            // Focus the dialog itself (it is tabIndex -1) so no button shows a focus ring until Tab is pressed.
            e.preventDefault()
            ;(e.currentTarget as HTMLElement).focus()
          }}
          className={cn(
            styles.panel,
            // Width never exceeds what the height allows at 16:9, so landscape phones fit without scrolling.
            "fixed left-1/2 top-1/2 z-50 w-[calc(100%-1rem)] max-w-5xl -translate-x-1/2 -translate-y-1/2 outline-none sm:w-[calc(100%-2rem)]",
            "max-h-[100dvh] overflow-y-auto landscape:max-w-[min(64rem,calc((100dvh-7.5rem)*16/9))]",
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
                <DialogPrimitive.Description className="mt-1 font-comic text-sm text-white/75 [@media(max-height:32rem)]:hidden">
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {canFullscreen && embed.kind === "iframe" ? (
                <button
                  type="button"
                  onClick={goFullscreen}
                  className={cn(
                    styles.close,
                    "flex size-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors",
                    "hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
                  )}
                  aria-label="Fullscreen"
                >
                  <Maximize2 aria-hidden="true" className="size-5" />
                </button>
              ) : null}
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
          </div>

          {/* Portrait phones get a taller 4:3 stage: the Drive/YouTube player draws its own control bars inside the
              frame, which squash a 16:9 video to a thumbnail at ~330px wide. Video stays 16:9 inside, centered. */}
          <div
            ref={playerRef}
            className={cn(
              "relative w-full overflow-hidden rounded-2xl bg-black shadow-2xl ring-1 ring-white/10",
              embed.kind === "iframe" ? "aspect-[4/3] sm:aspect-video landscape:aspect-video" : "aspect-video",
            )}
          >
            {embed.kind === "iframe" ? (
              <iframe
                src={embed.src}
                title={title}
                className="absolute inset-0 h-full w-full border-0"
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
              />
            ) : (
              <video
                src={embed.src}
                title={title}
                poster={poster}
                controls
                autoPlay
                playsInline
                preload="metadata"
                onPlay={() => notifyMediaPlaying()}
                className="absolute inset-0 h-full w-full object-contain"
              >
                Your browser cannot play this video. <a href={embed.openUrl}>Download it instead</a>.
              </video>
            )}
          </div>

          <p className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 font-comic text-sm text-white/70 sm:mt-3">
            <span className="hidden sm:inline">
              Press <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-white/90">Esc</kbd> to close
            </span>
            {embed.kind === "iframe" ? (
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
            ) : null}
          </p>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  )
}
