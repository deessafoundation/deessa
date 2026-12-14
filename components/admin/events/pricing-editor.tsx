"use client"

import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DateTimePicker } from "@/components/ui/date-time-picker"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Plus,
  Trash2,
  Pencil,
  Loader2,
  CreditCard,
  DollarSign,
  AlertCircle,
  Ticket,
} from "lucide-react"
import {
  createTicketType,
  updateTicketType,
  deleteTicketType,
} from "@/lib/actions/events-module/event-pricing"
import { notifications } from "@/lib/notifications"
import type { EventTicketType } from "@/lib/types/events-module"

interface PricingEditorProps {
  eventId: string
  ticketTypes: EventTicketType[]
  isFree: boolean
}

const CURRENCIES = [
  { value: "NPR", label: "NPR" },
  { value: "USD", label: "USD" },
  { value: "EUR", label: "EUR" },
  { value: "GBP", label: "GBP" },
  { value: "INR", label: "INR" },
]

function stringToDate(s: string | null): Date | null {
  if (!s) return null
  return new Date(s)
}

function dateToString(d: Date | null): string | null {
  if (!d) return null
  return d.toISOString()
}

interface TicketFormFieldsProps {
  idPrefix: string
  name: string
  onNameChange: (v: string) => void
  price: string
  onPriceChange: (v: string) => void
  priceTbd: boolean
  onPriceTbdChange: (v: boolean) => void
  currency: string
  onCurrencyChange: (v: string) => void
  capacity: string
  onCapacityChange: (v: string) => void
  capacityHint?: string
  salesStart: Date | null
  onSalesStartChange: (d: Date | null) => void
  salesEnd: Date | null
  onSalesEndChange: (d: Date | null) => void
  onCancel: () => void
  onSubmit: () => void
  submitLabel: string
  isSubmitting: boolean
}

