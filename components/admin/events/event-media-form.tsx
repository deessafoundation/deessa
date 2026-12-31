"use client"

import { useState, useRef, useCallback, useEffect, useMemo } from "react"
import { arrayMove } from "@dnd-kit/sortable"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Loader2,
  X,
  Upload,
  Trash2,
  Replace,
  Check,
  AlertTriangle,
  Link2,
  Save,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { updateEvent } from "@/lib/actions/events-module/event-crud"
import { notifications } from "@/lib/notifications"
import type { EventModuleEvent } from "@/lib/types/events-module"
import { EventMediaGallery, GalleryImage, type GalleryPhoto } from "./event-media-gallery"
import { useOptionalEventPageConfig } from "./event-page-config-context"

function MediaPreviewImage({
  src,
  alt,
  className,
  priority = false,
}: {
  src: string
  alt: string
  className?: string
  priority?: boolean
}) {
  return <GalleryImage src={src} alt={alt} className={className} priority={priority} />
}

interface EventMediaFormProps {
  event: EventModuleEvent
  onSave?: (updates: Partial<EventModuleEvent>) => void
}

const BUCKET = "event-images"
const MAX_SIZE_MB = 5
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024
const ACCEPTED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"]
const MAX_GALLERY = 15
const MAX_REORDER_HISTORY = 20

function getStoragePathFromUrl(url: string, bucket: string): string | null {
  if (!url) return null
  const marker = `/storage/v1/object/public/${bucket}/`
  const index = url.indexOf(marker)
  if (index === -1) return null
  return decodeURIComponent(url.slice(index + marker.length))
}

