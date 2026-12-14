import "server-only"
import { cache } from "react"
import { createClient } from "@/lib/supabase/server"
import {
  DEFAULT_EVENT_PAGE_CONFIG,
  EVENT_PAGE_CONFIG_KEY_PREFIX,
  mergeEventPageConfig,
  type EventPageConfig,
} from "@/lib/types/event-page-config"

export const getEventPageConfig = cache(async (eventId: string): Promise<EventPageConfig> => {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", `${EVENT_PAGE_CONFIG_KEY_PREFIX}${eventId}`)
      .maybeSingle()

    if (error || !data) {
      return structuredClone(DEFAULT_EVENT_PAGE_CONFIG)
    }
    return mergeEventPageConfig(data.value)
  } catch (error) {
    console.error("[getEventPageConfig] Error loading config:", error)
    return structuredClone(DEFAULT_EVENT_PAGE_CONFIG)
  }
})
