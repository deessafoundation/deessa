import "server-only"
import { cache } from "react"
import { createClient } from "@/lib/supabase/server"
import {
  EVENT_PAGE_CONFIG_KEY_PREFIX,
  mergeEventPageConfig,
  type EventPageConfig,
} from "@/lib/types/event-page-config"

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
