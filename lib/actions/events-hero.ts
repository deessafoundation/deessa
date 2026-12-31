"use server"

import { createClient } from "@/lib/supabase/server"
import { getCurrentAdmin } from "./admin-auth"
import { eventsToday, gallerySourceAvailable, normalizeHeroSlots, heroDefaults, type HeroImage } from "@/lib/events/hero"

export async function getPastEventGalleries(search = "", page = 0) {
  const admin = await getCurrentAdmin()
  if (!admin || !["ADMIN", "SUPER_ADMIN"].includes(admin.role)) throw new Error("Only admins can browse galleries")
  const supabase = await createClient()
  const today = eventsToday()
  const offset = Math.max(0, Math.min(10000, Math.floor(page) || 0)) * 12
  let query = supabase.from("events").select("id,title,event_date,event_end_date,gallery")
    .eq("status", "published")
    .or(`event_end_date.lt.${today},and(event_end_date.is.null,event_date.lt.${today})`)
    .not("gallery", "is", null)
    .order("event_date", { ascending: false }).order("id").range(offset, offset + 12)
  const term = search.trim().slice(0, 100).replace(/[%_\\]/g, "")
  if (term) query = query.ilike("title", `%${term}%`)
  const { data, error } = await query
  if (error) throw new Error("Could not load event galleries")
  return { events: (data || []).slice(0, 12), hasMore: (data || []).length > 12 }
}

export async function resolveEventsHero(value: unknown): Promise<{ images: HeroImage[]; unavailable: number[] }> {
  const slots = normalizeHeroSlots(value)
  const ids = slots.flatMap((slot) => slot?.source === "event-gallery" ? [slot.eventId] : [])
  const supabase = await createClient()
  const { data } = ids.length
    ? await supabase.from("events").select("id,status,event_date,event_end_date,gallery").in("id", ids)
    : { data: [] }
  const unavailable: number[] = []
  const images = slots.map((slot, index) => {
    if (!slot) return heroDefaults[index]
    if (slot.source === "event-gallery" && !gallerySourceAvailable(data?.find((event) => event.id === slot.eventId), slot.url)) {
      unavailable.push(index)
      return heroDefaults[index]
    }
    return { url: slot.url, alt: slot.alt }
  })
  return { images, unavailable }
}
