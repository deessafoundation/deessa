import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { verifyAdminApiRequest } from "@/lib/supabase/admin-auth-guard"
import {
  EVENT_PAGE_CONFIG_KEY_PREFIX,
  mergeEventPageConfig,
} from "@/lib/types/event-page-config"
import { logAdminActivity } from "@/lib/audit/audit-logger"
import { DECLARATION_BUCKET, DECLARATION_LANGUAGES, documentFilename, documentUrl } from "@/lib/types/event-declaration"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdminApiRequest(["SUPER_ADMIN", "ADMIN", "EDITOR"])
  if (!auth.success) return auth.response

  try {
    const { id } = await params
    const key = `${EVENT_PAGE_CONFIG_KEY_PREFIX}${id}`
    const [{ data, error }, { data: eventRow }] = await Promise.all([
      auth.supabase
        .from("site_settings")
        .select("value")
        .eq("key", key)
        .maybeSingle(),
      auth.supabase
        .from("events")
        .select("slug")
        .eq("id", id)
        .maybeSingle(),
    ])

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      config: mergeEventPageConfig(data?.value, eventRow?.slug),
    })
  } catch (error) {
    console.error("Error fetching event page config:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdminApiRequest(["SUPER_ADMIN", "ADMIN", "EDITOR"])
  if (!auth.success) return auth.response

  try {
    const { id } = await params
    const body = await request.json()
    const input = body?.config ?? body

    // Look up event slug first so slug-specific defaults (e.g. Summit 2026) merge consistently
    const { data: eventRow } = await auth.supabase
      .from("events")
      .select("slug")
      .eq("id", id)
      .maybeSingle()

    const config = mergeEventPageConfig(input, eventRow?.slug)
    const { declaration } = config
    if (input?.declaration?.background_url && !declaration.background_url) {
      return NextResponse.json({ error: "Upload the declaration background to Event Images." }, { status: 400 })
    }
    if (input?.declaration?.pdf_url && !declaration.pdf_url) {
      return NextResponse.json({ error: "Use a valid web URL or site path for each declaration link." }, { status: 400 })
    }
    const rawSignVideo = input?.declaration?.sign_language_video
    if (rawSignVideo && typeof rawSignVideo === "object") {
      const signUrlChecks: Array<[unknown, string]> = [
        [rawSignVideo.stream_url, "video stream URL"],
        [rawSignVideo.poster_url, "video poster URL"],
        [rawSignVideo.captions_url, "captions/transcript URL"],
        [rawSignVideo.fallback_url, "fallback video URL"],
      ]
      for (const [value, label] of signUrlChecks) {
        if (typeof value === "string" && value.trim() && !documentUrl(value)) {
          return NextResponse.json(
            { error: `Enter a valid web URL or site path for the sign language ${label}.` },
            { status: 400 }
          )
        }
      }
      if (Array.isArray(rawSignVideo.chapters) && rawSignVideo.chapters.length > 100) {
        return NextResponse.json(
          { error: "Sign language video supports up to 100 chapters." },
          { status: 400 }
        )
      }
    }
    const folder = auth.supabase.storage.from(DECLARATION_BUCKET).getPublicUrl(id + "/").data.publicUrl
    for (const { key, label } of DECLARATION_LANGUAGES) {
      const raw = input?.declaration?.[key]
      const formats = declaration[key]
      if (raw?.online_url && !formats.online_url) {
        return NextResponse.json({ error: `Enter a valid reading link for ${label}.` }, { status: 400 })
      }
      if (
        (raw?.files != null && (!Array.isArray(raw.files) || raw.files.length !== formats.files.length)) ||
        formats.files.some((file) => !file.url.startsWith(folder))
      ) {
        return NextResponse.json({ error: `Each ${label} download needs an event file and a filename.` }, { status: 400 })
      }
    }
    declaration.download_filename = documentFilename(
      typeof declaration.download_filename === "string" ? declaration.download_filename : "",
      true
    )
    const key = `${EVENT_PAGE_CONFIG_KEY_PREFIX}${id}`

    const { data: existing } = await auth.supabase
      .from("site_settings")
      .select("id")
      .eq("key", key)
      .maybeSingle()

    const payload = {
      value: config as unknown as Record<string, unknown>,
      updated_by: auth.user.id,
      updated_at: new Date().toISOString(),
    }

    const { error } = existing
      ? await auth.supabase.from("site_settings").update(payload).eq("key", key)
      : await auth.supabase.from("site_settings").insert({ key, ...payload })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    revalidatePath("/events")
    revalidatePath("/")
    if (eventRow?.slug) {
      revalidatePath(`/events/${eventRow.slug}`)
    }

    void logAdminActivity({
      action: "EVENT_PAGE_CONFIG_UPDATED",
      domain: "EVENTS",
      entityType: "site_settings",
      entityId: key,
      summary: `Admin updated page & highlights config for event ${id}`,
      newData: { key, config },
    })

    return NextResponse.json({ success: true, config })
  } catch (error) {
    console.error("Error saving event page config:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
