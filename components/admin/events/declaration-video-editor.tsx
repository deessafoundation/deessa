"use client"

import { useState } from "react"
import { ArrowUpDown, Clock, Link2, Plus, RotateCcw, Trash2, Video } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SUMMIT_SLUG } from "@/lib/types/event-declaration"
import {
  SUMMIT_SIGN_LANGUAGE_VIDEO_DEFAULT,
  type DeclarationVideoChapter,
  type DeclarationVideoConfig,
} from "@/lib/types/event-page-config"
import { cn } from "@/lib/utils"

function formatTimestamp(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${mins}:${String(secs).padStart(2, "0")}`
}

function parseTimestamp(raw: string): number | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if (/^\d+$/.test(trimmed)) {
    const secs = Number(trimmed)
    return Number.isFinite(secs) && secs >= 0 ? secs : null
  }
  const match = trimmed.match(/^(\d+):([0-5]?\d)(?:\.(\d+))?$/)
  if (!match) return null
  const mins = Number(match[1])
  const secs = Number(match[2])
  const frac = match[3] ? Number(`0.${match[3]}`) : 0
  return mins * 60 + secs + frac
}

interface ChapterRowProps {
  chapter: DeclarationVideoChapter
  index: number
  disabled: boolean
  onChange: (next: DeclarationVideoChapter) => void
  onRemove: () => void
}

function ChapterRow({ chapter, index, disabled, onChange, onRemove }: ChapterRowProps) {
  const [timeDraft, setTimeDraft] = useState(() => formatTimestamp(chapter.start))
  const [timeFocused, setTimeFocused] = useState(false)
  const [invalid, setInvalid] = useState(false)

  const displayTime = timeFocused ? timeDraft : formatTimestamp(chapter.start)

  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)_2.25rem] items-start gap-2 rounded-lg border border-border/80 bg-background/70 p-2 @lg:items-center @lg:border-0 @lg:bg-transparent @lg:p-0">
      <div className="min-w-0">
        <Input
          type="text"
          inputMode="text"
          disabled={disabled}
          value={displayTime}
          placeholder="0:00"
          aria-label={`Timestamp for chapter ${index + 1} (MM:SS)`}
          aria-invalid={invalid}
          onFocus={() => {
            setTimeFocused(true)
            setTimeDraft(formatTimestamp(chapter.start))
            setInvalid(false)
          }}
          onChange={(e) => {
            setTimeDraft(e.target.value)
            if (invalid) setInvalid(false)
          }}
          onBlur={() => {
            setTimeFocused(false)
            const parsed = parseTimestamp(timeDraft)
            if (parsed === null) {
              setInvalid(true)
              setTimeDraft(formatTimestamp(chapter.start))
            } else {
              setInvalid(false)
              if (parsed !== chapter.start) {
                onChange({ ...chapter, start: parsed })
              }
            }
          }}
          className={cn(
            "h-9 bg-background text-center font-mono text-xs tabular-nums",
            invalid && "border-destructive ring-1 ring-destructive/40"
          )}
        />
        {invalid && (
          <span className="mt-0.5 block text-[10px] font-medium text-destructive">
            Use MM:SS
          </span>
        )}
      </div>
      <Input
        type="text"
        disabled={disabled}
        value={chapter.label}
        placeholder="Chapter title (e.g., Introduction)"
        aria-label={`Title for chapter ${index + 1}`}
        onChange={(e) => onChange({ ...chapter, label: e.target.value })}
        className="h-9 bg-background text-sm"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        disabled={disabled}
        aria-label={`Remove chapter ${index + 1}`}
        onClick={onRemove}
        className="size-9 text-muted-foreground hover:text-destructive"
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  )
}

interface DeclarationVideoEditorProps {
  eventSlug: string
  value: DeclarationVideoConfig
  disabled: boolean
  onChange: (patch: Partial<DeclarationVideoConfig>) => void
}

export function DeclarationVideoEditor({
  eventSlug,
  value,
  disabled,
  onChange,
}: DeclarationVideoEditorProps) {
  const isSummit = eventSlug === SUMMIT_SLUG

  function updateChapter(index: number, next: DeclarationVideoChapter) {
    onChange({
      chapters: value.chapters.map((ch, i) => (i === index ? next : ch)),
    })
  }

  function removeChapter(index: number) {
    onChange({
      chapters: value.chapters.filter((_, i) => i !== index),
    })
  }

  function addChapter() {
    const lastStart = value.chapters.length
      ? Math.max(...value.chapters.map((ch) => ch.start))
      : -60
    const nextStart = Math.max(0, Math.floor(lastStart + 60))
    onChange({
      chapters: [...value.chapters, { start: nextStart, label: "" }],
    })
  }

  function sortChapters() {
    onChange({
      chapters: [...value.chapters].sort((a, b) => a.start - b.start),
    })
  }

  return (
    <div className="space-y-5 rounded-xl border border-border bg-muted/20 p-4 @lg:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
            <Video className="size-4" />
          </span>
          <div>
            <h4 className="text-sm font-semibold text-foreground">Sign language video settings</h4>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Configure a unique stream (HLS .m3u8 or MP4), poster, subtitles (.vtt), and chapter timestamps for this event.
            </p>
          </div>
        </div>
        {isSummit && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() =>
              onChange({
                ...SUMMIT_SIGN_LANGUAGE_VIDEO_DEFAULT,
                chapters: SUMMIT_SIGN_LANGUAGE_VIDEO_DEFAULT.chapters.map((c) => ({ ...c })),
              })
            }
            className="h-8 gap-1.5 text-xs"
          >
            <RotateCcw className="size-3.5" />
            Reset Summit defaults
          </Button>
        )}
      </div>

      {/* Heading & Labels */}
      <div className="space-y-3 border-t border-border/70 pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Heading &amp; labels
        </p>
        <div className="grid gap-3 @lg:grid-cols-2">
          <label className="block min-w-0 space-y-1.5 text-xs font-medium">
            <span>Section heading</span>
            <Input
              disabled={disabled}
              value={value.title}
              placeholder="Watch the Declaration in Sign Language"
              className="bg-background text-sm font-normal"
              onChange={(e) => onChange({ title: e.target.value })}
            />
          </label>
          <label className="block min-w-0 space-y-1.5 text-xs font-medium">
            <span>Subtitles &amp; duration label</span>
            <Input
              disabled={disabled}
              value={value.meta_label}
              placeholder="e.g., English subtitles · 24:33"
              className="bg-background text-sm font-normal"
              onChange={(e) => onChange({ meta_label: e.target.value })}
            />
          </label>
          <label className="block min-w-0 space-y-1.5 text-xs font-medium">
            <span>Play button label</span>
            <Input
              disabled={disabled}
              value={value.play_label}
              placeholder="Play declaration"
              className="bg-background text-sm font-normal"
              onChange={(e) => onChange({ play_label: e.target.value })}
            />
          </label>
          <label className="block min-w-0 space-y-1.5 text-xs font-medium">
            <span>Transcript heading</span>
            <Input
              disabled={disabled}
              value={value.transcript_label}
              placeholder="English transcript"
              className="bg-background text-sm font-normal"
              onChange={(e) => onChange({ transcript_label: e.target.value })}
            />
          </label>
        </div>
      </div>

      {/* Media & Links */}
      <div className="space-y-3 border-t border-border/70 pt-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <Link2 className="size-3.5" />
          Media &amp; links
        </p>
        {!value.stream_url.trim() && (
          <p className="rounded-lg border border-amber-300/70 bg-amber-50/80 px-3 py-2 text-xs text-amber-800 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300">
            Add a video stream URL below to display the sign language player on the public event page.
          </p>
        )}
        <div className="grid gap-3 @lg:grid-cols-2">
          <label className="block min-w-0 space-y-1.5 text-xs font-medium">
            <span>Video stream URL (.m3u8 or .mp4)</span>
            <Input
              disabled={disabled}
              value={value.stream_url}
              placeholder="/events/.../index.m3u8 or https://.../video.mp4"
              className="bg-background font-mono text-xs font-normal"
              onChange={(e) => onChange({ stream_url: e.target.value })}
            />
          </label>
          <label className="block min-w-0 space-y-1.5 text-xs font-medium">
            <span>Poster image URL</span>
            <Input
              disabled={disabled}
              value={value.poster_url}
              placeholder="/events/.../poster.jpg or https://..."
              className="bg-background font-mono text-xs font-normal"
              onChange={(e) => onChange({ poster_url: e.target.value })}
            />
          </label>
          <label className="block min-w-0 space-y-1.5 text-xs font-medium">
            <span>Subtitles / transcript URL (.vtt)</span>
            <Input
              disabled={disabled}
              value={value.captions_url}
              placeholder="/events/.../english.vtt or https://..."
              className="bg-background font-mono text-xs font-normal"
              onChange={(e) => onChange({ captions_url: e.target.value })}
            />
          </label>
          <label className="block min-w-0 space-y-1.5 text-xs font-medium">
            <span>Fallback video URL (optional)</span>
            <Input
              disabled={disabled}
              value={value.fallback_url}
              placeholder="https://drive.google.com/file/d/..."
              className="bg-background font-mono text-xs font-normal"
              onChange={(e) => onChange({ fallback_url: e.target.value })}
            />
          </label>
        </div>
      </div>

      {/* Chapters */}
      <div className="space-y-3 border-t border-border/70 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Clock className="size-3.5" />
            Chapters ({value.chapters.length})
          </p>
          {value.chapters.length > 1 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={sortChapters}
              className="h-7 gap-1.5 px-2 text-xs"
            >
              <ArrowUpDown className="size-3" />
              Sort by time
            </Button>
          )}
        </div>

        {value.chapters.length > 0 && (
          <div className="space-y-2">
            <div className="hidden grid-cols-[5.5rem_minmax(0,1fr)_2.25rem] gap-2 px-0.5 text-[11px] font-medium text-muted-foreground @lg:grid">
              <span className="text-center">Time (MM:SS)</span>
              <span>Chapter label</span>
              <span className="sr-only">Actions</span>
            </div>
            {value.chapters.map((chapter, index) => (
              <ChapterRow
                key={index}
                chapter={chapter}
                index={index}
                disabled={disabled}
                onChange={(next) => updateChapter(index, next)}
                onRemove={() => removeChapter(index)}
              />
            ))}
          </div>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || value.chapters.length >= 100}
          onClick={addChapter}
          className="h-8 gap-1.5 text-xs"
        >
          <Plus className="size-3.5" />
          Add chapter
        </Button>
      </div>
    </div>
  )
}
