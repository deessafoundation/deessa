"use client"

import { useEffect, useState } from "react"
import { getPastEventGalleries } from "@/lib/actions/events-hero"
import type { EventsHeroSlot } from "@/lib/events/hero"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

type GalleryEvent = Awaited<ReturnType<typeof getPastEventGalleries>>["events"][number]

export function EventGalleryPicker({ onSelect, disabled }: { onSelect: (slot: EventsHeroSlot) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(0)
  const [events, setEvents] = useState<GalleryEvent[]>([])
  const [selected, setSelected] = useState<GalleryEvent | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [hasMore, setHasMore] = useState(false)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (!open) return
    let active = true
    setLoading(true)
    setError("")
    const timer = setTimeout(() => {
      getPastEventGalleries(search, page).then((result) => {
        if (!active) return
        setEvents(result.events)
        setHasMore(result.hasMore)
      }).catch(() => { if (active) setError("Could not load galleries. Please try again.") })
        .finally(() => { if (active) setLoading(false) })
    }, 250)
    return () => { active = false; clearTimeout(timer) }
  }, [open, search, page, retry])

  return (
    <Dialog open={open} onOpenChange={(value) => { setOpen(value); setSelected(null) }}>
      <DialogTrigger asChild><Button type="button" variant="outline" disabled={disabled}>Choose from past events</Button></DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{selected ? selected.title : "Choose an event photo"}</DialogTitle>
          <DialogDescription>Choose a photo from a published past event. Removing its source later restores the default hero image.</DialogDescription>
        </DialogHeader>
        {selected ? (
          <div className="space-y-4">
            <Button type="button" variant="outline" onClick={() => setSelected(null)}>Back to events</Button>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {(selected.gallery || []).map((url: string, index: number) => (
                <button type="button" key={url + index} className="overflow-hidden rounded-lg border focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  aria-label={`Use photo ${index + 1} from ${selected.title}`}
                  onClick={() => { onSelect({ source: "event-gallery", eventId: selected.id, url, alt: "" }); setOpen(false); setSelected(null) }}>
                  <img src={url} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
                  <span className="block p-2 text-sm">Use photo {index + 1}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <label className="block space-y-2"><span className="text-sm font-medium">Search past events</span>
              <Input value={search} onChange={(event) => { setSearch(event.target.value); setPage(0) }} placeholder="Search by event name" />
            </label>
            {loading ? <p role="status">Loading galleries…</p> : error ? <div role="alert"><p>{error}</p><Button type="button" variant="outline" onClick={() => setRetry((value) => value + 1)}>Retry</Button></div> : (
              <div className="space-y-2">
                {!events.length && <p className="py-6 text-muted-foreground">No past events found. Try another search.</p>}
                {events.map((event) => <Button key={event.id} type="button" variant="outline" disabled={!event.gallery?.length}
                  className="h-auto w-full justify-between gap-3 whitespace-normal px-4 py-3 text-left" onClick={() => setSelected(event)}>
                  <span><span className="block font-semibold">{event.title}</span><span className="text-xs text-muted-foreground">{event.event_date.slice(0, 10)}</span></span>
                  <span className="shrink-0 text-xs">{event.gallery?.length || 0} photos</span>
                </Button>)}
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <Button type="button" variant="outline" disabled={loading || page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
              <span className="text-sm">Page {page + 1}</span>
              <Button type="button" variant="outline" disabled={loading || !hasMore} onClick={() => setPage(page + 1)}>Next</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
