import "server-only"
import type { SupabaseClient } from "@supabase/supabase-js"
import type { EventModuleEvent, EventTicketType } from "@/lib/types/events-module"
import {
  EVENT_PAGE_CONFIG_KEY_PREFIX,
  mergeEventPageConfig,
  type EventPageConfig,
} from "@/lib/types/event-page-config"

export interface EventSettingsPayload {
  event: EventModuleEvent
  stats: {
    total: number
    confirmed: number
    pending: number
    cancelled: number
    revenue: number
    formStatus: string
    formVersion: number
    ticketTypes: number
    isFree: boolean
  }
  ticketTypes: EventTicketType[]
}

export async function loadEventSettingsData(
  supabase: SupabaseClient,
  eventId: string
): Promise<EventSettingsPayload | null> {
  const [
    { data: event },
    { count: totalCount },
    { count: confirmedCount },
    { count: pendingCount },
    { count: cancelledCount },
    { data: paidRows },
    { data: formSchema },
    { data: ticketTypes },
  ] = await Promise.all([
    supabase.from("events").select("*").eq("id", eventId).single(),
    supabase
      .from("event_registrations")
      .select("*", { count: "exact", head: true })
      .eq("event_id", eventId),
    supabase
      .from("event_registrations")
      .select("*", { count: "exact", head: true })
      .eq("event_id", eventId)
      .eq("status", "confirmed"),
    supabase
      .from("event_registrations")
      .select("*", { count: "exact", head: true })
      .eq("event_id", eventId)
      .eq("status", "pending"),
    supabase
      .from("event_registrations")
      .select("*", { count: "exact", head: true })
      .eq("event_id", eventId)
      .eq("status", "cancelled"),
    supabase
      .from("event_registrations")
      .select("payment_amount")
      .eq("event_id", eventId)
      .eq("payment_status", "paid"),
    supabase
      .from("event_form_schemas")
      .select("version, is_active")
      .eq("event_id", eventId)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("event_ticket_types")
      .select("id, is_active")
      .eq("event_id", eventId),
  ])

  if (!event) return null

  const revenue = (paidRows || []).reduce(
    (sum, r) => sum + (Number(r.payment_amount) || 0),
    0
  )

  const activeTickets = (ticketTypes || []).filter((t) => t.is_active)

  let formStatus = "No form"
  let formVersion = 0
  if (formSchema) {
    formVersion = formSchema.version
    formStatus = formSchema.is_active ? "Active" : "Draft"
  }

  return {
    event: event as EventModuleEvent,
    stats: {
      total: totalCount ?? 0,
      confirmed: confirmedCount ?? 0,
      pending: pendingCount ?? 0,
      cancelled: cancelledCount ?? 0,
      revenue,
      formStatus,
      formVersion,
      ticketTypes: activeTickets.length,
      isFree: Boolean(event.is_free),
    },
    ticketTypes: activeTickets as EventTicketType[],
  }
}

export async function loadEventPageConfig(
  supabase: SupabaseClient,
  eventId: string,
  slug?: string
): Promise<EventPageConfig> {
  const { data } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", `${EVENT_PAGE_CONFIG_KEY_PREFIX}${eventId}`)
    .maybeSingle()

  return mergeEventPageConfig(data?.value, slug)
}
