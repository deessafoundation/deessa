"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FancySelect } from "@/components/ui/fancy-select"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { DateTimePicker } from "@/components/ui/date-time-picker"
import {
  Loader2,
  Upload,
  X,
  QrCode,
  Link2,
  Check,
  AlertCircle,
  Save,
  LayoutTemplate,
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { updateEvent } from "@/lib/actions/events-module/event-crud"
import { notifications } from "@/lib/notifications"
import type { EventModuleEvent, EventCategory } from "@/lib/types/events-module"
import type { EventPageConfig, HeroLayoutMode } from "@/lib/types/event-page-config"
import { useOptionalEventPageConfig } from "./event-page-config-context"

interface EventDetailsFormProps {
  event: EventModuleEvent
  onSave?: (updates: Partial<EventModuleEvent>) => void
}

const QR_BUCKET = "event-images"
const QR_MAX_SIZE_MB = 5
const QR_MAX_SIZE_BYTES = QR_MAX_SIZE_MB * 1024 * 1024
const QR_ACCEPTED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"]

export function EventDetailsForm({ event, onSave }: EventDetailsFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  // Core text & metadata state (controlled for live previews, counters & dirty tracking)
  const [title, setTitle] = useState(event.title)
  const [slug, setSlug] = useState(event.slug)
  const [shortDescription, setShortDescription] = useState(event.short_description || "")
  const [description, setDescription] = useState(event.description)
  const [category, setCategory] = useState<string>(event.category)
  const [contactEmail, setContactEmail] = useState(event.contact_email || "")
  const [isFree, setIsFree] = useState(event.is_free)

  // QR Payment state
  const [qrImageUrl, setQrImageUrl] = useState(event.payment_qr_image_url || "")
  const [paymentInstructions, setPaymentInstructions] = useState(event.payment_instructions || "")
  const [uploadingQr, setUploadingQr] = useState(false)
  const [showQrUrl, setShowQrUrl] = useState(false)
  const qrInputRef = useRef<HTMLInputElement>(null)

  // Bank transfer state
  const [bankName, setBankName] = useState(event.payment_bank_name || "")
  const [accountName, setAccountName] = useState(event.payment_account_name || "")
  const [accountNumber, setAccountNumber] = useState(event.payment_account_number || "")

  // Payment method toggles
  const [allowOnlinePayment, setAllowOnlinePayment] = useState(event.allow_online_payment ?? true)
  const [allowQrPayment, setAllowQrPayment] = useState(event.allow_qr_payment ?? false)
  const [allowPayAtVenue, setAllowPayAtVenue] = useState(event.allow_pay_at_venue ?? false)

  // Date states
  const [startDate, setStartDate] = useState<Date | null>(
    event.event_date ? new Date(event.event_date + "T00:00:00") : null
  )
  const [endDate, setEndDate] = useState<Date | null>(
    event.event_end_date ? new Date(event.event_end_date + "T00:00:00") : null
  )
  const [registrationCloseAt, setRegistrationCloseAt] = useState<Date | null>(
    event.registration_close_at ? new Date(event.registration_close_at) : null
  )

  const [savedSnapshot, setSavedSnapshot] = useState(() => ({
    title: event.title,
    slug: event.slug,
    shortDescription: event.short_description || "",
    description: event.description,
    category: event.category as string,
    contactEmail: event.contact_email || "",
    isFree: event.is_free,
    qrImageUrl: event.payment_qr_image_url || "",
    paymentInstructions: event.payment_instructions || "",
    bankName: event.payment_bank_name || "",
    accountName: event.payment_account_name || "",
    accountNumber: event.payment_account_number || "",
    allowOnlinePayment: event.allow_online_payment ?? true,
    allowQrPayment: event.allow_qr_payment ?? false,
    allowPayAtVenue: event.allow_pay_at_venue ?? false,
    startDate: event.event_date ? new Date(event.event_date + "T00:00:00").toISOString() : null,
    endDate: event.event_end_date ? new Date(event.event_end_date + "T00:00:00").toISOString() : null,
    registrationCloseAt: event.registration_close_at ? new Date(event.registration_close_at).toISOString() : null,
  }))

  // Hero & Page Layout config (unified into Details tab single save; reuses shared context when available)
  const sharedPageConfig = useOptionalEventPageConfig()
  const [pageConfig, setPageConfig] = useState<EventPageConfig | null>(
    sharedPageConfig?.config ?? null
  )
  const [savedPageConfig, setSavedPageConfig] = useState<EventPageConfig | null>(
    sharedPageConfig?.config ?? null
  )

  useEffect(() => {
    if (sharedPageConfig) {
      if (sharedPageConfig.config) {
        setSavedPageConfig(sharedPageConfig.config)
        setPageConfig((prev) => prev ?? sharedPageConfig.config)
      }
      return
    }
    let active = true
    fetch(`/api/admin/events/${event.id}/page-config`)
      .then((r) => r.json())
      .then((res) => {
        if (active && res?.config) {
          setPageConfig(res.config)
          setSavedPageConfig(res.config)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [event.id, sharedPageConfig])

  const isHeroDirty = Boolean(
    pageConfig &&
      savedPageConfig &&
      (pageConfig.hero_layout !== savedPageConfig.hero_layout ||
        pageConfig.eyebrow !== savedPageConfig.eyebrow ||
        pageConfig.show_hero_overlay_text !== savedPageConfig.show_hero_overlay_text ||
        pageConfig.show_quick_nav !== savedPageConfig.show_quick_nav ||
        pageConfig.external_link.enabled !== savedPageConfig.external_link.enabled ||
        pageConfig.external_link.label !== savedPageConfig.external_link.label ||
        pageConfig.external_link.url !== savedPageConfig.external_link.url)
  )

  const isDetailsDirty =
    title !== savedSnapshot.title ||
    slug !== savedSnapshot.slug ||
    shortDescription !== savedSnapshot.shortDescription ||
    description !== savedSnapshot.description ||
    category !== savedSnapshot.category ||
    contactEmail !== savedSnapshot.contactEmail ||
    isFree !== savedSnapshot.isFree ||
    qrImageUrl !== savedSnapshot.qrImageUrl ||
    paymentInstructions !== savedSnapshot.paymentInstructions ||
    bankName !== savedSnapshot.bankName ||
    accountName !== savedSnapshot.accountName ||
    accountNumber !== savedSnapshot.accountNumber ||
    allowOnlinePayment !== savedSnapshot.allowOnlinePayment ||
    allowQrPayment !== savedSnapshot.allowQrPayment ||
    allowPayAtVenue !== savedSnapshot.allowPayAtVenue ||
    (startDate?.toISOString() ?? null) !== savedSnapshot.startDate ||
    (endDate?.toISOString() ?? null) !== savedSnapshot.endDate ||
    (registrationCloseAt?.toISOString() ?? null) !== savedSnapshot.registrationCloseAt

  const isDirty = isDetailsDirty || isHeroDirty

  const hasInvalidDateRange = Boolean(startDate && endDate && endDate < startDate)
  const hasLateDeadline = Boolean(startDate && registrationCloseAt && registrationCloseAt > startDate)
  const hasNoPaymentMethod = !isFree && !allowOnlinePayment && !allowQrPayment && !allowPayAtVenue

  // QR code upload handlers
  const validateQrFile = (file: File): string | null => {
    if (!QR_ACCEPTED_TYPES.includes(file.type)) {
      return "Invalid file type. Accepted: PNG, JPG, WEBP, GIF"
    }
    if (file.size > QR_MAX_SIZE_BYTES) {
      return `File too large. Maximum size is ${QR_MAX_SIZE_MB}MB`
    }
    return null
  }

  const uploadQrFile = async (file: File): Promise<string | null> => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      notifications.showError({ description: "You must be logged in to upload files" })
      return null
    }

    const fileExt = file.name.split(".").pop()?.toLowerCase()
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
    const filePath = `${user.id}/${fileName}`

    const { data, error } = await supabase.storage
      .from(QR_BUCKET)
      .upload(filePath, file, { cacheControl: "3600", upsert: false })

    if (error) {
      notifications.showError({ description: error.message || "Upload failed" })
      return null
    }

    const { data: urlData } = supabase.storage.from(QR_BUCKET).getPublicUrl(data.path)
    return urlData.publicUrl
  }

  const handleQrFileUpload = useCallback(async (file: File) => {
    const validationError = validateQrFile(file)
    if (validationError) {
      notifications.showError({ description: validationError })
      return
    }

    setUploadingQr(true)
    const url = await uploadQrFile(file)
    setUploadingQr(false)

    if (url) {
      setQrImageUrl(url)
      notifications.showSuccess({ description: "QR code uploaded successfully" })
    }
  }, [])

  const handleQrFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleQrFileUpload(file)
    if (e.target) e.target.value = ""
  }

  const handleQrDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const file = e.dataTransfer.files?.[0]
    if (file) handleQrFileUpload(file)
  }

  const handleQrUrlSubmit = (url: string) => {
    if (!url.trim()) return
    try {
      new URL(url)
      setQrImageUrl(url)
    } catch {
      notifications.showError({ description: "Invalid URL format" })
    }
  }

  const handleRemoveQr = () => {
    setQrImageUrl("")
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsLoading(true)

    // Validate at least 1 payment method is enabled for paid events
    if (hasNoPaymentMethod) {
      notifications.showError({ description: "At least one payment method must be enabled for paid events." })
      setIsLoading(false)
      return
    }

    // Clear QR data when QR is disabled
    const effectiveQrUrl = allowQrPayment ? qrImageUrl : ""
    const effectiveInstructions = allowQrPayment ? paymentInstructions : ""
    const effectiveBankName = allowQrPayment ? bankName : ""
    const effectiveAccountName = allowQrPayment ? accountName : ""
    const effectiveAccountNumber = allowQrPayment ? accountNumber : ""

    const result = await updateEvent(event.id, {
      title,
      slug,
      description,
      short_description: shortDescription || undefined,
      event_date: startDate ? startDate.toISOString().split("T")[0] : event.event_date,
      event_time: startDate
        ? startDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
        : event.event_time || undefined,
      event_end_date: endDate ? endDate.toISOString().split("T")[0] : undefined,
      location: event.location,
      category: (category || event.category) as EventCategory,
      is_free: isFree,
      allow_online_payment: allowOnlinePayment,
      allow_qr_payment: allowQrPayment,
      allow_pay_at_venue: allowPayAtVenue,
      contact_email: contactEmail || undefined,
      payment_qr_image_url: effectiveQrUrl || undefined,
      payment_instructions: effectiveInstructions || undefined,
      payment_bank_name: effectiveBankName || undefined,
      payment_account_name: effectiveAccountName || undefined,
      payment_account_number: effectiveAccountNumber || undefined,
      registration_close_at: registrationCloseAt
        ? registrationCloseAt.toISOString()
        : undefined,
    })

    if (result.error) {
      notifications.showError({ description: result.error })
      setIsLoading(false)
      return
    }

    if (pageConfig && isHeroDirty) {
      try {
        const res = await fetch(`/api/admin/events/${event.id}/page-config`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ config: pageConfig }),
        })
        const json = await res.json()
        if (!res.ok) throw new Error(json.error || "Failed to save hero & layout settings")
        setPageConfig(json.config)
        setSavedPageConfig(json.config)
        sharedPageConfig?.setConfigData(json.config)
      } catch (err) {
        notifications.showError({
          description: err instanceof Error ? err.message : "Event details saved, but hero layout failed to save.",
        })
        setIsLoading(false)
        return
      }
    }

    notifications.showSuccess({ description: "Event details saved successfully." })
    setSavedSnapshot({
      title,
      slug,
      shortDescription,
      description,
      category,
      contactEmail,
      isFree,
      qrImageUrl: effectiveQrUrl,
      paymentInstructions: effectiveInstructions,
      bankName: effectiveBankName,
      accountName: effectiveAccountName,
      accountNumber: effectiveAccountNumber,
      allowOnlinePayment,
      allowQrPayment,
      allowPayAtVenue,
      startDate: startDate?.toISOString() ?? null,
      endDate: endDate?.toISOString() ?? null,
      registrationCloseAt: registrationCloseAt?.toISOString() ?? null,
    })
    onSave?.({
      title,
      slug,
      description,
      short_description: shortDescription || undefined,
      event_date: startDate ? startDate.toISOString().split("T")[0] : undefined,
      event_time: startDate ? startDate.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) : undefined,
      event_end_date: endDate ? endDate.toISOString().split("T")[0] : undefined,
      location: event.location,
      category: (category || event.category) as EventCategory,
      is_free: isFree,
      allow_online_payment: allowOnlinePayment,
      allow_qr_payment: allowQrPayment,
      allow_pay_at_venue: allowPayAtVenue,
      contact_email: contactEmail || undefined,
      payment_qr_image_url: effectiveQrUrl || undefined,
      payment_instructions: effectiveInstructions || undefined,
      payment_bank_name: effectiveBankName || undefined,
      payment_account_name: effectiveAccountName || undefined,
      payment_account_number: effectiveAccountNumber || undefined,
      registration_close_at: registrationCloseAt
        ? registrationCloseAt.toISOString()
        : undefined,
    })
    setIsLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5 sm:py-4">
          <CardTitle className="text-base font-semibold">Basic Information</CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="title">Event Title *</Label>
              <Input
                id="title"
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="slug">URL Slug *</Label>
              <Input
                id="slug"
                name="slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="font-mono text-sm"
                required
              />
              <p className="text-xs text-muted-foreground truncate">
                Public URL: <span className="font-mono text-foreground/80">/events/{slug || "..."}</span>
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="short_description">Short Description</Label>
              <span className="text-xs text-muted-foreground tabular-nums">
                {shortDescription.length}/200
              </span>
            </div>
            <Input
              id="short_description"
              name="short_description"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Brief summary for event cards and hero subtitle"
              maxLength={200}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Full Description *</Label>
            <Textarea
              id="description"
              name="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={6}
              required
            />
          </div>
        </CardContent>
      </Card>

      {/* Two Column Layout: Schedule & Settings */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="h-full">
          <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5 sm:py-4">
            <CardTitle className="text-base font-semibold">Schedule &amp; Registration Window</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 space-y-4">
            <div className="space-y-2">
              <Label>Start Date &amp; Time *</Label>
              <DateTimePicker
                value={startDate}
                onChange={setStartDate}
                placeholder="Pick start date & time"
              />
            </div>

            <div className="space-y-2">
              <Label>End Date &amp; Time</Label>
              <DateTimePicker
                value={endDate}
                onChange={setEndDate}
                placeholder="Pick end date & time"
              />
              {hasInvalidDateRange && (
                <p className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
                  <AlertCircle className="size-3.5 shrink-0" />
                  End date &amp; time is earlier than the start date.
                </p>
              )}
            </div>

            <div className="space-y-2 pt-1">
              <Label>Registration Deadline</Label>
              <DateTimePicker
                value={registrationCloseAt}
                onChange={setRegistrationCloseAt}
                placeholder="Optional — when to close registration"
              />
              {hasLateDeadline ? (
                <p className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                  <AlertCircle className="size-3.5 shrink-0" />
                  Registration deadline is after the event start time.
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Leave empty to keep registration open until the event date.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5 sm:py-4">
            <CardTitle className="text-base font-semibold">Category, Contact &amp; Pricing Mode</CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <FancySelect
                  name="category"
                  value={category}
                  onValueChange={setCategory}
                  options={[
                    { value: "conference", label: "Conference" },
                    { value: "workshop", label: "Workshop" },
                    { value: "seminar", label: "Seminar" },
                    { value: "meetup", label: "Meetup" },
                    { value: "general", label: "General" },
                  ]}
                  size="sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact_email">Contact Email</Label>
                <Input
                  id="contact_email"
                  name="contact_email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="events@deessa.org"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3.5">
              <div className="min-w-0">
                <Label htmlFor="is_free">Free Event</Label>
                <p className="text-xs text-muted-foreground">
                  {isFree
                    ? "No payment required for registration"
                    : "Paid event — configure tickets in the Tickets & Pricing tab"}
                </p>
              </div>
              <Switch
                id="is_free"
                checked={isFree}
                onCheckedChange={setIsFree}
                className="shrink-0"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Payment Methods Section — only shown when event is paid */}
      {!isFree && (
        <Card>
          <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5 sm:py-4">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <QrCode className="size-4 text-muted-foreground" />
              Payment Methods
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 space-y-5">
            <p className="text-xs text-muted-foreground">
              Choose which payment methods registrants can use. At least one must be enabled.
            </p>

            {hasNoPaymentMethod && (
              <div className="flex items-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-400">
                <AlertCircle className="size-4 shrink-0" />
                Enable at least one payment method so attendees can complete paid registration.
              </div>
            )}

            {/* 2-Column Layout: 3 Toggles (Left) + QR Image Upload (Right when QR enabled) */}
            <div className={`grid gap-5 ${allowQrPayment ? "lg:grid-cols-2 items-start" : ""}`}>
              <div className="divide-y divide-border rounded-xl border border-border overflow-hidden">
                {/* Online Payment Toggle */}
                <div className="flex items-center justify-between p-3.5 sm:p-4 gap-3 hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
                      <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <Label htmlFor="allow_online_payment" className="font-semibold text-sm cursor-pointer">
                        Online Payment
                      </Label>
                      <p className="text-xs text-muted-foreground truncate">
                        Stripe, Khalti, eSewa — instant verification
                      </p>
                    </div>
                  </div>
                  <Switch
                    id="allow_online_payment"
                    checked={allowOnlinePayment}
                    onCheckedChange={setAllowOnlinePayment}
                    className="shrink-0"
                  />
                </div>

                {/* QR Code Payment Toggle */}
                <div className="flex items-center justify-between p-3.5 sm:p-4 gap-3 hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                      <QrCode className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <Label htmlFor="allow_qr_payment" className="font-semibold text-sm cursor-pointer">
                        QR Code Payment
                      </Label>
                      <p className="text-xs text-muted-foreground truncate">
                        Scan QR, upload screenshot — manual verify
                      </p>
                    </div>
                  </div>
                  <Switch
                    id="allow_qr_payment"
                    checked={allowQrPayment}
                    onCheckedChange={setAllowQrPayment}
                    className="shrink-0"
                  />
                </div>

                {/* Pay at Venue Toggle */}
                <div className="flex items-center justify-between p-3.5 sm:p-4 gap-3 hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <Label htmlFor="allow_pay_at_venue" className="font-semibold text-sm cursor-pointer">
                        Pay at Venue
                      </Label>
                      <p className="text-xs text-muted-foreground truncate">
                        Pay cash/card at the check-in desk
                      </p>
                    </div>
                  </div>
                  <Switch
                    id="allow_pay_at_venue"
                    checked={allowPayAtVenue}
                    onCheckedChange={setAllowPayAtVenue}
                    className="shrink-0"
                  />
                </div>
              </div>

              {/* Right Column: QR Code Image Upload */}
              {allowQrPayment && (
                <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-4">
                  <Label>QR Code Image</Label>
                  {qrImageUrl ? (
                    <div className="space-y-3">
                      <div className="flex justify-center">
                        <div className="relative group inline-block rounded-xl overflow-hidden border border-border bg-white">
                          <img src={qrImageUrl} alt="QR Code" className="h-40 w-40 sm:h-44 sm:w-44 object-contain" />
                          <div className="hidden sm:flex absolute inset-0 bg-black/0 group-hover:bg-black/45 group-focus-within:bg-black/45 transition-colors items-center justify-center gap-2 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">
                            <button
                              type="button"
                              onClick={() => {
                                const input = document.createElement("input")
                                input.type = "file"
                                input.accept = "image/*"
                                input.onchange = (e) => {
                                  const file = (e.target as HTMLInputElement).files?.[0]
                                  if (file) handleQrFileUpload(file)
                                }
                                input.click()
                              }}
                              className="flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-white transition-colors"
                            >
                              <Upload className="size-3" />
                              Replace
                            </button>
                            <button
                              type="button"
                              onClick={handleRemoveQr}
                              className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 transition-colors"
                            >
                              <X className="size-3" />
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Mobile action bar for QR code */}
                      <div className="flex sm:hidden items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const input = document.createElement("input")
                            input.type = "file"
                            input.accept = "image/*"
                            input.onchange = (e) => {
                              const file = (e.target as HTMLInputElement).files?.[0]
                              if (file) handleQrFileUpload(file)
                            }
                            input.click()
                          }}
                          className="h-8 text-xs flex-1"
                        >
                          <Upload className="size-3.5 mr-1.5" />
                          Replace Image
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={handleRemoveQr}
                          className="h-8 text-xs"
                        >
                          <X className="size-3.5 mr-1.5" />
                          Remove
                        </Button>
                      </div>

                      <div className="flex items-center gap-2">
                        <Input
                          value={qrImageUrl}
                          onChange={(e) => setQrImageUrl(e.target.value)}
                          placeholder="Or enter image URL"
                          aria-label="QR code image URL"
                          className="text-xs font-mono"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label="Apply QR image URL"
                          title="Apply QR image URL"
                          onClick={() => handleQrUrlSubmit(qrImageUrl)}
                        >
                          <Link2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div
                        role="button"
                        tabIndex={0}
                        aria-label="Upload QR code image"
                        className="border-2 border-dashed border-border rounded-xl p-5 sm:p-6 text-center hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 transition-colors cursor-pointer"
                        onDrop={handleQrDrop}
                        onDragOver={(e) => { e.preventDefault(); e.stopPropagation() }}
                        onClick={() => qrInputRef.current?.click()}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault()
                            qrInputRef.current?.click()
                          }
                        }}
                      >
                        <input
                          ref={qrInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleQrFileChange}
                          className="hidden"
                        />
                        {uploadingQr ? (
                          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary mb-2" />
                        ) : (
                          <QrCode className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                        )}
                        <p className="text-sm font-medium text-foreground">
                          {uploadingQr ? "Uploading..." : "Click to upload or drag & drop"}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          PNG, JPG, WEBP, GIF up to {QR_MAX_SIZE_MB}MB
                        </p>
                      </div>
                      {!showQrUrl ? (
                        <button
                          type="button"
                          onClick={() => setShowQrUrl(true)}
                          className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors mx-auto"
                        >
                          <Link2 className="size-3" />
                          Or paste an image URL
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Input
                            value={qrImageUrl}
                            onChange={(e) => setQrImageUrl(e.target.value)}
                            placeholder="https://example.com/qr-code.png"
                            aria-label="QR code image URL"
                            className="text-xs font-mono"
                            autoFocus
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label="Apply QR image URL"
                            title="Apply QR image URL"
                            onClick={() => handleQrUrlSubmit(qrImageUrl)}
                          >
                            <Check className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label="Cancel URL input"
                            title="Cancel URL input"
                            onClick={() => setShowQrUrl(false)}
                          >
                            <X className="size-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Instructions & Bank Transfer Details below the 2-column grid */}
            {allowQrPayment && (
              <div className="space-y-4 rounded-xl border border-border bg-muted/20 p-4 sm:p-5">
                {/* Payment Instructions */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="payment_instructions">Payment Instructions</Label>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {paymentInstructions.length}/500
                    </span>
                  </div>
                  <Textarea
                    id="payment_instructions"
                    value={paymentInstructions}
                    onChange={(e) => setPaymentInstructions(e.target.value)}
                    placeholder="e.g., Scan the QR code to pay NPR 500. Use your full name as payment reference. After payment, upload your screenshot during registration."
                    rows={3}
                    maxLength={500}
                  />
                  <p className="text-xs text-muted-foreground">
                    Displayed alongside the QR code on the event page.
                  </p>
                </div>

                {/* Bank Transfer Details */}
                <div className="space-y-3 border-t border-border pt-4">
                  <div>
                    <p className="text-xs font-semibold text-foreground uppercase tracking-wider">
                      Bank Transfer Details (Optional)
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Provide bank account details as an alternative to QR code payment.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="payment_bank_name" className="text-xs">Bank Name</Label>
                      <Input
                        id="payment_bank_name"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="e.g. Nabil Bank"
                        maxLength={100}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="payment_account_name" className="text-xs">Account Name</Label>
                      <Input
                        id="payment_account_name"
                        value={accountName}
                        onChange={(e) => setAccountName(e.target.value)}
                        placeholder="e.g. deessa Foundation"
                        maxLength={100}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="payment_account_number" className="text-xs">Account Number</Label>
                      <Input
                        id="payment_account_number"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        placeholder="e.g. 1234567890"
                        maxLength={50}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Hero & Page Layout (incorporated into Details tab for a single Save action) */}
      {pageConfig && (
        <Card>
          <CardHeader className="border-b border-border bg-muted/30 px-4 sm:px-6 py-3.5 sm:py-4">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <LayoutTemplate className="h-4 w-4 text-primary" />
              Hero &amp; Page Layout
            </CardTitle>
            <CardDescription>
              Choose how the hero renders, toggle hero text or quick-jump pills, and configure an optional hero external link button.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="hero-layout-select">Hero Style</Label>
                <Select
                  value={pageConfig.hero_layout}
                  onValueChange={(val) =>
                    setPageConfig({ ...pageConfig, hero_layout: val as HeroLayoutMode })
                  }
                >
                  <SelectTrigger id="hero-layout-select" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="overlay">Photo Overlay Hero (Standard)</SelectItem>
                    <SelectItem value="editorial_poster">Editorial Full Poster (Uncropped)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="hero-eyebrow-input">Hero Eyebrow Text (Optional)</Label>
                <Input
                  id="hero-eyebrow-input"
                  value={pageConfig.eyebrow}
                  onChange={(e) => setPageConfig({ ...pageConfig, eyebrow: e.target.value })}
                  placeholder="e.g., Post-Summit Highlights & Outcomes"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 hover:bg-muted/30 transition-colors">
                <div className="min-w-0">
                  <Label htmlFor="show-hero-overlay-text" className="text-sm font-medium block cursor-pointer">
                    Hero Overlay Text
                  </Label>
                  <span className="text-xs text-muted-foreground">Hide if banner has text baked in</span>
                </div>
                <Switch
                  id="show-hero-overlay-text"
                  checked={pageConfig.show_hero_overlay_text}
                  onCheckedChange={(checked) =>
                    setPageConfig({ ...pageConfig, show_hero_overlay_text: checked })
                  }
                  className="shrink-0"
                />
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 hover:bg-muted/30 transition-colors">
                <div className="min-w-0">
                  <Label htmlFor="show-quick-nav" className="text-sm font-medium block cursor-pointer">
                    Quick-Jump Navigation Pills
                  </Label>
                  <span className="text-xs text-muted-foreground">Anchor links in hero (Overview, Declaration, Partners...)</span>
                </div>
                <Switch
                  id="show-quick-nav"
                  checked={pageConfig.show_quick_nav}
                  onCheckedChange={(checked) =>
                    setPageConfig({ ...pageConfig, show_quick_nav: checked })
                  }
                  className="shrink-0"
                />
              </div>
            </div>

            <div className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <Label htmlFor="hero-external-link-enabled" className="text-sm font-medium block cursor-pointer">
                    Hero External Link Button
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Shown in Editorial Poster hero (e.g., Explore on Facebook)
                  </p>
                </div>
                <Switch
                  id="hero-external-link-enabled"
                  checked={pageConfig.external_link.enabled}
                  onCheckedChange={(checked) =>
                    setPageConfig({
                      ...pageConfig,
                      external_link: { ...pageConfig.external_link, enabled: checked },
                    })
                  }
                  className="shrink-0"
                />
              </div>
              {pageConfig.external_link.enabled && (
                <div className="grid gap-3 sm:grid-cols-2 pt-1">
                  <div className="space-y-1.5">
                    <Label htmlFor="hero-external-link-label" className="text-xs">Button Label</Label>
                    <Input
                      id="hero-external-link-label"
                      value={pageConfig.external_link.label}
                      onChange={(e) =>
                        setPageConfig({
                          ...pageConfig,
                          external_link: { ...pageConfig.external_link, label: e.target.value },
                        })
                      }
                      placeholder="Button label (e.g., Explore on Facebook)"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="hero-external-link-url" className="text-xs">Destination URL</Label>
                    <Input
                      id="hero-external-link-url"
                      value={pageConfig.external_link.url}
                      onChange={(e) =>
                        setPageConfig({
                          ...pageConfig,
                          external_link: { ...pageConfig.external_link, url: e.target.value },
                        })
                      }
                      placeholder="https://..."
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Floating Save Bar */}
      <div
        className={`sticky bottom-4 z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border px-4 py-3 backdrop-blur-md transition-all duration-200 ${
          isDirty
            ? "border-amber-300/80 bg-card/95 shadow-lg ring-1 ring-amber-500/10 dark:border-amber-700/60"
            : "border-border bg-card/85 shadow-sm"
        }`}
      >
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span
            className={`size-2 rounded-full ${isDirty ? "bg-amber-500 animate-pulse" : "bg-emerald-500"}`}
            aria-hidden="true"
          />
          <span className={isDirty ? "font-medium text-foreground" : ""}>
            {isDirty ? "You have unsaved changes" : "All changes saved"}
          </span>
        </div>
        <Button
          type="submit"
          size="sm"
          disabled={isLoading || !isDirty}
          className="h-9 gap-1.5 px-5 font-semibold transition-all duration-150 active:scale-[0.97] w-full sm:w-auto"
        >
          {isLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          Save Event Details
        </Button>
      </div>
    </form>
  )
}
