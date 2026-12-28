import "server-only"
import { cache } from "react"
import { createClient } from "@/lib/supabase/server"
import { SUMMIT_SLUG } from "@/lib/types/event-declaration"
import {
  EVENT_PAGE_CONFIG_KEY_PREFIX,
  mergeEventPageConfig,
  type EventPageConfig,
} from "@/lib/types/event-page-config"

export async function showSummitVideoLink() {
  const supabase = await createClient()
  const { data } = await supabase.from("events").select("id").eq("slug", SUMMIT_SLUG).eq("status", "published").maybeSingle()
  if (!data) return false
  const { declaration } = await getEventPageConfig(data.id, SUMMIT_SLUG)
  return declaration.enabled && Boolean(declaration.title) && declaration.show_sign_language
}

export const getEventPageConfig = cache(async (eventId: string, slug?: string): Promise<EventPageConfig> => {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", `${EVENT_PAGE_CONFIG_KEY_PREFIX}${eventId}`)
      .maybeSingle()

    if (error || !data) {
      return mergeEventPageConfig(null, slug)
    }
    return mergeEventPageConfig(data.value, slug)
  } catch (error) {
    console.error("[getEventPageConfig] Error loading config:", error)
    return mergeEventPageConfig(null, slug)
  }
})
