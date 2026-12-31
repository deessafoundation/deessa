"use client"

import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  MouseSensor,
  TouchSensor,
  closestCenter,
  defaultDropAnimationSideEffects,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
  type DropAnimation,
} from "@dnd-kit/core"
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical, ImageIcon, ImageOff, Loader2, Pencil, RotateCw, Replace, Trash2, Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import styles from "./event-media-gallery.module.css"

export interface GalleryPhoto {
  id: string
  url: string
}

interface GalleryImageProps {
  src: string
  alt: string
  className?: string
  priority?: boolean
  onLoadStatusChange?: (status: "loaded" | "error") => void
}

export const GalleryImage = memo(function GalleryImage({
  src,
  alt,
  className,
  priority = false,
  onLoadStatusChange,
}: GalleryImageProps) {
  const imgRef = useRef<HTMLImageElement>(null)
  const [loaded, setLoaded] = useState(false)
  const [errored, setErrored] = useState(false)
  const [retryKey, setRetryKey] = useState(0)

  const reportStatus = useCallback(
    (status: "loaded" | "error") => {
      onLoadStatusChange?.(status)
    },
    [onLoadStatusChange]
  )

  useEffect(() => {
    const img = imgRef.current
    if (img && img.complete) {
      if (img.naturalWidth > 0) {
        setLoaded(true)
        setErrored(false)
        reportStatus("loaded")
      } else {
        setLoaded(true)
        setErrored(true)
        reportStatus("error")
      }
    } else {
      setLoaded(false)
      setErrored(false)
    }
  }, [src, retryKey, reportStatus])

  if (errored) {
    return (
      <div
        className={cn(
          "flex size-full flex-col items-center justify-center gap-1.5 bg-muted/60 px-2 text-center text-muted-foreground",
          className
        )}
      >
        <ImageOff className="size-5 opacity-60" />
        <span className="text-[11px] font-medium">Failed to load</span>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            setErrored(false)
            setLoaded(false)
            setRetryKey((k) => k + 1)
          }}
          className="mt-0.5 inline-flex items-center gap-1 rounded-md border border-border bg-background/90 px-2 py-0.5 text-[10px] font-medium text-foreground shadow-xs transition-colors hover:bg-muted"
        >
          <RotateCw className="size-2.5" />
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className="relative size-full overflow-hidden bg-muted/40">
      {!loaded && (
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center",
            styles.skeleton
          )}
          aria-hidden="true"
        >
          <ImageIcon className="size-6 text-muted-foreground/30" />
        </div>
      )}
      <img
        key={retryKey}
        ref={imgRef}
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "low"}
        draggable={false}
        onLoad={() => {
          setLoaded(true)
          setErrored(false)
          reportStatus("loaded")
        }}
        onError={() => {
          setLoaded(true)
          setErrored(true)
          reportStatus("error")
        }}
        className={cn(
          "size-full select-none object-cover transition-opacity duration-300 ease-out",
          loaded ? "opacity-100" : "opacity-0",
          className
        )}
      />
    </div>
  )
})

const stopPropagation = (e: React.PointerEvent | React.MouseEvent | React.TouchEvent) => {
  e.stopPropagation()
}

function getFileLabel(url: string): string {
  try {
    const raw = url.split("/").pop()?.split("?")[0] || ""
    return decodeURIComponent(raw)
  } catch {
    return url
  }
}

interface PositionBadgeEditorProps {
  index: number
  count: number
  isFirst: boolean
  disabled: boolean
  onMove: (toIndex: number) => void
}

