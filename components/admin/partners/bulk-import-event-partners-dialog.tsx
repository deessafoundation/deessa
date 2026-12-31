"use client"

import { useState, useEffect, useCallback } from "react"
import { Download, Loader2, Building2, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  getEventPartnersForImport,
  bulkImportEventPartnersToGlobalAction,
  type EventOption,
  type EventImportPartnerItem,
} from "@/lib/actions/admin-partners"
import type { PartnerCategory } from "@/lib/types/partners"
import { notifications } from "@/lib/notifications"
import { cn } from "@/lib/utils"

interface BulkImportEventPartnersDialogProps {
  isOpen: boolean
  onClose: () => void
  events: EventOption[]
  globalCategories: PartnerCategory[]
  onImported: () => void
}

export function BulkImportEventPartnersDialog({
  isOpen,
  onClose,
  events,
  globalCategories,
  onImported,
}: BulkImportEventPartnersDialogProps) {
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id || "")
  const [partners, setPartners] = useState<EventImportPartnerItem[]>([])
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [isLoadingPreview, setIsLoadingPreview] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const [preserveCategories, setPreserveCategories] = useState(true)
  const [targetCategoryKey, setTargetCategoryKey] = useState<string>(
    globalCategories[0]?.category_key || ""
  )
  const [promoteToGlobal, setPromoteToGlobal] = useState(false)

  const loadEventPartners = useCallback(async (eventId: string) => {
    if (!eventId) {
      setPartners([])
      setSelectedIds([])
      return
    }
    setIsLoadingPreview(true)
    const res = await getEventPartnersForImport(eventId)
    setIsLoadingPreview(false)

    if (res.success) {
      setPartners(res.partners)
      setSelectedIds(res.partners.filter((p) => !p.already_in_global).map((p) => p.partner_id))
    } else {
      setPartners([])
      setSelectedIds([])
      notifications.showError({ description: res.error || "Failed to load event partners." })
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return
    const fallbackEventId = selectedEventId || events[0]?.id || ""
    if (fallbackEventId && fallbackEventId !== selectedEventId) {
      setSelectedEventId(fallbackEventId)
    }
    if (fallbackEventId) {
      void loadEventPartners(fallbackEventId)
    }
    if (!targetCategoryKey && globalCategories[0]?.category_key) {
      setTargetCategoryKey(globalCategories[0].category_key)
    }
  }, [isOpen, selectedEventId, events, globalCategories, targetCategoryKey, loadEventPartners])

  const importable = partners.filter((p) => !p.already_in_global)
  const allSelected = importable.length > 0 && selectedIds.length === importable.length

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds([])
    } else {
      setSelectedIds(importable.map((p) => p.partner_id))
    }
  }

  const handleImport = async () => {
    if (!selectedEventId || selectedIds.length === 0) return
    if (!preserveCategories && !targetCategoryKey) {
      notifications.showError({ description: "Choose a target global category." })
      return
    }

    setIsImporting(true)
    const res = await bulkImportEventPartnersToGlobalAction({
      eventId: selectedEventId,
      partnerIds: selectedIds,
      preserveCategories,
      targetCategoryKey: preserveCategories ? null : targetCategoryKey,
      promoteToGlobal,
    })
    setIsImporting(false)

    if (res.success) {
      const parts = [`Imported ${res.importedCount} partner${res.importedCount === 1 ? "" : "s"}`]
      if (res.skippedCount > 0) parts.push(`${res.skippedCount} skipped`)
      if (res.promotedCount > 0) parts.push(`${res.promotedCount} promoted to global`)
      notifications.showSuccess({ description: `${parts.join(", ")}.` })
      onImported()
      onClose()
    } else {
      notifications.showError({ description: res.error || "Failed to import partners." })
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !isImporting && !open && onClose()}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-2xl mx-auto max-h-[88dvh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <Download className="size-4 text-primary" />
            Bulk Import Partners from Event
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Link all or selected partners from an event into the Global Showcase. Already-linked partners are skipped automatically.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 flex-1 min-h-0 flex flex-col">
          {/* Event selector */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Source Event</Label>
            <Select
              value={selectedEventId}
              onValueChange={(val) => {
                setSelectedEventId(val)
                void loadEventPartners(val)
              }}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Choose an event..." />
              </SelectTrigger>
              <SelectContent>
                {events.map((ev) => (
                  <SelectItem key={ev.id} value={ev.id} className="text-xs">
                    {ev.title} ({ev.partner_count} partners)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Category mapping */}
          <div className="rounded-lg border border-border/70 bg-muted/20 p-3 space-y-2.5">
            <Label className="text-xs font-semibold">Category Mapping</Label>
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => setPreserveCategories(true)}
                className={cn(
                  "flex-1 rounded-lg border px-3 py-2 text-left text-xs transition-all cursor-pointer",
                  preserveCategories
                    ? "border-primary bg-primary/5 font-semibold"
                    : "border-border/70 bg-background text-muted-foreground hover:border-primary/40"
                )}
              >
                Keep event categories
                <span className="block text-[11px] font-normal text-muted-foreground">
                  Auto-creates any missing global category
                </span>
              </button>
              <button
                type="button"
                onClick={() => setPreserveCategories(false)}
                disabled={globalCategories.length === 0}
                className={cn(
                  "flex-1 rounded-lg border px-3 py-2 text-left text-xs transition-all cursor-pointer disabled:opacity-50",
                  !preserveCategories
                    ? "border-primary bg-primary/5 font-semibold"
                    : "border-border/70 bg-background text-muted-foreground hover:border-primary/40"
                )}
              >
                Single global category
                <span className="block text-[11px] font-normal text-muted-foreground">
                  Place all imported partners in one section
                </span>
              </button>
            </div>

            {!preserveCategories && globalCategories.length > 0 && (
              <Select value={targetCategoryKey} onValueChange={setTargetCategoryKey}>
                <SelectTrigger className="h-9 text-xs bg-background">
                  <SelectValue placeholder="Choose target category..." />
                </SelectTrigger>
                <SelectContent>
                  {globalCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.category_key} className="text-xs">
                      {cat.category_label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Partners preview list */}
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              {importable.length} new to import · {partners.length - importable.length} already in Global
            </span>
            {importable.length > 0 && (
              <button
                type="button"
                onClick={toggleAll}
                className="font-semibold text-primary hover:underline cursor-pointer"
              >
                {allSelected ? "Deselect all" : "Select all"}
              </button>
            )}
          </div>

          <div className="flex-1 min-h-[160px] max-h-[260px] overflow-y-auto rounded-lg border border-border/70 divide-y divide-border/50">
            {isLoadingPreview ? (
              <div className="flex items-center justify-center gap-2 p-8 text-xs text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Loading event partners...
              </div>
            ) : partners.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                This event has no linked partners yet.
              </div>
            ) : (
              partners.map((partner) => {
                const disabled = partner.already_in_global
                const checked = !disabled && selectedIds.includes(partner.partner_id)
                return (
                  <label
                    key={partner.partner_id}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 text-xs",
                      disabled ? "opacity-60 bg-muted/20" : "hover:bg-muted/40 cursor-pointer"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disabled}
                      onChange={() =>
                        setSelectedIds((prev) =>
                          checked
                            ? prev.filter((id) => id !== partner.partner_id)
                            : [...prev, partner.partner_id]
                        )
                      }
                      className="h-4 w-4 rounded border-border accent-primary shrink-0"
                    />
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-background overflow-hidden">
                      {partner.partner_logo ? (
                        <img
                          src={partner.partner_logo}
                          alt=""
                          className="h-full w-full object-contain p-0.5"
                        />
                      ) : (
                        <Building2 className="size-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{partner.partner_name}</p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {partner.category_label}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {partner.already_in_global ? (
                        <Badge variant="secondary" className="text-[10px]">
                          Already in Global
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">
                          {partner.is_global_owner ? "Global" : "Event-owned"}
                        </Badge>
                      )}
                    </div>
                  </label>
                )
              })
            )}
          </div>

          {/* Promote ownership checkbox (default: unchecked / link-only) */}
          <label className="flex items-start gap-2.5 rounded-lg border border-border/60 bg-muted/20 p-3 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={promoteToGlobal}
              onChange={(e) => setPromoteToGlobal(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-border accent-primary shrink-0"
            />
            <span>
              <span className="font-semibold text-foreground">
                Also promote imported partners to Global Directory
              </span>
              <span className="block text-[11px] text-muted-foreground mt-0.5">
                Leave unchecked to link only (keeps event ownership). Check to make them reusable across all events. They remain linked to their original event either way.
              </span>
            </span>
          </label>
        </div>

        <DialogFooter className="flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isImporting}
            className="h-9 text-xs"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleImport}
            disabled={isImporting || selectedIds.length === 0 || (!preserveCategories && !targetCategoryKey)}
            className="h-9 gap-1.5 text-xs font-semibold"
          >
            {isImporting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Check className="size-3.5" />
            )}
            <span>
              Import {selectedIds.length > 0 ? `${selectedIds.length} ` : ""}Partner
              {selectedIds.length === 1 ? "" : "s"}
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
