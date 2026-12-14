"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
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
  ImageOff,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { updateEvent } from "@/lib/actions/events-module/event-crud"
import { notifications } from "@/lib/notifications"
import type { EventModuleEvent } from "@/lib/types/events-module"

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
  const [loaded, setLoaded] = useState(false)
  const [errored, setErrored] = useState(false)

  useEffect(() => {
    setLoaded(false)
    setErrored(false)
  }, [src])

  if (errored) {
    return (
      <div className={`flex flex-col items-center justify-center bg-muted/50 text-muted-foreground ${className || ""}`}>
        <ImageOff className="size-5 mb-1 opacity-60" />
        <span className="text-[10px]">Failed to load</span>
      </div>
    )
  }

  return (
    <div className="relative w-full h-full">
      {!loaded && (
        <div className="absolute inset-0 animate-pulse bg-muted" aria-hidden="true" />
      )}
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "auto" : "low"}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setLoaded(true)
          setErrored(true)
        }}
        className={`${className || ""} transition-opacity duration-200 ${loaded ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  )
}

interface EventMediaFormProps {
  event: EventModuleEvent
  onSave?: (updates: Partial<EventModuleEvent>) => void
}

const BUCKET = "event-images"
const MAX_SIZE_MB = 5
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024
const ACCEPTED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"]

function getStoragePathFromUrl(url: string, bucket: string): string | null {
  if (!url) return null
  const marker = `/storage/v1/object/public/${bucket}/`
  const index = url.indexOf(marker)
  if (index === -1) return null
  return decodeURIComponent(url.slice(index + marker.length))
}

export function EventMediaForm({ event, onSave }: EventMediaFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [bannerUrl, setBannerUrl] = useState(event.banner_url || "")
  const [imageUrl, setImageUrl] = useState(event.image || "")
  const MAX_GALLERY = 15
  const [gallery, setGallery] = useState<string[]>(event.gallery || [])
  const [newGalleryUrl, setNewGalleryUrl] = useState("")
  const [albumUrl, setAlbumUrl] = useState("")
  const [initialAlbumUrl, setInitialAlbumUrl] = useState("")
  const [uploadingField, setUploadingField] = useState<string | null>(null)

  useEffect(() => {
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
  }, [event.id])
  const [showBannerUrl, setShowBannerUrl] = useState(false)
  const [showImageUrl, setShowImageUrl] = useState(false)
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; url: string; field: string; index?: number }>({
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
  async function handleRemove(field: string, url: string, index?: number) {
    if (field === "banner") {
      await deleteFromStorage(url)
      setBannerUrl("")
    } else if (field === "image") {
      await deleteFromStorage(url)
      setImageUrl("")
    } else if (field === "gallery" && index !== undefined) {
      await deleteFromStorage(url)
      setGallery(gallery.filter((_, i) => i !== index))
    }
    setDeleteDialog({ open: false, url: "", field: "" })
    notifications.showSuccess({ description: "Image removed" })
  }

  // Add gallery image from URL
  function addGalleryImage() {
    if (gallery.length >= MAX_GALLERY) {
      notifications.showError({ description: `Maximum ${MAX_GALLERY} images allowed` })
      return
    }
    if (newGalleryUrl.trim()) {
      try {
        new URL(newGalleryUrl)
        setGallery([...gallery, newGalleryUrl.trim()])
        setNewGalleryUrl("")
      } catch {
        notifications.showError({ description: "Invalid URL format" })
      }
    }
  }

  // Replace a single gallery image cleanly without double-uploading
  async function handleReplaceGalleryItem(index: number, file: File) {
    const validationError = validateFile(file)
    if (validationError) {
      notifications.showError({ description: validationError })
      return
    }
    const oldUrl = gallery[index]
    setUploadingField(`gallery-${index}`)
    const newUrl = await uploadFile(file)
    setUploadingField(null)
    if (newUrl) {
      setGallery((prev) => prev.map((item, i) => (i === index ? newUrl : item)))
      if (oldUrl) void deleteFromStorage(oldUrl)
      notifications.showSuccess({ description: "Gallery image replaced" })
    }
  }

  // Add gallery image from file (parallelized)
  async function handleGalleryUpload(e: React.ChangeEvent<HTMLInputElement>) {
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
      setGallery((prev) => [...prev, ...newUrls])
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
        const res = await fetch(`/api/admin/events/${event.id}/page-config`)
        const json = await res.json()
        const currentConfig = json?.config || {}
        const updatedConfig = {
          ...currentConfig,
          glimpses: {
            ...(currentConfig.glimpses || {}),
            photos_card: {
              ...(currentConfig.glimpses?.photos_card || {}),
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
            {bannerUrl && <Badge variant="secondary" className="bg-green-100 text-green-700 shrink-0"><Check className="size-3 mr-1" /> Set</Badge>}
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
            {imageUrl && <Badge variant="secondary" className="bg-green-100 text-green-700 shrink-0"><Check className="size-3 mr-1" /> Set</Badge>}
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
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5 sm:py-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold">Gallery</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5 sm:mt-1">
                Upload up to {MAX_GALLERY} highlight photos and optionally link a Google Drive or external album for all photos
              </p>
            </div>
            {gallery.length > 0 && <Badge variant="secondary" className="text-xs">{gallery.length}/{MAX_GALLERY} images</Badge>}
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 space-y-4">
          {/* Gallery Grid */}
          {gallery.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {gallery.map((url, index) => (
                <div
                  key={`${url}-${index}`}
                  className="relative group rounded-xl overflow-hidden border border-border bg-muted/20 flex flex-col [content-visibility:auto]"
                >
                  <div className="relative w-full h-28 sm:h-32">
                    <MediaPreviewImage src={url} alt={`Gallery ${index + 1}`} className="w-full h-full object-cover" />
                    {/* Desktop Hover Actions */}
                    <div className="hidden sm:flex absolute inset-0 bg-black/0 group-hover:bg-black/40 group-focus-within:bg-black/40 transition-colors items-center justify-center gap-1.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">
                      <button
                        type="button"
                        aria-label={`Replace gallery image ${index + 1}`}
                        onClick={() => {
                          const input = document.createElement("input")
                          input.type = "file"
                          input.accept = "image/*"
                          input.onchange = (e) => {
                            const file = (e.target as HTMLInputElement).files?.[0]
                            if (file) void handleReplaceGalleryItem(index, file)
                          }
                          input.click()
                        }}
                        className="p-1.5 rounded-lg bg-white/90 text-foreground hover:bg-white transition-colors"
                        title="Replace image"
                      >
                        {uploadingField === `gallery-${index}` ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Replace className="size-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete gallery image ${index + 1}`}
                        onClick={() => setDeleteDialog({ open: true, url, field: "gallery", index })}
                        className="p-1.5 rounded-lg bg-red-500/90 text-white hover:bg-red-600 transition-colors"
                        title="Delete image"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-1.5 sm:p-2">
                      <p className="text-[10px] text-white/80 truncate">{url.split("/").pop()}</p>
                    </div>
                  </div>

                  {/* Mobile Actions Bar for Gallery Item */}
                  <div className="flex sm:hidden items-center justify-between border-t border-border/60 bg-background/80 p-1.5 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const input = document.createElement("input")
                        input.type = "file"
                        input.accept = "image/*"
                        input.onchange = (e) => {
                          const file = (e.target as HTMLInputElement).files?.[0]
                          if (file) void handleReplaceGalleryItem(index, file)
                        }
                        input.click()
                      }}
                      className="flex-1 py-1 rounded bg-muted text-[11px] font-medium text-foreground flex items-center justify-center gap-1"
                    >
                      <Replace className="size-3" />
                      Swap
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete gallery image ${index + 1}`}
                      onClick={() => setDeleteDialog({ open: true, url, field: "gallery", index })}
                      className="px-2 py-1 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[11px] font-medium flex items-center justify-center"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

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
              <Button type="button" variant="outline" size="sm" onClick={addGalleryImage} disabled={!newGalleryUrl.trim()} className="h-9 sm:h-auto shrink-0">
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
          disabled={isLoading || !isDirty}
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
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-100">
                <AlertTriangle className="size-5 text-red-600" />
              </div>
              Delete Image
            </DialogTitle>
            <DialogDescription className="pt-1 text-sm leading-relaxed">
              This will permanently remove the image from storage.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-xs sm:text-sm text-red-700 leading-relaxed">
            ⚠ <strong>This action cannot be undone.</strong> The image will be permanently deleted from the server.
          </div>
          <DialogFooter className="gap-2 sm:gap-2 flex-col-reverse sm:flex-row pt-2">
            <Button variant="outline" onClick={() => setDeleteDialog({ open: false, url: "", field: "" })} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => handleRemove(deleteDialog.field, deleteDialog.url, deleteDialog.index)}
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
