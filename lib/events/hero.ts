import { z } from "zod"

const imageUrl = z.string().trim().max(2048).refine(
  (value) => /^https?:\/\//.test(value) && (() => { try { return Boolean(new URL(value).hostname) } catch { return false } })(),
  "Choose a valid image URL"
)
const description = z.string().trim().min(1, "Describe the image").max(300)
export const eventsHeroSlotSchema = z.discriminatedUnion("source", [
  z.object({ source: z.literal("upload"), url: imageUrl, alt: description }),
  z.object({ source: z.literal("event-gallery"), url: imageUrl, alt: description, eventId: z.string().uuid() }),
])
export const eventsHeroSchema = z.object({
  collage: z.object({ version: z.literal(1), slots: z.array(eventsHeroSlotSchema.nullable()).length(5) }).optional(),
}).passthrough()
export type EventsHeroSlot = z.infer<typeof eventsHeroSlotSchema>
export type HeroImage = { url: string; alt: string }
export const heroDefaults: HeroImage[] = [
  { url: "/events/hero/connection.webp", alt: "Illustration of a child connecting with an educator" },
  { url: "/events/hero/workshop.webp", alt: "Illustration of wheelchair-inclusive community learning" },
  { url: "/events/hero/conversation.webp", alt: "Illustration of women sharing a conversation" },
  { url: "/events/hero/creative-learning.webp", alt: "Illustration of a child enjoying an art workshop" },
  { url: "/events/hero/communication.webp", alt: "Illustration of hands communicating at a gathering" },
]
export function normalizeHeroSlots(value: unknown): (EventsHeroSlot | null)[] {
  const container = z.object({ collage: z.object({ version: z.literal(1), slots: z.array(z.unknown()).length(5) }) }).safeParse(value)
  if (!container.success) return Array(5).fill(null)
  return container.data.collage.slots.map((slot) => {
    const parsed = eventsHeroSlotSchema.safeParse(slot)
    return parsed.success ? parsed.data : null
  })
}
export function eventsToday() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kathmandu", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date())
  const part = (name: string) => parts.find((p) => p.type === name)?.value
  return `${part("year")}-${part("month")}-${part("day")}`
}
export function gallerySourceAvailable(event: { status: string; event_date: string; event_end_date?: string | null; gallery?: string[] | null } | undefined, url: string) {
  return Boolean(event && event.status === "published" && (event.event_end_date || event.event_date).slice(0, 10) < eventsToday() && event.gallery?.includes(url))
}