const PositionBadgeEditor = memo(function PositionBadgeEditor({
  index,
  count,
  isFirst,
  disabled,
  onMove,
}: PositionBadgeEditorProps) {
  const position = index + 1
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(String(position))
  const [invalid, setInvalid] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!editing) {
      setDraft(String(position))
      setInvalid(false)
    }
  }, [position, editing])

  useEffect(() => {
    if (editing) {
      const id = requestAnimationFrame(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
      })
      return () => cancelAnimationFrame(id)
    }
  }, [editing])

  const cancel = () => {
    setEditing(false)
    setDraft(String(position))
    setInvalid(false)
  }

  const commit = () => {
    const trimmed = draft.trim()
    if (!trimmed) {
      cancel()
      return
    }
    const parsed = Number(trimmed)
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > count) {
      setInvalid(true)
      inputRef.current?.focus()
      inputRef.current?.select()
      return
    }
    setEditing(false)
    setInvalid(false)
    if (parsed - 1 !== index) {
      onMove(parsed - 1)
    }
  }

  if (editing) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault()
          e.stopPropagation()
          commit()
        }}
        onPointerDown={stopPropagation}
        onMouseDown={stopPropagation}
        onTouchStart={stopPropagation}
        onClick={stopPropagation}
        className="relative flex items-center gap-1"
      >
        <input
          ref={inputRef}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={draft}
          aria-label={`Set position for image ${position} (1 to ${count})`}
          aria-invalid={invalid}
          onChange={(e) => {
            const digitsOnly = e.target.value.replace(/[^\d]/g, "")
            setDraft(digitsOnly)
            if (invalid) setInvalid(false)
          }}
          onBlur={cancel}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault()
              e.stopPropagation()
              cancel()
            } else if (e.key === "Enter") {
              e.preventDefault()
              e.stopPropagation()
              commit()
            }
          }}
          className={cn(
            "h-7 w-11 rounded-md border bg-background/95 px-1.5 text-center text-xs font-bold tabular-nums text-foreground shadow-md outline-none backdrop-blur-sm",
            invalid
              ? "border-destructive ring-2 ring-destructive/40"
              : "border-primary ring-2 ring-primary/30"
          )}
        />
        <span className="rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-white/90 tabular-nums backdrop-blur-sm">
          /{count}
        </span>
        {invalid && (
          <span
            role="alert"
            className="absolute left-0 top-8 whitespace-nowrap rounded-md bg-destructive px-2 py-0.5 text-[10px] font-semibold text-destructive-foreground shadow-md"
          >
            Enter 1–{count}
          </span>
        )}
      </form>
    )
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={stopPropagation}
      onMouseDown={stopPropagation}
      onTouchStart={stopPropagation}
      onClick={(e) => {
        e.stopPropagation()
        if (!disabled) {
          setDraft(String(position))
          setEditing(true)
        }
      }}
      title={disabled ? `Position ${position}` : `Position ${position} — click to change`}
      aria-label={`Image position ${position}${isFirst ? " (First image)" : ""}. Click to edit position.`}
      className={cn(
        "group/badge flex h-7 items-center gap-1 rounded-md px-2 text-xs font-bold tabular-nums shadow-sm backdrop-blur-md transition-all",
        isFirst
          ? "bg-primary text-primary-foreground ring-1 ring-white/25"
          : "bg-black/70 text-white ring-1 ring-white/15 hover:bg-black/85",
        !disabled && "cursor-pointer hover:scale-[1.04] active:scale-[0.98]"
      )}
    >
      <span>{position}</span>
      {isFirst && (
        <span className="text-[10px] font-semibold uppercase tracking-wide opacity-90">
          First
        </span>
      )}
      {!disabled && (
        <Pencil
          className={cn(
            "size-2.5 opacity-0 transition-opacity group-hover/badge:opacity-90 group-hover/card:opacity-70",
            "max-sm:opacity-70"
          )}
          aria-hidden="true"
        />
      )}
    </button>
  )
})

interface SortablePhotoCardProps {
  photo: GalleryPhoto
  index: number
  count: number
  disabled: boolean
  replacing: boolean
  isAnyDragging: boolean
  onMoveById: (photoId: string, toIndex: number) => void
  onReplaceById: (photoId: string, file: File) => void
  onDeleteById: (photoId: string, url: string) => void
  onImageSettled: (photoId: string, status: "loaded" | "error") => void
}

