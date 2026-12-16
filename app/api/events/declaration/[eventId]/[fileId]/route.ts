import { createClient } from "@/lib/supabase/static"
import { getEventPageConfig } from "@/lib/data/event-page-config"
import { DECLARATION_BUCKET, DECLARATION_LANGUAGES, documentReader } from "@/lib/types/event-declaration"

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ eventId: string; fileId: string }> }
) {
  const { eventId, fileId } = await params
  if (!uuid.test(eventId) || !uuid.test(fileId)) return new Response(null, { status: 404 })

  const { declaration } = await getEventPageConfig(eventId)
  const reader = `/api/events/declaration/${eventId}/${fileId}`
  const match = DECLARATION_LANGUAGES.flatMap(({ key, lang }) =>
    declaration[key].files.map((file) => ({ lang, reader: documentReader(file) }))
  ).find(({ reader: candidate }) => candidate?.href === reader)
  if (!declaration.enabled || !match?.reader) return new Response(null, { status: 404 })

  // Resolve only this event's published files, never a URL supplied by the caller.
  const documents = createClient().storage.from(DECLARATION_BUCKET)
  const suffix = match.reader.html ? "html.bin" : "bin"
  const url = documents.getPublicUrl(`${eventId}/${fileId}.${suffix}`).data.publicUrl
  const response = await fetch(url, { redirect: "error" })
  if (!response.ok) return new Response("Document unavailable.", { status: 404 })

  if (!match.reader.html) {
    const pdf = await response.blob()
    if (await pdf.slice(0, 5).text() !== "%PDF-") return new Response("Invalid PDF.", { status: 415 })
    return new Response(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "inline",
        "Content-Security-Policy": "script-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        "Content-Language": match.lang,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    })
  }

  // An opaque origin keeps the uploaded page isolated from the site's cookies and DOM.
  return new Response(response.body, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Language": match.lang,
      "Content-Security-Policy": [
        "sandbox",
        "default-src 'none'",
        "style-src 'unsafe-inline'",
        "img-src data:",
        "font-src data:",
        "base-uri 'none'",
        "form-action 'none'",
        "frame-ancestors 'none'",
      ].join("; "),
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "no-store",
    },
  })
}
