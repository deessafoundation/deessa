import type { Metadata } from "next"
import { createClient } from "@/lib/supabase/server"
import { getEventsHeroSettings } from "@/lib/data/site-settings"
import { getPageMetadata } from "@/lib/seo/page-metadata"
import { EventsLanding, type ListingEvent } from "@/components/events/events-landing"
export const revalidate = 300

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata("/events")
}

async function getPublishedEvents(): Promise<ListingEvent[] | null> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from("events")
      .select("id,title,slug,short_description,event_date,event_end_date,event_time,location,venue_name,image,banner_url,category,is_free")
      .eq("status", "published")
      .order("event_date", { ascending: true })

    if (error) {
      console.error("[events] Supabase query error:", error.message, error.code)
      return null
    }
    return (data || []) as ListingEvent[]
  } catch (error) {
    console.error("[events] Unexpected error:", error)
    return null
  }
}

export default async function EventsPage() {
  const [events, heroImages] = await Promise.all([getPublishedEvents(), getEventsHeroSettings()])
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kathmandu", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date())
  const part = (type: string) => parts.find((value) => value.type === type)?.value
  const today = `${part("year")}-${part("month")}-${part("day")}`

  const listings: ListingEvent[] = [...(events ?? [])]
    .sort((a, b) => a.event_date.localeCompare(b.event_date))
  return <EventsLanding events={listings} unavailable={events === null} today={today} heroImages={heroImages} />
}