const SortablePhotoCard = memo(function SortablePhotoCard({
  photo,
  index,
  count,
  disabled,
  replacing,
  isAnyDragging,
  onMoveById,
  onReplaceById,
  onDeleteById,
  onImageSettled,
}: SortablePhotoCardProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const locked = disabled || count < 2
  const isFirst = index === 0
  const position = index + 1
  const fileLabel = useMemo(() => getFileLabel(photo.url), [photo.url])

  const handleImageStatus = useCallback(
    (status: "loaded" | "error") => onImageSettled(photo.id, status),
    [onImageSettled, photo.id]
  )

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: photo.id,
    disabled: locked,
  })

  const style = useMemo<React.CSSProperties>(
    () => ({
      transform: CSS.Translate.toString(transform),
      transition: isDragging ? undefined : transition || "transform 220ms cubic-bezier(0.25, 1, 0.5, 1)",
      willChange: isAnyDragging ? "transform" : undefined,
    }),
    [transform, transition, isDragging, isAnyDragging]
  )

  const handleMove = useCallback(
    (toIndex: number) => onMoveById(photo.id, toIndex),
    [onMoveById, photo.id]
  )

  return (
    <div
      ref={setNodeRef}
      style={style}
      title={fileLabel}
      className={cn(
        "group/card relative aspect-[4/3] min-w-0 overflow-hidden rounded-xl border bg-card transition-[border-color,box-shadow] duration-150",
        isFirst && !isDragging && "border-primary/60 ring-1 ring-primary/25",
        !isFirst && !isDragging && "border-border hover:border-primary/40",
        isDragging && "border-2 border-dashed border-primary/60 bg-primary/5 shadow-inner"
      )}
    >
      {/* Keep the image mounted at reduced opacity when dragging to preserve the placeholder & avoid reloads */}
      <div
        className={cn(
          "relative size-full touch-pan-y select-none transition-opacity duration-150",
          !locked && "cursor-grab active:cursor-grabbing",
          isDragging ? "opacity-25 saturate-50" : "opacity-100"
        )}
        {...attributes}
        {...listeners}
        aria-label={`Gallery image ${position}${isFirst ? " (First image)" : ""}. Drag to reorder, or press Space and use arrow keys.`}
      >
        <GalleryImage
          src={photo.url}
          alt={`Gallery image ${position}`}
          priority={index < 4}
          onLoadStatusChange={handleImageStatus}
          className={cn(
            "transition-transform duration-200",
            !isAnyDragging && !isDragging && "group-hover/card:scale-[1.03]"
          )}
        />

        {/* Subtle top gradient scrim for badge readability */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/45 via-black/15 to-transparent"
          aria-hidden="true"
        />

        {/* Subtle drag handle indicator on bottom-left (visual affordance; entire image is draggable) */}
        {!locked && !isDragging && (
          <div
            className={cn(
              "pointer-events-none absolute bottom-2 left-2 flex h-7 items-center gap-1 rounded-md bg-black/65 px-1.5 text-[10px] font-medium text-white/95 backdrop-blur-sm transition-opacity duration-150",
              "opacity-0 group-hover/card:opacity-100 max-sm:opacity-85"
            )}
            aria-hidden="true"
          >
            <GripVertical className="size-3.5" />
            <span className="hidden sm:inline">Drag</span>
          </div>
        )}

        {/* Loading overlay during image replace */}
        {replacing && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-1.5 bg-background/75 backdrop-blur-sm">
            <Loader2 className="size-5 animate-spin text-primary" />
            <span className="text-[11px] font-medium text-foreground">Replacing…</span>
          </div>
        )}
      </div>

      {/* Original position ghost label while dragged */}
      {isDragging && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          aria-hidden="true"
        >
          <span className="rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary tabular-nums ring-1 ring-primary/30 backdrop-blur-xs">
            #{position}
          </span>
        </div>
      )}

      {/* Position Badge (Top-Left, inline editable) */}
      {!isDragging && (
        <div className="absolute left-2 top-2 z-10">
          <PositionBadgeEditor
            index={index}
            count={count}
            isFirst={isFirst}
            disabled={locked}
            onMove={handleMove}
          />
        </div>
      )}

      {/* Actions (Top-Right: hover on desktop, always visible compact on mobile) */}
      {!isDragging && (
        <div
          onPointerDown={stopPropagation}
          onMouseDown={stopPropagation}
          onTouchStart={stopPropagation}
          className={cn(
            "absolute right-2 top-2 z-10 flex items-center gap-1 rounded-lg bg-black/65 p-1 backdrop-blur-md transition-opacity duration-150",
            "sm:opacity-0 sm:group-hover/card:opacity-100 sm:group-focus-within/card:opacity-100",
            "max-sm:opacity-100"
          )}
        >
          <input
            hidden
            type="file"
            ref={inputRef}
            accept="image/*"
            disabled={disabled}
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ""
              if (file) onReplaceById(photo.id, file)
            }}
          />
          <button
            type="button"
            disabled={disabled}
            title="Replace image"
            aria-label={`Replace gallery image ${position}`}
            onClick={(e) => {
              e.stopPropagation()
              inputRef.current?.click()
            }}
            className="flex size-8 items-center justify-center rounded-md text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50 sm:size-7"
          >
            {replacing ? <Loader2 className="size-3.5 animate-spin" /> : <Replace className="size-3.5" />}
          </button>
          <button
            type="button"
            disabled={disabled}
            title="Delete image"
            aria-label={`Delete gallery image ${position}`}
            onClick={(e) => {
              e.stopPropagation()
              onDeleteById(photo.id, photo.url)
            }}
            className="flex size-8 items-center justify-center rounded-md text-red-300 transition-colors hover:bg-red-500/80 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50 sm:size-7"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  )
})

interface DragPreviewCardProps {
  photo: GalleryPhoto
  index: number
}

const DragPreviewCard = memo(function DragPreviewCard({ photo, index }: DragPreviewCardProps) {
  const position = index + 1
  const isFirst = index === 0

  return (
    <div className="aspect-[4/3] w-full scale-[1.04] cursor-grabbing overflow-hidden rounded-xl border-2 border-primary bg-card shadow-2xl ring-4 ring-primary/20">
      <div className="relative size-full">
        <GalleryImage src={photo.url} alt={`Dragging gallery image ${position}`} priority />
        <div className="absolute left-2 top-2">
          <span
            className={cn(
              "inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-bold tabular-nums shadow-md",
              isFirst
                ? "bg-primary text-primary-foreground"
                : "bg-black/80 text-white"
            )}
          >
            <GripVertical className="size-3 opacity-80" aria-hidden="true" />
            {position}
            {isFirst && (
              <span className="text-[10px] font-semibold uppercase tracking-wide opacity-90">
                First
              </span>
            )}
          </span>
        </div>
      </div>
    </div>
  )
})