export function EventMediaForm({ event, onSave }: EventMediaFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [bannerUrl, setBannerUrl] = useState(event.banner_url || "")
  const [imageUrl, setImageUrl] = useState(event.image || "")
  // Keep each photo's identity independent of its position, even for repeated URLs.
  const [photos, setPhotos] = useState<GalleryPhoto[]>(() =>
    (event.gallery || []).map((url, index) => ({ id: `photo-${index}`, url }))
  )
  const [reorderHistory, setReorderHistory] = useState<GalleryPhoto[][]>([])
  const gallery = useMemo(() => photos.map((photo) => photo.url), [photos])
  const nextPhotoId = useRef(photos.length)
  const photosRef = useRef(photos)
  photosRef.current = photos

  const [newGalleryUrl, setNewGalleryUrl] = useState("")
  const [albumUrl, setAlbumUrl] = useState("")
  const [initialAlbumUrl, setInitialAlbumUrl] = useState("")
  const [uploadingField, setUploadingField] = useState<string | null>(null)
  const [uploadingPhotoId, setUploadingPhotoId] = useState<string | null>(null)
  const galleryBusy = isLoading || uploadingField !== null || uploadingPhotoId !== null

  const galleryBusyRef = useRef(galleryBusy)
  galleryBusyRef.current = galleryBusy

  const handleMoveById = useCallback((photoId: string, toIndex: number) => {
    if (galleryBusyRef.current) return
    setPhotos((current) => {
      const fromIndex = current.findIndex((p) => p.id === photoId)
      if (fromIndex === -1 || fromIndex === toIndex || toIndex < 0 || toIndex >= current.length) {
        return current
      }
      setReorderHistory((history) => [...history.slice(-(MAX_REORDER_HISTORY - 1)), current])
      return arrayMove(current, fromIndex, toIndex)
    })
  }, [])

  const handleUndoReorder = useCallback(() => {
    if (galleryBusyRef.current) return
    setReorderHistory((history) => {
      if (history.length === 0) return history
      const previous = history[history.length - 1]
      setPhotos(previous)
      return history.slice(0, -1)
    })
  }, [])

  const sharedPageConfig = useOptionalEventPageConfig()

  useEffect(() => {
    if (sharedPageConfig) {
      if (sharedPageConfig.config) {
        const url = sharedPageConfig.config.glimpses?.photos_card?.url || ""
        setAlbumUrl((prev) => (prev === initialAlbumUrl ? url : prev))
        setInitialAlbumUrl(url)
      }
      return
    }
    let active = true
    fetch(`/api/admin/events/${event.id}/page-config`)
      .then((r) => r.json())
      .then((res) => {
        if (!active) return
        const url = res?.config?.glimpses?.photos_card?.url || ""
        setAlbumUrl(url)
        setInitialAlbumUrl(url)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [event.id, sharedPageConfig, initialAlbumUrl])
  const [showBannerUrl, setShowBannerUrl] = useState(false)
  const [showImageUrl, setShowImageUrl] = useState(false)
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; url: string; field: string; photoId?: string }>({
    open: false,
    url: "",
    field: "",
  })
  const [savedSnapshot, setSavedSnapshot] = useState(() => ({
    bannerUrl: event.banner_url || "",
    imageUrl: event.image || "",
    gallery: event.gallery || [],
  }))

  const isDirty =
    bannerUrl !== savedSnapshot.bannerUrl ||
    imageUrl !== savedSnapshot.imageUrl ||
    albumUrl.trim() !== initialAlbumUrl ||
    gallery.length !== savedSnapshot.gallery.length ||
    gallery.some((u, i) => u !== savedSnapshot.gallery[i])

  const bannerInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const galleryInputRef = useRef<HTMLInputElement>(null)

  // Validate file before upload
  function validateFile(file: File): string | null {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      return `Invalid file type. Accepted: PNG, JPG, WEBP, GIF`
    }
    if (file.size > MAX_SIZE_BYTES) {
      return `File too large. Maximum size is ${MAX_SIZE_MB}MB`
    }
    return null
  }

  // Upload file to Supabase storage
  async function uploadFile(file: File): Promise<string | null> {
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      notifications.showError({ description: "You must be logged in to upload files" })
      return null
    }

    const fileExt = file.name.split(".").pop()?.toLowerCase()
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
    const filePath = `${user.id}/${fileName}`

    const { data, error } = await supabase.storage
      .from(BUCKET)
      .upload(filePath, file, { cacheControl: "3600", upsert: false })

    if (error) {
      notifications.showError({ description: error.message || "Upload failed" })
      return null
    }

    const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(data.path)
    return urlData.publicUrl
  }

  // Delete file from Supabase storage
  async function deleteFromStorage(url: string): Promise<boolean> {
    const path = getStoragePathFromUrl(url, BUCKET)
    if (!path) return true // External URL, nothing to delete

    const supabase = createClient()
    const { error } = await supabase.storage.from(BUCKET).remove([path])
    if (error) {
      console.warn("Storage delete warning:", error.message)
      return false
    }
    return true
  }

  // Handle file upload for any field
  const handleFileUpload = useCallback(
    async (file: File, field: string) => {
      const validationError = validateFile(file)
      if (validationError) {
        notifications.showError({ description: validationError })
        return
      }

      setUploadingField(field)
      const url = await uploadFile(file)
      setUploadingField(null)

      if (url) {
        if (field === "banner") setBannerUrl(url)
        else if (field === "image") setImageUrl(url)
        notifications.showSuccess({ description: "Image uploaded successfully" })
      }
    },
    []
  )

  // Handle file input change
  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>, field: string) {
    const file = e.target.files?.[0]
    if (file) handleFileUpload(file, field)
    if (e.target) e.target.value = ""
  }

  // Handle drag and drop
  function handleDrop(e: React.DragEvent, field: string) {
    e.preventDefault()
    e.stopPropagation()
    const file = e.dataTransfer.files?.[0]
    if (file) handleFileUpload(file, field)
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault()
    e.stopPropagation()
  }

  // Handle URL input
  function handleUrlSubmit(url: string, field: string) {
    if (!url.trim()) return
    // Basic URL validation
    try {
      new URL(url)
      if (field === "banner") setBannerUrl(url)
      else if (field === "image") setImageUrl(url)
    } catch {
      notifications.showError({ description: "Invalid URL format" })
    }
  }

  // Remove image (from form + storage)
  async function handleRemove(field: string, url: string, photoId?: string) {
    if (field === "banner") {
      await deleteFromStorage(url)
      setBannerUrl("")
    } else if (field === "image") {
      await deleteFromStorage(url)
      setImageUrl("")
    } else if (field === "gallery" && photoId) {
      const current = photosRef.current
      if (!current.some((item) => item.id !== photoId && item.url === url)) await deleteFromStorage(url)
      setPhotos((prev) => prev.filter((photo) => photo.id !== photoId))
      setReorderHistory([])
    }
    setDeleteDialog({ open: false, url: "", field: "" })
    notifications.showSuccess({ description: "Image removed" })
  }

  // Add gallery image from URL
  function addGalleryImage() {
    if (galleryBusy) return
    if (gallery.length >= MAX_GALLERY) {
      notifications.showError({ description: `Maximum ${MAX_GALLERY} images allowed` })
      return
    }
    if (newGalleryUrl.trim()) {
      try {
        new URL(newGalleryUrl)
        const photo = { id: `photo-${nextPhotoId.current++}`, url: newGalleryUrl.trim() }
        setPhotos((current) => [...current, photo])
        setReorderHistory([])
        setNewGalleryUrl("")
      } catch {
        notifications.showError({ description: "Invalid URL format" })
      }
    }
  }

  // Replace a single gallery image cleanly using stable photoId
  const handleReplaceById = useCallback(async (photoId: string, file: File) => {
    const validationError = validateFile(file)
    if (validationError) {
      notifications.showError({ description: validationError })
      return
    }
    const current = photosRef.current
    const target = current.find((p) => p.id === photoId)
    if (!target) return
    const oldUrl = target.url
    setUploadingPhotoId(photoId)
    const newUrl = await uploadFile(file)
    setUploadingPhotoId(null)
    if (newUrl) {
      setPhotos((prev) => prev.map((photo) => (photo.id === photoId ? { ...photo, url: newUrl } : photo)))
      setReorderHistory([])
      if (oldUrl && !photosRef.current.some((item) => item.id !== photoId && item.url === oldUrl)) {
        void deleteFromStorage(oldUrl)
      }
      notifications.showSuccess({ description: "Gallery image replaced" })
    }
  }, [])

  const handleRequestDeleteById = useCallback((photoId: string, url: string) => {
    setDeleteDialog({ open: true, url, field: "gallery", photoId })
  }, [])

  // Add gallery image from file (parallelized)
  async function handleGalleryUpload(e: React.ChangeEvent<HTMLInputElement>) {
    if (galleryBusy) return
    const files = e.target.files
    if (!files) return

    const remaining = MAX_GALLERY - gallery.length
    if (remaining <= 0) {
      notifications.showError({ description: `Maximum ${MAX_GALLERY} images allowed. Remove some first.` })
      if (e.target) e.target.value = ""
      return
    }

    const selected = Array.from(files).slice(0, remaining)
    const validFiles: File[] = []
    for (const file of selected) {
      const validationError = validateFile(file)
      if (validationError) {
        notifications.showError({ description: `${file.name}: ${validationError}` })
      } else {
        validFiles.push(file)
      }
    }

    if (validFiles.length === 0) {
      if (e.target) e.target.value = ""
      return
    }

    setUploadingField("gallery")
    const results = await Promise.all(validFiles.map((file) => uploadFile(file)))
    const newUrls = results.filter((u): u is string => Boolean(u))

    if (newUrls.length > 0) {
      const additions = newUrls.map((url) => ({ id: `photo-${nextPhotoId.current++}`, url }))
      setPhotos((current) => [...current, ...additions])
      setReorderHistory([])
      const skipped = Array.from(files).length - newUrls.length
      if (skipped > 0) {
        notifications.showSuccess({ description: `${newUrls.length} uploaded, ${skipped} skipped (limit: ${MAX_GALLERY})` })
      } else {
        notifications.showSuccess({ description: `${newUrls.length} image(s) uploaded` })
      }
    }

    setUploadingField(null)
    if (e.target) e.target.value = ""
  }

  // Save changes
  async function handleSave() {
    setIsLoading(true)
    const result = await updateEvent(event.id, {
      banner_url: bannerUrl || undefined,
      image: imageUrl || undefined,
      gallery,
    })

    let albumError: string | null = null
    const trimmedAlbum = albumUrl.trim()
    if (!result.error && trimmedAlbum !== initialAlbumUrl) {
      try {
        let currentConfig = sharedPageConfig?.config
        if (!currentConfig) {
          const res = await fetch(`/api/admin/events/${event.id}/page-config`)
          const json = await res.json()
          currentConfig = json?.config
        }
        const updatedConfig = {
          ...(currentConfig || {}),
          glimpses: {
            ...(currentConfig?.glimpses || {}),
            photos_card: {
              ...(currentConfig?.glimpses?.photos_card || {}),
              url: trimmedAlbum,
            },
          },
        }
        const putRes = await fetch(`/api/admin/events/${event.id}/page-config`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ config: updatedConfig }),
        })
        if (!putRes.ok) {
          albumError = "Media saved, but failed to save external album link"
        } else {
          const putJson = await putRes.json().catch(() => null)
          if (putJson?.config) {
            sharedPageConfig?.setConfigData(putJson.config)
          }
          setInitialAlbumUrl(trimmedAlbum)
        }
      } catch {
        albumError = "Media saved, but failed to save external album link"
      }
    }

    setIsLoading(false)

    if (result.error) {
      notifications.showError({ description: result.error })
    } else if (albumError) {
      notifications.showError({ description: albumError })
    } else {
      notifications.showSuccess({ description: "Media saved successfully" })
      setReorderHistory([])
      setSavedSnapshot({
        bannerUrl,
        imageUrl,
        gallery: [...gallery],
      })
      onSave?.({
        banner_url: bannerUrl || undefined,
        image: imageUrl || undefined,
        gallery,
      })
    }
  }

  return (
    <div className="space-y-6">
      {/* Banner Image */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5 sm:py-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold">Banner Image</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1">
                Hero image for the event detail page. Recommended: 1920x600px
              </p>
            </div>
            {bannerUrl && (
              <Badge variant="secondary" className="shrink-0 bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Check className="mr-1 size-3" /> Set
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          {bannerUrl ? (
            <div className="space-y-3 sm:space-y-4">
              <div className="relative group rounded-xl overflow-hidden border border-border h-36 sm:h-48">
                <MediaPreviewImage src={bannerUrl} alt="Banner" className="w-full h-full object-cover" priority />
                <div className="hidden sm:flex absolute inset-0 bg-black/0 group-hover:bg-black/40 group-focus-within:bg-black/40 transition-colors items-center justify-center gap-2 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">
                  <button
                    onClick={() => {
                      const input = document.createElement("input")
                      input.type = "file"
                      input.accept = "image/*"
                      input.onchange = (e) => {
                        const file = (e.target as HTMLInputElement).files?.[0]
                        if (file) handleFileUpload(file, "banner")
                      }
                      input.click()
                    }}
                    className="flex items-center gap-2 rounded-lg bg-white/90 px-4 py-2 text-sm font-medium text-foreground hover:bg-white transition-colors"
                  >
                    <Replace className="size-4" />
                    Replace
                  </button>
                  <button
                    onClick={() => setDeleteDialog({ open: true, url: bannerUrl, field: "banner" })}
                    className="flex items-center gap-2 rounded-lg bg-red-500/90 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 transition-colors"
                  >
                    <Trash2 className="size-4" />
                    Delete
                  </button>
                </div>
              </div>

              {/* Mobile action bar for Banner */}
              <div className="flex sm:hidden items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const input = document.createElement("input")
                    input.type = "file"
                    input.accept = "image/*"
                    input.onchange = (e) => {
                      const file = (e.target as HTMLInputElement).files?.[0]
                      if (file) handleFileUpload(file, "banner")
                    }
                    input.click()
                  }}
                  className="h-8 text-xs flex-1"
                >
                  <Replace className="size-3.5 mr-1.5" />
                  Replace Banner
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setDeleteDialog({ open: true, url: bannerUrl, field: "banner" })}
                  className="h-8 text-xs"
                >
                  <Trash2 className="size-3.5 mr-1.5" />
                  Delete
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Input
                  value={bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                  placeholder="Or enter image URL"
                  className="text-xs font-mono"
                />
                <Button variant="outline" size="sm" onClick={() => handleUrlSubmit(bannerUrl, "banner")}>
                  <Link2 className="size-3" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div
                className="border-2 border-dashed rounded-xl p-5 sm:p-8 text-center hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-pointer"
                onDrop={(e) => handleDrop(e, "banner")}
                onDragOver={handleDragOver}
                onClick={() => bannerInputRef.current?.click()}
              >
                <input
                  ref={bannerInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, "banner")}
                  className="hidden"
                />
                {uploadingField === "banner" ? (
                  <Loader2 className="mx-auto h-8 w-8 sm:h-10 sm:w-10 animate-spin text-primary mb-2 sm:mb-3" />
                ) : (
                  <Upload className="mx-auto h-8 w-8 sm:h-10 sm:w-10 text-muted-foreground mb-2 sm:mb-3" />
                )}
                <p className="text-sm font-medium text-foreground">
                  {uploadingField === "banner" ? "Uploading..." : "Click to upload or drag & drop"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  PNG, JPG, WEBP, GIF up to {MAX_SIZE_MB}MB
                </p>
              </div>
              {!showBannerUrl ? (
                <button
                  type="button"
                  onClick={() => setShowBannerUrl(true)}
                  className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors mx-auto"
                >
                  <Link2 className="size-3" />
                  Or paste an image URL
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <Input
                    value={bannerUrl}
                    onChange={(e) => setBannerUrl(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className="text-xs font-mono"
                    autoFocus
                  />
                  <Button variant="outline" size="sm" onClick={() => handleUrlSubmit(bannerUrl, "banner")}>
                    <Check className="size-3" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setShowBannerUrl(false)}>
                    <X className="size-3" />
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Card Thumbnail */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5 sm:py-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold">Card Thumbnail</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1">
                Image shown on event cards. Recommended: 400x300px
              </p>
            </div>
            {imageUrl && (
              <Badge variant="secondary" className="shrink-0 bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Check className="mr-1 size-3" /> Set
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          {imageUrl ? (
            <div className="space-y-3 sm:space-y-4">
              <div className="relative group inline-block rounded-xl overflow-hidden border border-border max-w-full h-36 sm:h-40 w-full sm:w-64 max-w-xs">
                <MediaPreviewImage src={imageUrl} alt="Thumbnail" className="w-full h-full object-cover" priority />
                <div className="hidden sm:flex absolute inset-0 bg-black/0 group-hover:bg-black/40 group-focus-within:bg-black/40 transition-colors items-center justify-center gap-2 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">
                  <button
                    onClick={() => {
                      const input = document.createElement("input")
                      input.type = "file"
                      input.accept = "image/*"
                      input.onchange = (e) => {
                        const file = (e.target as HTMLInputElement).files?.[0]
                        if (file) handleFileUpload(file, "image")
                      }
                      input.click()
                    }}
                    className="flex items-center gap-2 rounded-lg bg-white/90 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-white transition-colors"
                  >
                    <Replace className="size-3" />
                    Replace
                  </button>
                  <button
                    onClick={() => setDeleteDialog({ open: true, url: imageUrl, field: "image" })}
                    className="flex items-center gap-2 rounded-lg bg-red-500/90 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-600 transition-colors"
                  >
                    <Trash2 className="size-3" />
                    Delete
                  </button>
                </div>
              </div>

              {/* Mobile action bar for Thumbnail */}
              <div className="flex sm:hidden items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const input = document.createElement("input")
                    input.type = "file"
                    input.accept = "image/*"
                    input.onchange = (e) => {
                      const file = (e.target as HTMLInputElement).files?.[0]
                      if (file) handleFileUpload(file, "image")
                    }
                    input.click()
                  }}
                  className="h-8 text-xs flex-1"
                >
                  <Replace className="size-3.5 mr-1.5" />
                  Replace Thumbnail
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setDeleteDialog({ open: true, url: imageUrl, field: "image" })}
                  className="h-8 text-xs"
                >
                  <Trash2 className="size-3.5 mr-1.5" />
                  Delete
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Or enter image URL"
                  className="text-xs font-mono"
                />
                <Button variant="outline" size="sm" onClick={() => handleUrlSubmit(imageUrl, "image")}>
                  <Link2 className="size-3" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div
                className="border-2 border-dashed rounded-xl p-8 text-center hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-pointer"
                onDrop={(e) => handleDrop(e, "image")}
                onDragOver={handleDragOver}
                onClick={() => imageInputRef.current?.click()}
              >
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, "image")}
                  className="hidden"
                />
                {uploadingField === "image" ? (
                  <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary mb-3" />
                ) : (
                  <Upload className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
                )}
                <p className="text-sm font-medium text-foreground">
                  {uploadingField === "image" ? "Uploading..." : "Click to upload or drag & drop"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  PNG, JPG, WEBP, GIF up to {MAX_SIZE_MB}MB
                </p>
              </div>
              {!showImageUrl ? (
                <button
                  type="button"
                  onClick={() => setShowImageUrl(true)}
                  className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors mx-auto"
                >
                  <Link2 className="size-3" />
                  Or paste an image URL
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <Input
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className="text-xs font-mono"
                    autoFocus
                  />
                  <Button variant="outline" size="sm" onClick={() => handleUrlSubmit(imageUrl, "image")}>
                    <Check className="size-3" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setShowImageUrl(false)}>
                    <X className="size-3" />
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Gallery */}
      <Card>
        <CardHeader className="rounded-t-xl border-b border-border bg-muted/30 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base font-semibold">Gallery</CardTitle>
              <p className="mt-0.5 text-xs text-muted-foreground sm:mt-1">
                Upload up to {MAX_GALLERY} highlight photos and optionally link an external album for all photos
              </p>
            </div>
            {gallery.length > 0 && (
              <Badge variant="secondary" className="shrink-0 text-xs tabular-nums">
                {gallery.length}/{MAX_GALLERY}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4 p-4 sm:p-6">
          <EventMediaGallery
            photos={photos}
            disabled={galleryBusy}
            uploadingPhotoId={uploadingPhotoId}
            canUndo={reorderHistory.length > 0}
            onMoveById={handleMoveById}
            onUndoReorder={handleUndoReorder}
            onReplaceById={handleReplaceById}
            onDeleteById={handleRequestDeleteById}
          />

          {/* Add Images */}
          {gallery.length >= MAX_GALLERY ? (
            <div className="rounded-xl border border-dashed border-muted-foreground/20 bg-muted/30 p-4 sm:p-6 text-center">
              <p className="text-sm font-medium text-muted-foreground">
                Maximum {MAX_GALLERY} images reached
              </p>
              <p className="text-xs text-muted-foreground/60 mt-1">
                Remove an image to add a new one
              </p>
            </div>
          ) : (
            <div className="border-2 border-dashed rounded-xl p-5 sm:p-6 text-center hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-pointer"
              onDrop={(e) => {
                e.preventDefault()
                const files = e.dataTransfer.files
                if (files) {
                  const fakeEvent = { target: { files } } as any
                  handleGalleryUpload(fakeEvent)
                }
              }}
              onDragOver={handleDragOver}
              onClick={() => galleryInputRef.current?.click()}
            >
              <input
                ref={galleryInputRef}
                disabled={galleryBusy}
                type="file"
                accept="image/*"
                multiple
                onChange={handleGalleryUpload}
                className="hidden"
              />
              {uploadingField === "gallery" ? (
                <Loader2 className="mx-auto h-7 w-7 sm:h-8 sm:w-8 animate-spin text-primary mb-2" />
              ) : (
                <Upload className="mx-auto h-7 w-7 sm:h-8 sm:w-8 text-muted-foreground mb-2" />
              )}
              <p className="text-sm font-medium text-foreground">
                {uploadingField === "gallery" ? "Uploading..." : "Click or drag to add images"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {MAX_GALLERY - gallery.length} slot{MAX_GALLERY - gallery.length !== 1 ? "s" : ""} remaining • PNG, JPG, WEBP, GIF up to {MAX_SIZE_MB}MB each
              </p>
            </div>
          )}

          {/* URL Input */}
          {gallery.length < MAX_GALLERY && (
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                value={newGalleryUrl}
                onChange={(e) => setNewGalleryUrl(e.target.value)}
                placeholder="Or enter image URL"
                className="text-xs font-mono"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    addGalleryImage()
                  }
                }}
              />
              <Button type="button" variant="outline" size="sm" onClick={addGalleryImage} disabled={galleryBusy || !newGalleryUrl.trim()} className="h-9 sm:h-auto shrink-0">
                Add URL
              </Button>
            </div>
          )}

          {/* External Photo Album URL (Google Drive, Google Photos, Facebook, etc.) */}
          <div className="pt-3 border-t border-border space-y-2">
            <Label htmlFor="gallery-album-url" className="text-xs font-semibold">
              Full Photo Album Link (Google Drive / Google Photos / External Link)
            </Label>
            <Input
              id="gallery-album-url"
              type="url"
              value={albumUrl}
              onChange={(e) => setAlbumUrl(e.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              className="text-xs font-mono"
            />
            <p className="text-[11px] text-muted-foreground">
              Optional. When set, visitors will see a &ldquo;View All Photos&rdquo; button in the Gallery section to browse the complete album.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Floating Save Bar */}
      <div
        className={`sticky bottom-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border px-4 py-3 backdrop-blur-md transition-all duration-200 ${
          isDirty
            ? "border-amber-300/80 bg-card/95 shadow-lg ring-1 ring-amber-500/10 dark:border-amber-700/60"
            : "border-border bg-card/85 shadow-sm"
        }`}
      >
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span
            className={`size-2 rounded-full ${isDirty ? "bg-amber-500 animate-pulse" : "bg-emerald-500"}`}
            aria-hidden="true"
          />
          <span className={isDirty ? "font-medium text-foreground" : ""}>
            {isDirty ? "You have unsaved media changes" : "All media saved"}
          </span>
        </div>
        <Button
          type="button"
          onClick={handleSave}
          disabled={galleryBusy || !isDirty}
          size="sm"
          className="h-9 gap-1.5 px-5 font-semibold transition-all duration-150 active:scale-[0.97] w-full sm:w-auto"
        >
          {isLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Save Media
        </Button>
      </div>

      {/* Delete Confirmation Modal */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md mx-auto p-4 sm:p-6 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-100 dark:bg-red-950/60">
                <AlertTriangle className="size-5 text-red-600 dark:text-red-400" />
              </div>
              Delete Image
            </DialogTitle>
            <DialogDescription className="pt-1 text-sm leading-relaxed">
              This will permanently remove the image from storage.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs leading-relaxed text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 sm:text-sm">
            ⚠ <strong>This action cannot be undone.</strong> The image will be permanently deleted from the server.
          </div>
          <DialogFooter className="gap-2 sm:gap-2 flex-col-reverse sm:flex-row pt-2">
            <Button variant="outline" onClick={() => setDeleteDialog({ open: false, url: "", field: "" })} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => handleRemove(deleteDialog.field, deleteDialog.url, deleteDialog.photoId)}
              className="w-full sm:w-auto"
            >
              <Trash2 className="mr-2 size-4" />
              Delete Permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
