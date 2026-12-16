export const DECLARATION_BUCKET = "event-declarations"
export const DECLARATION_MAX_BYTES = 4 * 1024 * 1024

export const SUMMIT_SLUG = "nepal-accessibility-summit-2026"
export const SUMMIT_DECLARATION_SUMMARY = "A collective commitment towards a more accessible and inclusive Nepal."

export function declarationBackground(slug: string, config?: { background_url: string | null; hide_background: boolean }) {
  if (config?.hide_background) return ""
  return config?.background_url || (slug === SUMMIT_SLUG ? "/events/accessibility-summit/pokhara-lake.png" : "")
}

export function normalizeDeclarationBackground(value: unknown): string | null {
  const url = documentUrl(value)
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "")
  return base && url.startsWith(base + "/storage/v1/object/public/event-images/") ? url : null
}

export const DECLARATION_LANGUAGES = [
  { key: "formats", lang: "en", label: "English" },
  { key: "nepali_formats", lang: "ne", label: "नेपाली" },
] as const

export interface DeclarationFile {
  url: string
  filename: string
}

export interface DeclarationFormats {
  online_url: string
  introduction: string
  files: DeclarationFile[]
}

export function fileExtension(filename: string): string {
  const dot = filename.lastIndexOf(".")
  return dot > 0 ? filename.slice(dot + 1).toLowerCase() : ""
}

export function documentUrl(value: unknown): string {
  if (typeof value !== "string") return ""
  const url = value.trim()
  if (/[\u0000-\u001f\\]/.test(url)) return ""
  if (/^\/(?!\/)/.test(url)) return url
  if (!/^https?:\/\//i.test(url)) return ""
  try {
    const parsed = new URL(url)
    return parsed.username || parsed.password ? "" : parsed.href
  } catch {
    return ""
  }
}

export function documentFilename(value: string, pdf = false): string {
  const name = value.replace(/[<>:"/\\|?*\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, "-").trim() || "Declaration"
  return pdf && !/\.pdf$/i.test(name) ? name + ".pdf" : name
}

// Uploaded HTML uses a dedicated object suffix. PDFs are checked again by the reader.
export function documentReader(file: DeclarationFile) {
  const match = file.url.match(/\/event-declarations\/([\da-f-]{36})\/([\da-f-]{36})(\.html)?\.bin$/i)
  if (!match || (!match[3] && fileExtension(file.filename) !== "pdf")) return null
  return {
    href: "/api/events/declaration/" + match[1] + "/" + match[2],
    html: Boolean(match[3]),
  }
}

// Cross-origin storage responses need Content-Disposition in addition to the download attribute.
export function documentDownloadUrl(url: string, filename: string): string {
  if (!/^https?:\/\//i.test(url)) return url
  const parsed = new URL(url)
  if (!parsed.pathname.startsWith("/storage/v1/object/public/")) return url
  parsed.searchParams.set("download", filename)
  return parsed.href
}

export function normalizeDeclarationFormats(raw?: Partial<DeclarationFormats>): DeclarationFormats {
  const files = Array.isArray(raw?.files) ? raw.files : []
  return {
    online_url: documentUrl(raw?.online_url),
    introduction: typeof raw?.introduction === "string" ? raw.introduction.trim() : "",
    files: files.flatMap((file) => {
      const url = documentUrl(file?.url)
      if (!url || typeof file?.filename !== "string" || !file.filename.trim()) return []
      return [{ url, filename: documentFilename(file.filename) }]
    }),
  }
}
