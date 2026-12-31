import { Suspense } from "react"
import { redirect } from "next/navigation"
import { EventSettingsClient } from "@/components/admin/events/event-settings-client"
import { createClient } from "@/lib/supabase/server"
import { getCachedAdminUser } from "@/lib/supabase/get-admin-user"
import {
  loadEventPageConfig,
  loadEventSettingsData,
} from "@/lib/data/admin-event-settings"
import { Loader2 } from "lucide-react"

export default async function EventSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const adminUser = await getCachedAdminUser()
  if (!adminUser || !adminUser.is_active) {
    redirect("/admin/login")
  }

  const { id } = await params
  const supabase = await createClient()
  const initialData = await loadEventSettingsData(supabase, id)
  const initialPageConfig = initialData
    ? await loadEventPageConfig(supabase, id, initialData.event.slug)
    : null

  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[300px] gap-3 text-muted-foreground animate-pulse">
          <Loader2 className="size-6 animate-spin text-primary" />
          <p className="text-sm font-medium">Loading event configuration...</p>
        </div>
      }
    >
      <EventSettingsClient
        eventId={id}
        initialData={initialData ?? undefined}
        initialPageConfig={initialPageConfig ?? undefined}
      />
    </Suspense>
  )
}