const dropAnimation: DropAnimation = {
  duration: 210,
  easing: "cubic-bezier(0.25, 1, 0.5, 1)",
  sideEffects: defaultDropAnimationSideEffects({
    styles: {
      active: {
        opacity: "0.3",
      },
    },
  }),
}

interface EventMediaGalleryProps {
  photos: GalleryPhoto[]
  disabled: boolean
  uploadingPhotoId: string | null
  canUndo: boolean
  onMoveById: (photoId: string, toIndex: number) => void
  onUndoReorder: () => void
  onReplaceById: (photoId: string, file: File) => void
  onDeleteById: (photoId: string, url: string) => void
}

export const EventMediaGallery = memo(function EventMediaGallery({
  photos,
  disabled,
  uploadingPhotoId,
  canUndo,
  onMoveById,
  onUndoReorder,
  onReplaceById,
  onDeleteById,
}: EventMediaGalleryProps) {
  const dndId = useId()
  const [activeId, setActiveId] = useState<string | null>(null)
  const [isMounted, setIsMounted] = useState(false)
  const [settledIds, setSettledIds] = useState<Record<string, "loaded" | "error">>({})

  useEffect(() => {
    setIsMounted(true)
  }, [])

  const handleImageSettled = useCallback((photoId: string, status: "loaded" | "error") => {
    setSettledIds((prev) => (prev[photoId] === status ? prev : { ...prev, [photoId]: status }))
  }, [])

  const loadedCount = useMemo(
    () => photos.reduce((acc, photo) => (settledIds[photo.id] ? acc + 1 : acc), 0),
    [photos, settledIds]
  )
  const isStillLoading = photos.length > 0 && loadedCount < photos.length

  // Separate Mouse & Touch sensors for crisp desktop dragging + scroll-friendly mobile touch
  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 180,
        tolerance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const itemIds = useMemo(() => photos.map((p) => p.id), [photos])

  const activeIndex = useMemo(
    () => (activeId ? photos.findIndex((p) => p.id === activeId) : -1),
    [activeId, photos]
  )
  const activePhoto = activeIndex >= 0 ? photos[activeIndex] : null

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(String(event.active.id))
  }, [])

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event
      setActiveId(null)
      if (!over || active.id === over.id) return
      const toIndex = photos.findIndex((p) => p.id === over.id)
      if (toIndex !== -1) {
        onMoveById(String(active.id), toIndex)
      }
    },
    [photos, onMoveById]
  )

  const handleDragCancel = useCallback(() => {
    setActiveId(null)
  }, [])

  if (photos.length === 0) return null

  const overlay = (
    <DragOverlay dropAnimation={dropAnimation} zIndex={60}>
      {activePhoto ? <DragPreviewCard photo={activePhoto} index={activeIndex} /> : null}
    </DragOverlay>
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-muted-foreground">
            {photos.length > 1 ? (
              <>
                Drag images to reorder, or click a position number to jump directly.
                <span className="hidden sm:inline"> Press Escape to cancel while dragging.</span>
              </>
            ) : (
              "Add more images to reorder your gallery."
            )}
          </p>
          {isStillLoading && (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums"
            >
              <Loader2 className="size-3 animate-spin text-primary" />
              Loading {loadedCount}/{photos.length}
            </span>
          )}
        </div>
        {canUndo && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={onUndoReorder}
            className="h-7 gap-1.5 px-2.5 text-xs font-medium"
          >
            <Undo2 className="size-3.5" />
            Undo reorder
          </Button>
        )}
      </div>

      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCenter}
        measuring={{
          droppable: {
            strategy: MeasuringStrategy.WhileDragging,
          },
        }}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext items={itemIds} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4 xl:gap-3.5">
            {photos.map((photo, index) => (
              <SortablePhotoCard
                key={photo.id}
                photo={photo}
                index={index}
                count={photos.length}
                disabled={disabled}
                replacing={uploadingPhotoId === photo.id}
                isAnyDragging={activeId !== null}
                onMoveById={onMoveById}
                onReplaceById={onReplaceById}
                onDeleteById={onDeleteById}
                onImageSettled={handleImageSettled}
              />
            ))}
          </div>
        </SortableContext>

        {isMounted ? createPortal(overlay, document.body) : null}
      </DndContext>
    </div>
  )
})
