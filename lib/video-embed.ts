/**
 * Turns a CMS-entered video link into something the site can play in a modal.
 * Supported: Google Drive share links, YouTube links, and direct video files.
 * Anything else is returned as `external`, so callers can fall back to a plain link.
 */
export type VideoEmbed =
  | { kind: "iframe"; src: string; source: "drive" | "youtube"; openUrl: string; thumbnailUrl?: string }
  | { kind: "file"; src: string; openUrl: string }
  | { kind: "external"; openUrl: string }

export function getVideoEmbed(rawUrl: string | undefined | null): VideoEmbed | null {
  const value = rawUrl?.trim()
  if (!value) return null

  let url: URL
  try {
    url = new URL(value, "https://placeholder.invalid")
  } catch {
    return null
  }

  const isRelative = url.hostname === "placeholder.invalid"
  if (isRelative && !value.startsWith("/")) return null
  if (!isRelative && url.protocol !== "https:" && url.protocol !== "http:") return null

  const host = url.hostname.replace(/^www\./, "")

  // Google Drive: /file/d/<id>/view, /open?id=<id>, /uc?id=<id>
  if (host === "drive.google.com" || host === "docs.google.com") {
    const id = url.pathname.match(/\/file\/d\/([\w-]+)/)?.[1] ?? url.searchParams.get("id")
    if (id) {
      return {
        kind: "iframe",
        source: "drive",
        src: `https://drive.google.com/file/d/${id}/preview`,
        openUrl: `https://drive.google.com/file/d/${id}/view`,
      }
    }
  }

  // YouTube: watch?v=<id>, youtu.be/<id>, /shorts/<id>, /embed/<id>, /live/<id>
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtu.be" || host === "youtube-nocookie.com") {
    const id =
      host === "youtu.be"
        ? url.pathname.slice(1).split("/")[0]
        : url.searchParams.get("v") ?? url.pathname.match(/\/(?:shorts|embed|live)\/([\w-]+)/)?.[1]
    if (id && /^[\w-]{6,}$/.test(id)) {
      return {
        kind: "iframe",
        source: "youtube",
        src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`,
        openUrl: `https://www.youtube.com/watch?v=${id}`,
        thumbnailUrl: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
      }
    }
  }

  if (/\.(mp4|webm|ogg|mov)$/i.test(url.pathname)) {
    return { kind: "file", src: value, openUrl: value }
  }

  return isRelative ? null : { kind: "external", openUrl: value }
}
