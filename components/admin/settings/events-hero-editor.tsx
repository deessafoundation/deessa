"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FileUpload } from "@/components/admin/media/file-upload"
import { EventsHeroCollage } from "@/components/events/events-hero-collage"
import { EventGalleryPicker } from "./event-gallery-picker"
import { heroDefaults, normalizeHeroSlots, type EventsHeroSlot } from "@/lib/events/hero"
import { resolveEventsHero } from "@/lib/actions/events-hero"
import { updateSiteSetting } from "@/lib/actions/admin-settings"
import styles from "@/components/events/events-landing.module.css"

export function EventsHeroEditor({ initialValue }: { initialValue: Record<string, unknown> }) {
  const [initialSlots] = useState(() => normalizeHeroSlots(initialValue))
  const [saved, setSaved] = useState(initialSlots)
  const [slots, setSlots] = useState(saved)
  const [saving, setSaving] = useState(false)
  const [busySlots, setBusySlots] = useState<boolean[]>(Array(5).fill(false))
  const [unavailable, setUnavailable] = useState<number[]>([])
  const [broken, setBroken] = useState<Record<number, string>>({})
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")
  const busy = saving || busySlots.some(Boolean)
  const dirty = JSON.stringify(slots) !== JSON.stringify(saved)

  useEffect(() => {
    if (saved !== initialSlots || !initialSlots.some((slot) => slot?.source === "event-gallery")) return
    let active = true
    resolveEventsHero({ collage: { version: 1, slots: initialSlots } }).then((result) => {
      if (active) setUnavailable(result.unavailable)
    }).catch(() => { if (active) setError("Could not check source photos. Saving will check them again.") })
    return () => { active = false }
  }, [initialSlots, saved])

  function isUnavailable(index: number) {
    const slot = slots[index]
    const original = initialSlots[index]
    return slot?.source === "event-gallery" && original?.source === "event-gallery" &&
      slot.eventId === original.eventId && slot.url === original.url && unavailable.includes(index)
  }

  function change(index: number, slot: EventsHeroSlot | null) {
    setSlots((current) => current.map((item, position) => position === index ? slot : item))
    setMessage("")
    setError("")
  }

  async function save() {
    setSaving(true)
    setError("")
    setMessage("")
    try {
      const result = await updateSiteSetting("events_hero", { ...initialValue, collage: { version: 1, slots } })
      if (result.error) { setError(result.error); return }
      setSaved(slots)
      setUnavailable([])
      setMessage("Events hero saved.")
    } catch { setError("Could not save the hero. Your changes are still here. Please retry.") }
    finally { setSaving(false) }
  }

  return (
    <section aria-labelledby="events-hero-editor-title" className="space-y-6 rounded-xl border bg-card p-4 sm:p-6">
      <div><h3 id="events-hero-editor-title" className="text-lg font-semibold">Events page collage</h3>
        <p className="mt-1 text-sm text-muted-foreground">Choose five images for the existing hero layout. Upload a photo or reuse one from a past event gallery.</p></div>
      <div className={`${styles.page} rounded-lg border p-4`}>
        <p className="mb-3 text-sm font-semibold">Collage preview</p>
        <div className="mx-auto max-w-3xl"><EventsHeroCollage images={slots.map((slot, index) => isUnavailable(index) ? heroDefaults[index] : slot || heroDefaults[index])} /></div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {slots.map((slot, index) => (
          <fieldset disabled={saving} key={index} className="min-w-0 space-y-3 rounded-lg border p-4">
            <legend className="px-1 text-sm font-semibold">Image {index + 1}</legend>
            <img key={slot?.url || "default"} src={slot?.url || heroDefaults[index].url} alt={slot?.alt || heroDefaults[index].alt}
              className="aspect-video w-full rounded-md bg-muted object-cover" onError={() => setBroken((current) => ({ ...current, [index]: slot?.url || "" }))} />
            <p className="text-xs text-muted-foreground">{slot?.source === "event-gallery" ? "Past event gallery" : slot ? "Uploaded image" : "Default illustration"}</p>
            {(isUnavailable(index) || (slot && broken[index] === slot.url)) && <p role="status" className="text-sm text-destructive">This photo is unavailable. Replace it or restore the default.</p>}
            <FileUpload key={slot?.url || "default"} bucket="hero-images" label="Upload a replacement" maxSizeMB={10} allowUrl={false}
              disabled={busy} onBusyChange={(value) => setBusySlots((current) => current.map((item, position) => position === index ? value : item))}
              onUpload={(url) => { if (url) change(index, { source: "upload", url, alt: "" }) }}
            />
            <EventGalleryPicker disabled={busy} onSelect={(photo) => change(index, photo)} />
            {slot && <label className="block space-y-2"><span className="text-sm font-medium">Image description</span>
              <Input value={slot.alt} maxLength={300} required aria-required="true" disabled={busy} placeholder="Describe what is shown" onChange={(event) => change(index, { ...slot, alt: event.target.value })} />
              <span className="block text-xs text-muted-foreground">Required for people using screen readers.</span>
            </label>}
            <Button type="button" variant="ghost" disabled={busy || !slot} onClick={() => change(index, null)}>Restore default</Button>
          </fieldset>
        ))}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {message && <p role="status" className="text-sm">{message}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" disabled={busy || !dirty || slots.some((slot) => slot && !slot.alt.trim())} onClick={save}>{saving ? "Saving…" : "Save events hero"}</Button>
        <Button type="button" variant="outline" disabled={busy || !dirty} onClick={() => { setSlots(saved); setError(""); setMessage("") }}>Cancel changes</Button>
        {dirty && <span className="text-sm text-muted-foreground">Unsaved changes</span>}
      </div>
    </section>
  )
}
