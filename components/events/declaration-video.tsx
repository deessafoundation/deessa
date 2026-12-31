"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Captions, ChevronDown, FileText, Play } from "lucide-react"
import type { DeclarationVideoConfig } from "@/lib/types/event-page-config"
import styles from "./declaration-video.module.css"

function timestamp(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0")
}

function isHlsStream(url: string) {
  return /\.m3u8($|[?#])/i.test(url.trim())
}

interface DeclarationVideoProps {
  config: DeclarationVideoConfig
}

export function DeclarationVideo({ config }: DeclarationVideoProps) {
  const streamUrl = config.stream_url.trim()
  const posterUrl = config.poster_url.trim()
  const captionsUrl = config.captions_url.trim()
  const fallbackUrl = config.fallback_url.trim()
  const heading = config.title.trim() || "Watch the Declaration in Sign Language"
  const metaLabel = config.meta_label.trim()
  const playLabel = config.play_label.trim() || "Play declaration"
  const transcriptLabel = config.transcript_label.trim() || "Transcript"

  const chapters = useMemo(
    () =>
      [...config.chapters]
        .filter((ch) => Number.isFinite(ch.start) && ch.start >= 0 && ch.label.trim())
        .sort((a, b) => a.start - b.start),
    [config.chapters]
  )

  const player = useRef<HTMLVideoElement>(null)
  const stream = useRef<import("hls.js").default | null>(null)
  const transcript = useRef<HTMLDivElement>(null)
  const [cues, setCues] = useState<VTTCue[]>([])
  const [time, setTime] = useState(0)
  const [failed, setFailed] = useState(false)
  const [started, setStarted] = useState(false)
  const [ready, setReady] = useState(false)
  const [speed, setSpeed] = useState(1)
  const activeCue = cues.findIndex((cue) => cue.startTime <= time && time < cue.endTime)

  useEffect(() => {
    const video = player.current
    if (!video || !streamUrl) return

    setFailed(false)
    setStarted(false)
    setReady(false)
    setCues([])
    setTime(0)

    // The default track can finish loading before React hydrates the page.
    const track = captionsUrl ? video.querySelector("track") : null
    const readCues = () => {
      if (track?.track) {
        setCues(Array.from(track.track.cues ?? []) as VTTCue[])
      }
    }
    if (track) {
      if (track.readyState === 2) readCues()
      track.addEventListener("load", readCues)
    }

    let disposed = false
    function useNativePlayer() {
      if (disposed || !video) return
      if (isHlsStream(streamUrl) && !video.canPlayType("application/vnd.apple.mpegurl")) {
        setFailed(true)
        return
      }
      video.src = streamUrl
      setReady(true)
    }

    if (!isHlsStream(streamUrl) || !window.MediaSource) {
      useNativePlayer()
    } else {
      import("hls.js")
        .then(({ default: Hls }) => {
          if (disposed || !video) return
          if (!Hls.isSupported()) return useNativePlayer()
          const hls = new Hls({
            autoStartLoad: false,
            enableWorker: false,
            capLevelToPlayerSize: true,
            maxBufferLength: 24,
            maxMaxBufferLength: 36,
            backBufferLength: 24,
          })
          stream.current = hls
          hls.on(Hls.Events.ERROR, (_, data) => {
            if (data.fatal) setFailed(true)
          })
          hls.on(Hls.Events.MANIFEST_PARSED, () => setReady(true))
          hls.loadSource(streamUrl)
          hls.attachMedia(video)
        })
        .catch(useNativePlayer)
    }

    return () => {
      disposed = true
      track?.removeEventListener("load", readCues)
      stream.current?.destroy()
      stream.current = null
    }
  }, [streamUrl, captionsUrl])

  function followTranscript() {
    const box = transcript.current
    const row = box?.children[activeCue] as HTMLElement | undefined
    if (box && row && box.clientHeight && !box.matches(":focus-within, :hover")) {
      box.scrollTop = row.offsetTop - box.clientHeight / 3
    }
  }

  useEffect(followTranscript, [activeCue])

  function playFrom(seconds: number) {
    const video = player.current
    if (!video) return
    // Seek one frame past a shared subtitle boundary so only the new cue is active.
    const position = seconds === 0 ? 0 : seconds + 0.04
    if (!started) stream.current?.startLoad(position)
    const applySeek = () => {
      video.currentTime = position
    }
    if (video.readyState >= 1 || position === 0) {
      applySeek()
    } else {
      video.addEventListener("loadedmetadata", applySeek, { once: true })
    }
    setStarted(true)
    video.play().catch((error) => {
      if (error.name === "NotSupportedError") setFailed(true)
    })
  }

  if (!streamUrl) return null

  const hasChapters = chapters.length > 0
  const hasTranscriptSection = Boolean(captionsUrl)
  const isCrossOriginCaptions = /^https?:\/\//i.test(captionsUrl)

  return (
    <section
      id="declaration-video"
      aria-labelledby="signed-title"
      className={`${styles.panel} scroll-mt-32 rounded-[1.25rem] border p-4 sm:p-6`}
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h3 id="signed-title" className="text-xl font-extrabold sm:text-2xl">
          {heading}
        </h3>
        {metaLabel && (
          <span className="inline-flex items-center gap-2 text-sm font-semibold">
            <Captions aria-hidden="true" className="size-5" /> {metaLabel}
          </span>
        )}
      </div>

      <div className={hasChapters ? "grid gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]" : "grid gap-5"}>
        <div className="relative aspect-video self-start overflow-hidden rounded-2xl bg-black">
          <video
            ref={player}
            controls={started}
            playsInline
            preload="none"
            crossOrigin={isCrossOriginCaptions ? "anonymous" : undefined}
            poster={posterUrl || undefined}
            onRateChange={(event) => setSpeed(event.currentTarget.playbackRate)}
            aria-label={heading}
            className="size-full"
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            onError={() => setFailed(true)}
          >
            {captionsUrl && (
              <track kind="subtitles" label="Subtitles" srcLang="en" src={captionsUrl} default />
            )}
          </video>
          {!started && !failed && (
            <button
              type="button"
              disabled={!ready}
              onClick={() => playFrom(0)}
              className="absolute inset-0 flex items-end justify-start p-4 sm:p-6"
            >
              <span
                className={`${styles.play} inline-flex items-center gap-2 rounded-full px-5 py-3 font-bold shadow-lg`}
              >
                <Play className="size-4 fill-current" aria-hidden="true" /> {playLabel}
              </span>
            </button>
          )}
          {failed && (
            <div className="absolute inset-0 grid place-items-center bg-black/80 p-4 text-center text-white" role="alert">
              {fallbackUrl ? (
                <a className="underline" href={fallbackUrl} target="_blank" rel="noopener noreferrer">
                  Playback unavailable. Open the original video
                </a>
              ) : (
                <p>Playback is currently unavailable. Please try again later.</p>
              )}
            </div>
          )}
        </div>

        {hasChapters && (
          <details className={styles.chapters} open>
            <summary className="flex min-h-11 cursor-pointer items-center justify-between px-3 font-bold">
              Chapters <ChevronDown className="size-5" aria-hidden="true" />
            </summary>
            <div className="max-h-64 overflow-y-auto px-1 pb-1 lg:absolute lg:inset-x-0 lg:top-11 lg:bottom-0 lg:max-h-none">
              {chapters.map((chapter, i) => (
                <button
                  type="button"
                  key={`${chapter.start}-${chapter.label}`}
                  disabled={!ready || failed}
                  onClick={() => playFrom(chapter.start)}
                  aria-current={
                    time >= chapter.start && time < (chapters[i + 1]?.start ?? Infinity)
                      ? "time"
                      : undefined
                  }
                  className={styles.row}
                >
                  <span>{timestamp(chapter.start)}</span>
                  {chapter.label}
                </button>
              ))}
            </div>
          </details>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-end gap-3 text-sm font-semibold">
        <label className="flex items-center gap-2">
          Playback speed
          <select
            className="min-h-11 rounded-xl border px-3"
            value={speed}
            onChange={(event) => {
              if (player.current) player.current.playbackRate = Number(event.target.value)
            }}
          >
            {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((rate) => (
              <option key={rate} value={rate}>
                {rate}×
              </option>
            ))}
          </select>
        </label>
      </div>

      {hasTranscriptSection && (
        <details className={styles.transcript} onToggle={followTranscript}>
          <summary className="flex min-h-12 cursor-pointer items-center gap-2 font-bold">
            <FileText className="size-5" aria-hidden="true" /> {transcriptLabel}
            <ChevronDown className="ml-auto size-5" aria-hidden="true" />
          </summary>
          <div ref={transcript} className="relative max-h-80 overflow-y-auto">
            {cues.map((cue) => (
              <button
                type="button"
                key={cue.startTime}
                className={styles.row}
                disabled={!ready || failed}
                aria-current={cues[activeCue] === cue ? "time" : undefined}
                onClick={() => playFrom(cue.startTime)}
              >
                <span>{timestamp(cue.startTime)}</span>
                {cue.text}
              </button>
            ))}
            {!cues.length && (
              <a className="underline" href={captionsUrl} download>
                Download subtitles
              </a>
            )}
          </div>
        </details>
      )}
    </section>
  )
}