function TicketFormFields({
  idPrefix,
  name,
  onNameChange,
  price,
  onPriceChange,
  priceTbd,
  onPriceTbdChange,
  currency,
  onCurrencyChange,
  capacity,
  onCapacityChange,
  capacityHint,
  salesStart,
  onSalesStartChange,
  salesEnd,
  onSalesEndChange,
  onCancel,
  onSubmit,
  submitLabel,
  isSubmitting,
}: TicketFormFieldsProps) {
  const hasInvalidSalesWindow = Boolean(salesStart && salesEnd && salesEnd < salesStart)

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-name`} className="text-xs font-semibold text-muted-foreground">
            Name *
          </Label>
          <Input
            id={`${idPrefix}-name`}
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="e.g. Early Bird, General, VIP"
            className="h-9 rounded-lg text-sm"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-price`} className="text-xs font-semibold text-muted-foreground">
            Price
          </Label>
          <div className="flex items-center">
            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value)}
              className="h-9 w-20 shrink-0 rounded-l-lg border border-r-0 border-border bg-muted px-2 text-xs font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              {CURRENCIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
            <Input
              id={`${idPrefix}-price`}
              type="number"
              min="0"
              step="1"
              value={price}
              onChange={(e) => onPriceChange(e.target.value)}
              placeholder="0"
              disabled={priceTbd}
              className="h-9 rounded-lg rounded-l-none text-sm font-mono tabular-nums disabled:opacity-50"
            />
          </div>
          <div className="pt-1 flex items-center gap-2">
            <Switch
              id={`${idPrefix}-tbd`}
              checked={priceTbd}
              onCheckedChange={onPriceTbdChange}
            />
            <Label htmlFor={`${idPrefix}-tbd`} className="text-xs text-muted-foreground font-normal cursor-pointer">
              Price not finalized yet (show &quot;TBD&quot;)
            </Label>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-capacity`} className="text-xs font-semibold text-muted-foreground">
            Capacity
          </Label>
          <Input
            id={`${idPrefix}-capacity`}
            type="number"
            min="0"
            value={capacity}
            onChange={(e) => onCapacityChange(e.target.value)}
            placeholder="Unlimited"
            className="h-9 rounded-lg text-sm tabular-nums"
          />
          {capacityHint && (
            <p className="text-[11px] text-muted-foreground tabular-nums">{capacityHint}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-muted-foreground">Sales Start</Label>
          <DateTimePicker
            value={salesStart}
            onChange={onSalesStartChange}
            placeholder="When sales open"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-muted-foreground">Sales End</Label>
          <DateTimePicker
            value={salesEnd}
            onChange={onSalesEndChange}
            placeholder="When sales close"
          />
        </div>
      </div>

      {hasInvalidSalesWindow && (
        <p className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
          <AlertCircle className="size-3.5 shrink-0" />
          Sales end date is earlier than the sales start date.
        </p>
      )}

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onCancel}
          className="h-8 w-full sm:w-auto transition-all duration-150 active:scale-[0.97]"
        >
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={onSubmit}
          disabled={isSubmitting || !name.trim()}
          className="h-8 gap-1.5 w-full sm:w-auto transition-all duration-150 active:scale-[0.97]"
        >
          {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
          {submitLabel}
        </Button>
      </div>
    </div>
  )
}

export function PricingEditor({ eventId, ticketTypes: initial, isFree }: PricingEditorProps) {
  const [localItems, setLocalItems] = useState<EventTicketType[]>(initial)
  const [isLoading, setIsLoading] = useState<string | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState<string | null>(null)

  // Add form state
  const [addName, setAddName] = useState("")
  const [addPrice, setAddPrice] = useState("")
  const [addPriceTbd, setAddPriceTbd] = useState(false)
  const [addCurrency, setAddCurrency] = useState("NPR")
  const [addCapacity, setAddCapacity] = useState("")
  const [addSalesStart, setAddSalesStart] = useState<Date | null>(null)
  const [addSalesEnd, setAddSalesEnd] = useState<Date | null>(null)

  // Edit form state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState("")
  const [editPrice, setEditPrice] = useState("")
  const [editPriceTbd, setEditPriceTbd] = useState(false)
  const [editCurrency, setEditCurrency] = useState("NPR")
  const [editCapacity, setEditCapacity] = useState("")
  const [editSalesStart, setEditSalesStart] = useState<Date | null>(null)
  const [editSalesEnd, setEditSalesEnd] = useState<Date | null>(null)

  function resetAddForm() {
    setAddName("")
    setAddPrice("")
    setAddPriceTbd(false)
    setAddCurrency("NPR")
    setAddCapacity("")
    setAddSalesStart(null)
    setAddSalesEnd(null)
    setShowAddForm(false)
  }

  function startEdit(ticket: EventTicketType) {
    setEditingId(ticket.id)
    setEditName(ticket.name)
    setEditPrice(String(ticket.price))
    setEditPriceTbd(ticket.price_tbd)
    setEditCurrency(ticket.currency)
    setEditCapacity(ticket.capacity ? String(ticket.capacity) : "")
    setEditSalesStart(stringToDate(ticket.sales_start))
    setEditSalesEnd(stringToDate(ticket.sales_end))
  }

  async function handleAdd() {
    if (!addName.trim()) {
      notifications.showError({ description: "Ticket name is required" })
      return
    }
    setIsLoading("add")
    const result = await createTicketType({
      event_id: eventId,
      name: addName.trim(),
      price: Number(addPrice) || 0,
      price_tbd: addPriceTbd,
      currency: addCurrency,
      capacity: addCapacity ? Number(addCapacity) : undefined,
      sales_start: dateToString(addSalesStart) || undefined,
      sales_end: dateToString(addSalesEnd) || undefined,
    })
    if (result.error) {
      notifications.showError({ description: result.error })
    } else if (result.data) {
      notifications.showSuccess({ description: "Ticket type added." })
      setLocalItems((prev) => [...prev, result.data!])
      resetAddForm()
    }
    setIsLoading(null)
  }

  async function handleUpdate(id: string) {
    if (!editName.trim()) {
      notifications.showError({ description: "Ticket name is required" })
      return
    }
    setIsLoading(id)
    const result = await updateTicketType(id, {
      event_id: eventId,
      name: editName.trim(),
      price: Number(editPrice) || 0,
      price_tbd: editPriceTbd,
      currency: editCurrency,
      capacity: editCapacity ? Number(editCapacity) : undefined,
      sales_start: dateToString(editSalesStart) || undefined,
      sales_end: dateToString(editSalesEnd) || undefined,
    })
    if (result.error) {
      notifications.showError({ description: result.error })
    } else if (result.data) {
      notifications.showSuccess({ description: "Ticket type updated." })
      setLocalItems((prev) => prev.map((t) => (t.id === id ? result.data! : t)))
      setEditingId(null)
    }
    setIsLoading(null)
  }

  async function handleDelete(id: string) {
    const removed = localItems.find((t) => t.id === id)
    setLocalItems((prev) => prev.filter((t) => t.id !== id))
    setDeleteDialogOpen(null)
    setIsLoading(id)
    const result = await deleteTicketType(id, eventId)
    if (result.error) {
      notifications.showError({ description: result.error })
      if (removed) setLocalItems((prev) => [...prev, removed])
    } else {
      notifications.showSuccess({ description: "Ticket type deleted." })
    }
    setIsLoading(null)
  }

  const handleToggleActive = useCallback(async (id: string, isActive: boolean) => {
    setLocalItems((prev) => prev.map((t) => (t.id === id ? { ...t, is_active: isActive } : t)))
    setIsLoading(id)
    const result = await updateTicketType(id, { event_id: eventId, is_active: isActive })
    if (result.error) {
      notifications.showError({ description: result.error })
      setLocalItems((prev) => prev.map((t) => (t.id === id ? { ...t, is_active: !isActive } : t)))
    }
    setIsLoading(null)
  }, [eventId])

  if (isFree) {
    return (
      <Card>
        <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5 sm:py-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Ticket className="size-4 text-primary" />
            Ticket Types
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 sm:p-10">
          <div className="flex flex-col items-center rounded-xl border border-dashed border-border py-12 px-4 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <DollarSign className="size-6" />
            </div>
            <p className="text-base font-semibold text-foreground">Free Event</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              This event is marked as free, so no ticket types or payment tiers are required.
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              To configure paid tickets, disable <span className="font-medium text-foreground">Free Event</span> in the Details tab.
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5 sm:py-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Ticket className="size-4 text-primary" />
              Ticket Types
              <Badge variant="secondary" className="text-xs font-semibold tabular-nums">
                {localItems.length}
              </Badge>
            </CardTitle>
            <CardDescription className="mt-0.5">
              Create ticket tiers, set capacities, and schedule sales windows.
            </CardDescription>
          </div>
          {!showAddForm && (
            <Button
              size="sm"
              onClick={() => setShowAddForm(true)}
              className="group h-8 gap-1.5 w-full sm:w-auto transition-all duration-150 active:scale-[0.97]"
            >
              <Plus className="size-3.5 transition-transform duration-150 group-hover:rotate-90" />
              Add Ticket Type
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-6 space-y-4">
        {/* Add Form */}
        {showAddForm && (
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 sm:p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Plus className="size-3.5" />
              </div>
              <span className="text-sm font-semibold text-foreground">New Ticket Type</span>
            </div>

            <TicketFormFields
              idPrefix="add-ticket"
              name={addName}
              onNameChange={setAddName}
              price={addPrice}
              onPriceChange={setAddPrice}
              priceTbd={addPriceTbd}
              onPriceTbdChange={setAddPriceTbd}
              currency={addCurrency}
              onCurrencyChange={setAddCurrency}
              capacity={addCapacity}
              onCapacityChange={setAddCapacity}
              capacityHint={`Total sold across tiers: ${localItems.reduce((sum, t) => sum + (t.sold_count || 0), 0)}`}
              salesStart={addSalesStart}
              onSalesStartChange={setAddSalesStart}
              salesEnd={addSalesEnd}
              onSalesEndChange={setAddSalesEnd}
              onCancel={resetAddForm}
              onSubmit={handleAdd}
              submitLabel="Add Ticket"
              isSubmitting={isLoading === "add"}
            />
          </div>
        )}

        {/* Ticket List */}
        {localItems.length === 0 && !showAddForm ? (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-border py-14 px-4 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted/60">
              <CreditCard className="size-6 text-muted-foreground" />
            </div>
            <p className="text-base font-semibold text-foreground">No ticket types yet</p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              Add at least one ticket tier so attendees can register for this paid event.
            </p>
            <Button
              size="sm"
              onClick={() => setShowAddForm(true)}
              className="mt-4 h-8 gap-1.5 transition-all duration-150 active:scale-[0.97]"
            >
              <Plus className="size-3.5" />
              Add First Ticket Type
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {localItems.map((ticket) => {
              const sold = ticket.sold_count || 0
              const hasCapacity = Boolean(ticket.capacity && ticket.capacity > 0)
              const capacityPct = hasCapacity ? Math.min(100, Math.round((sold / ticket.capacity!) * 100)) : 0
              const isSoldOut = hasCapacity && sold >= ticket.capacity!

              return (
                <div
                  key={ticket.id}
                  className={`rounded-xl border p-4 transition-colors ${
                    editingId === ticket.id
                      ? "border-primary/30 bg-primary/5"
                      : ticket.is_active
                        ? "border-border bg-card hover:bg-muted/25"
                        : "border-border bg-muted/15 opacity-65"
                  }`}
                >
                  {editingId === ticket.id ? (
                    <TicketFormFields
                      idPrefix={`edit-ticket-${ticket.id}`}
                      name={editName}
                      onNameChange={setEditName}
                      price={editPrice}
                      onPriceChange={setEditPrice}
                      priceTbd={editPriceTbd}
                      onPriceTbdChange={setEditPriceTbd}
                      currency={editCurrency}
                      onCurrencyChange={setEditCurrency}
                      capacity={editCapacity}
                      onCapacityChange={setEditCapacity}
                      capacityHint={
                        ticket.capacity
                          ? `${Math.max(0, ticket.capacity - sold)} of ${ticket.capacity} remaining`
                          : undefined
                      }
                      salesStart={editSalesStart}
                      onSalesStartChange={setEditSalesStart}
                      salesEnd={editSalesEnd}
                      onSalesEndChange={setEditSalesEnd}
                      onCancel={() => setEditingId(null)}
                      onSubmit={() => handleUpdate(ticket.id)}
                      submitLabel="Save"
                      isSubmitting={isLoading === ticket.id}
                    />
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                      {/* Price badge + info */}
                      <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                        <div
                          className={`flex size-11 sm:size-12 shrink-0 items-center justify-center rounded-xl ${
                            ticket.price_tbd
                              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                              : ticket.price > 0
                                ? "bg-primary/10 text-primary"
                                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          <span className="text-xs font-black tracking-tight">
                            {ticket.price_tbd ? "TBD" : ticket.price > 0 ? ticket.currency : "FREE"}
                          </span>
                        </div>

                        {/* Info */}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-foreground truncate">{ticket.name}</p>
                            {!ticket.is_active && (
                              <Badge variant="secondary" className="text-[10px] shrink-0">
                                Inactive
                              </Badge>
                            )}
                            {isSoldOut && (
                              <Badge variant="destructive" className="text-[10px] shrink-0">
                                Sold out
                              </Badge>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
                            <span className="font-semibold text-foreground">
                              {ticket.price_tbd
                                ? "Pricing TBD"
                                : ticket.price === 0
                                  ? "Free"
                                  : `${ticket.currency} ${ticket.price.toLocaleString()}`}
                            </span>
                            {hasCapacity ? (
                              <span className={isSoldOut ? "text-rose-600 dark:text-rose-400 font-semibold" : ""}>
                                {sold}/{ticket.capacity} sold ({capacityPct}%)
                              </span>
                            ) : (
                              <span>{sold} registered</span>
                            )}
                            {ticket.sales_start && (
                              <span>From {new Date(ticket.sales_start).toLocaleDateString()}</span>
                            )}
                            {ticket.sales_end && (
                              <span>Until {new Date(ticket.sales_end).toLocaleDateString()}</span>
                            )}
                          </div>
                          {hasCapacity && (
                            <div className="h-1.5 w-full max-w-48 overflow-hidden rounded-full bg-muted">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  isSoldOut ? "bg-rose-500" : "bg-primary"
                                }`}
                                style={{ width: `${capacityPct}%` }}
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center justify-between sm:justify-end gap-2 pt-2.5 sm:pt-0 border-t sm:border-0 border-border/60">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground sm:hidden">
                          <span>Status:</span>
                          <span className={ticket.is_active ? "text-foreground font-medium" : ""}>
                            {ticket.is_active ? "Active" : "Inactive"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 ml-auto sm:ml-0">
                          <Switch
                            checked={ticket.is_active}
                            onCheckedChange={(checked) => handleToggleActive(ticket.id, checked)}
                            disabled={isLoading === ticket.id}
                            aria-label={`Toggle ${ticket.name} active status`}
                          />
                          <button
                            type="button"
                            onClick={() => startEdit(ticket)}
                            aria-label={`Edit ${ticket.name}`}
                            title="Edit ticket"
                            className="flex size-9 sm:size-8 items-center justify-center rounded-lg text-muted-foreground transition-all duration-150 hover:bg-muted hover:text-foreground active:scale-95"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <Dialog
                            open={deleteDialogOpen === ticket.id}
                            onOpenChange={(open) => setDeleteDialogOpen(open ? ticket.id : null)}
                          >
                            <DialogTrigger asChild>
                              <button
                                type="button"
                                aria-label={`Delete ${ticket.name}`}
                                title="Delete ticket"
                                className="flex size-9 sm:size-8 items-center justify-center rounded-lg text-muted-foreground transition-all duration-150 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 active:scale-95"
                              >
                                <Trash2 className="size-4" />
                              </button>
                            </DialogTrigger>
                            <DialogContent className="w-[calc(100%-2rem)] max-w-md mx-auto">
                              <DialogHeader>
                                <DialogTitle>Delete Ticket Type</DialogTitle>
                                <DialogDescription>
                                  Are you sure you want to delete &quot;{ticket.name}&quot;?
                                </DialogDescription>
                              </DialogHeader>
                              <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
                                <Button
                                  variant="outline"
                                  className="w-full sm:w-auto"
                                  onClick={() => setDeleteDialogOpen(null)}
                                >
                                  Cancel
                                </Button>
                                <Button
                                  variant="destructive"
                                  className="w-full sm:w-auto"
                                  onClick={() => handleDelete(ticket.id)}
                                >
                                  Delete
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
