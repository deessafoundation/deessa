"use client"

import { useRef, useState } from "react"
import { Download, ExternalLink, Loader2, Trash2, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { notifications } from "@/lib/notifications"
import {
  DECLARATION_MAX_BYTES,
  documentDownloadUrl,
  documentFilename,
  documentUrl,
  fileExtension,
  type DeclarationFile,
  type DeclarationFormats,
} from "@/lib/types/event-declaration"
import type { EventPageConfig } from "@/lib/types/event-page-config"

type Declaration = EventPageConfig["declaration"]
type Slot = "original" | number

interface Props {
  tab: "banner" | "formats" | "nepali_formats"
  eventId: string
  declaration: Declaration
  onChange: (patch: Partial<Declaration>) => void
  onUploading: (busy: boolean) => void
  disabled: boolean
}

export function DeclarationDocuments({ tab, eventId, declaration, onChange, onUploading, disabled }: Props) {
  const language = tab === "banner" ? "formats" : tab
  const formats = declaration[language]
  const nepali = language === "nepali_formats"
  const languageLabel = nepali ? "Nepali" : "English"
  const [uploading, setUploading] = useState<Slot | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const selected = useRef<Slot>("original")

  function updateFormats(patch: Partial<DeclarationFormats>) {
    onChange({ [language]: { ...formats, ...patch } })
  }

  function updateFile(slot: Slot, file: DeclarationFile | null) {
    if (slot === "original") {
      onChange({ pdf_url: file?.url ?? "", download_filename: file?.filename ?? "" })
    } else {
      const files = [...formats.files]
      if (file) files[slot] = file
      else files.splice(slot, 1)
      updateFormats({ files })
    }
  }

  async function upload(slot: Slot, file: File) {
    if (slot === "original" && fileExtension(file.name) !== "pdf") {
      notifications.showError({ description: "Choose a PDF for the original declaration." })
      return
    }
    if (!file.size || file.size > DECLARATION_MAX_BYTES) {
      notifications.showError({ description: "Choose a nonempty file up to 4 MB." })
      return
    }
    setUploading(slot)
    onUploading(true)
    try {
      const body = new FormData()
      body.set("file", file)
      body.set("original", String(slot === "original"))
      const response = await fetch(`/api/admin/events/${eventId}/declaration`, { method: "POST", body })
      const result = await response.json()
      if (!response.ok || !result.url) throw new Error(result.error || "Upload failed.")
      updateFile(slot, { url: result.url, filename: documentFilename(file.name) })
      notifications.showSuccess({ description: "Document uploaded. Save changes to publish the link." })
    } catch (error) {
      notifications.showError({ description: error instanceof Error ? error.message : "Upload failed." })
    } finally {
      setUploading(null)
      onUploading(false)
    }
  }

  function fileRow(slot: Slot) {
    const file =
      slot === "original"
        ? { url: declaration.pdf_url, filename: declaration.download_filename }
        : formats.files[slot]
    const label = slot === "original" ? "Original PDF" : `${languageLabel} file ${slot + 1}`
    const id = `declaration-${slot}-name`
    const filename = file?.filename ?? ""
    const suffix = slot === "original" ? ".pdf" : filename.match(/\.[^.]+$/)?.[0] ?? ""
    const basename = suffix && filename.toLowerCase().endsWith(suffix.toLowerCase())
      ? filename.slice(0, -suffix.length)
      : filename
    return (
      <div key={slot} className={file?.url
        ? "flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3"
        : "flex flex-wrap items-center gap-2 rounded-lg border border-dashed bg-muted/30 p-3"}>
        <div className={file?.url ? "min-w-0 flex-[1_1_13rem] space-y-1.5" : "min-w-0 flex-1"}>
          {file?.url ? (
            <Label htmlFor={id}>{slot === "original" ? "Download filename" : (fileExtension(filename).toUpperCase() || "File") + " · Download filename"}</Label>
          ) : (
            <span className="text-sm font-medium">{slot === "original" ? label : "Add a download"}</span>
          )}
          {file?.url && (
            <div className="flex items-center gap-2">
              <Input
                id={id}
                value={basename}
                maxLength={180}
                placeholder="Declaration"
                onChange={(e) => updateFile(slot, { ...file, filename: e.target.value + suffix })}
                onBlur={() => {
                  const name = suffix && basename.toLowerCase().endsWith(suffix.toLowerCase())
                    ? basename.slice(0, -suffix.length)
                    : basename
                  updateFile(slot, { ...file, filename: (name.trim() || "Declaration") + suffix })
                }}
              />
              {suffix && <span className="max-w-1/3 shrink-0 truncate rounded bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">{suffix}</span>}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1 self-end">
          {file?.url && documentUrl(file.url) && (
            <Button type="button" variant="ghost" size="sm" asChild>
              <a
                href={slot === "original" ? file.url : documentDownloadUrl(file.url, file.filename)}
                download={slot === "original" ? undefined : file.filename}
                target={slot === "original" ? "_blank" : undefined}
                rel="noopener noreferrer"
                aria-label={slot === "original" ? "Open original PDF in a new tab" : `Download ${file.filename}`}
              >
                {slot === "original" ? <ExternalLink className="size-4" /> : <Download className="size-4" />}
                {slot === "original" ? "Open" : "Download"}
              </a>
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={`${file?.url ? "Replace" : "Upload"} ${label}`}
            onClick={() => {
              if (!picker.current) return
              selected.current = slot
              picker.current.accept = slot === "original" ? ".pdf" : ""
              picker.current.click()
            }}
          >
            {uploading === slot ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
            {uploading === slot ? "Uploading…" : file?.url ? "Replace" : "Upload"}
          </Button>
          {file?.url && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove ${label}`}
              className="text-muted-foreground hover:text-destructive"
              onClick={() => updateFile(slot, null)}
            >
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>
      </div>
    )
  }

  return (
    <fieldset className="min-w-0 space-y-4" disabled={disabled}>
      <input
        hidden
        ref={picker}
        type="file"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ""
          if (file) void upload(selected.current, file)
        }}
      />
      {tab === "banner" ? (
        <div className="space-y-3 border-t pt-4">
          <div>
            <h4 className="font-semibold">Original PDF</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload a PDF or paste a link. Both buttons on the banner use this document.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="declaration-pdf">PDF URL</Label>
            <Input id="declaration-pdf" value={declaration.pdf_url} placeholder="https://… or /path/to/file.pdf"
              onChange={(e) => onChange({ pdf_url: e.target.value })} />
          </div>
          {fileRow("original")}
        </div>
      ) : (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="declaration-intro">{languageLabel} introduction</Label>
            <Textarea id="declaration-intro" rows={2} lang={nepali ? "ne" : "en"} value={formats.introduction}
              placeholder={nepali ? "पूर्वनिर्धारित परिचय प्रयोग गर्न खाली छोड्नुहोस्।" : "Leave blank to use the default introduction."}
              onChange={(e) => updateFormats({ introduction: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="declaration-online">Reading link (optional)</Label>
            <Input id="declaration-online" value={formats.online_url} placeholder="Google Docs or public webpage URL"
              onChange={(e) => updateFormats({ online_url: e.target.value })} />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Read Online opens this link first. Leave it blank to use the first HTML file or, if none, the first PDF.
            </p>
          </div>
          <div className="space-y-3 border-t pt-4">
            <div>
              <h4 className="font-semibold">{languageLabel} files</h4>
              <p className="mt-1 text-sm text-muted-foreground">
                This language appears when you add a link or file. Upload self-contained HTML, PDF, Word, EPUB or any other format.
              </p>
            </div>
            {formats.files.map((_, index) => fileRow(index))}
            {fileRow(formats.files.length)}
          </div>
        </>
      )}
      <p className="text-xs leading-relaxed text-muted-foreground">
        Max 4 MB per file. Uploads are public immediately. Save changes to update the event page.
        Removing a link leaves the file in storage.
      </p>
    </fieldset>
  )
}
