"use client"

import { useEffect, useRef, useState } from "react"
import { Captions, ChevronDown, FileText, Play } from "lucide-react"
import styles from "./declaration-video.module.css"

const media = "/events/accessibility-summit/declaration"
const chapters = [
  [0, "Introduction"],
  [12.24, "Preamble"],
  [347.44, "Guiding principles"],
  [406.68, "Commitments and action plan"],
  [410.72, "Policymaking"],
  [524.72, "Budgeting and resources"],
  [548.52, "Education, sports and recreation"],
  [700, "Infrastructure and transport"],
  [845.76, "Communication and digital services"],
  [928.88, "Participation and representation"],
  [1053.28, "Health services"],
  [1144.96, "Disability awareness"],
  [1195.08, "Access to justice"],
  [1288.92, "Employment and self-employment"],
  [1375.96, "Closing remarks"],
] as const

function timestamp(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0")
}

export function DeclarationVideo() {
  const player = useRef<HTMLVideoElement>(null)
  const stream = useRef<import("hls.js").default | null>(null)
  const transcript = useRef<HTMLDivElement>(null)
  const [cues, setCues] = useState<VTTCue[]>([])
  const [time, setTime] = useState(0)
  const [failed, setFailed] = useState(false)
  const [started, setStarted] = useState(false)
  const [ready, setReady] = useState(false)
  const [speed, setSpeed] = useState(1)
  const activeCue = cues.findIndex(cue => cue.startTime <= time && time < cue.endTime)

  useEffect(() => {
    const video = player.current!
    // The default track can finish loading before React hydrates the page.
    const track = video.querySelector("track")!
    const readCues = () => setCues(Array.from(track.track.cues ?? []) as VTTCue[])
    if (track.readyState === 2) readCues()
    track.addEventListener("load", readCues)
    const playlist = media + "/index.m3u8"
    let disposed = false
    function useNativePlayer() {
      if (disposed) return
      if (!video.canPlayType("application/vnd.apple.mpegurl")) return setFailed(true)
      video.src = playlist
      setReady(true)
    }
    if (!window.MediaSource) {
      useNativePlayer()
    } else {
      import("hls.js").then(({ default: Hls }) => {
        if (disposed) return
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
        hls.loadSource(playlist)
        hls.attachMedia(video)
      }).catch(useNativePlayer)
    }
    return () => {
      disposed = true
      track.removeEventListener("load", readCues)
      stream.current?.destroy()
      stream.current = null
    }
  }, [])

  function followTranscript() {
    const box = transcript.current
    const row = box?.children[activeCue] as HTMLElement | undefined
    if (box && row && box.clientHeight && !box.matches(":focus-within, :hover")) {
      box.scrollTop = row.offsetTop - box.clientHeight / 3
    }
  }

  useEffect(followTranscript, [activeCue])

  function playFrom(seconds: number) {
    const video = player.current!
    // Seek one frame past a shared subtitle boundary so only the new cue is active.
    const position = seconds === 0 ? 0 : seconds + 0.04
    if (!started) stream.current?.startLoad(position)
    video.currentTime = position
    setStarted(true)
    video.play().catch(error => {
      if (error.name === "NotSupportedError") setFailed(true)
    })
  }

  return (
    <section id="declaration-video" aria-labelledby="signed-title"
      className={`${styles.panel} scroll-mt-32 rounded-[1.25rem] border p-4 sm:p-6`}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h3 id="signed-title" className="text-xl font-extrabold sm:text-2xl">Watch the Declaration in Sign Language</h3>
        <span className="inline-flex items-center gap-2 text-sm font-semibold">
          <Captions aria-hidden="true" className="size-5" /> English subtitles · 24:33
        </span>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
        <div className="relative aspect-video self-start overflow-hidden rounded-2xl bg-black">
          <video ref={player} controls={started} playsInline preload="none" poster={media + "/poster.jpg"}
            onRateChange={event => setSpeed(event.currentTarget.playbackRate)}
            aria-label="Pokhara Declaration 2026 in sign language" className="size-full"
            onTimeUpdate={e => setTime(e.currentTarget.currentTime)} onError={() => setFailed(true)}>
            <track kind="subtitles" label="English" srcLang="en" src={media + "/english.vtt"} default />
          </video>
          {!started && !failed && (
            <button type="button" disabled={!ready} onClick={() => playFrom(0)}
              className="absolute inset-0 flex items-end justify-start p-4 sm:p-6">
              <span className={`${styles.play} inline-flex items-center gap-2 rounded-full px-5 py-3 font-bold shadow-lg`}>
                <Play className="size-4 fill-current" aria-hidden="true" /> Play declaration
              </span>
            </button>
          )}
          {failed && (
            <div className="absolute inset-0 grid place-items-center bg-black/80 p-4 text-white" role="alert">
              <a className="underline" href="https://drive.google.com/file/d/18JxSWwLkMaGa8449hwc2qxKge8geu9S9/view">
                Playback unavailable. Open the original video on Google Drive
              </a>
            </div>
          )}
        </div>
        <details className={styles.chapters} open>
          <summary className="flex min-h-11 cursor-pointer items-center justify-between px-3 font-bold">
            Chapters <ChevronDown className="size-5" aria-hidden="true" />
          </summary>
          <div className="max-h-64 overflow-y-auto px-1 pb-1 lg:absolute lg:inset-x-0 lg:top-11 lg:bottom-0 lg:max-h-none">
            {chapters.map(([start, label], i) => (
              <button type="button" key={label} disabled={!ready || failed} onClick={() => playFrom(start)}
                aria-current={time >= start && time < (chapters[i + 1]?.[0] ?? Infinity) ? "time" : undefined}
                className={styles.row}>
                <span>{timestamp(start)}</span>{label}
              </button>
            ))}
          </div>
        </details>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-end gap-3 text-sm font-semibold">
        <label className="flex items-center gap-2">
          Playback speed
          <select className="min-h-11 rounded-xl border px-3" value={speed}
            onChange={event => { if (player.current) player.current.playbackRate = Number(event.target.value) }}>
            {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
          </select>
        </label>
      </div>
      <details className={styles.transcript} onToggle={followTranscript}>
        <summary className="flex min-h-12 cursor-pointer items-center gap-2 font-bold">
          <FileText className="size-5" aria-hidden="true" /> English transcript
          <ChevronDown className="ml-auto size-5" aria-hidden="true" />
        </summary>
        <div ref={transcript} className="relative max-h-80 overflow-y-auto">
          {cues.map(cue => (
            <button type="button" key={cue.startTime} className={styles.row} disabled={!ready || failed}
              aria-current={cues[activeCue] === cue ? "time" : undefined} onClick={() => playFrom(cue.startTime)}>
              <span>{timestamp(cue.startTime)}</span>{cue.text}
            </button>
          ))}
          {!cues.length && <a className="underline" href={media + "/english.vtt"} download>Download English subtitles</a>}
        </div>
      </details>
    </section>
  )
}
