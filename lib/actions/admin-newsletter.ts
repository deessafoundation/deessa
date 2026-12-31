"use server"

import { revalidatePath } from "next/cache"
import { createServiceRoleClient } from "@/lib/supabase/service"
import { getCurrentAdmin } from "./admin-auth"
import { hasPermission } from "@/lib/types/admin"
import {
  type SubscriberStatus,
  normalizeSubscriber,
} from "@/lib/data/newsletter"
import { sendWelcomeNewsletterEmail } from "@/lib/email/newsletter-mailer"
import { logAdminActivity } from "@/lib/audit/audit-logger"

async function getAuthorizedAdmin() {
  const admin = await getCurrentAdmin()
  if (!admin) {
    throw new Error("Unauthorized: Administrator session required")
  }
  if (!hasPermission(admin.role, "newsletters")) {
    throw new Error("Forbidden: Insufficient permissions for Newsletter management")
  }
  return admin
}

export interface AddSubscriberInput {
  email: string
  name?: string
  source?: string
  sendWelcome?: boolean
}

/**
 * Add a new subscriber manually from the admin portal
 */
export async function addNewsletterSubscriber(_input: AddSubscriberInput) {
  try {
    await getAuthorizedAdmin()
    return { success: false, error: "Manual subscription is disabled. Ask the person to use the public signup form and confirm their email." }

  } catch (err) {
    console.error("[addNewsletterSubscriber Error]:", err)
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to add subscriber",
    }
  }
}

/**
 * Toggle subscriber active/unsubscribed status
 */
export async function toggleSubscriberStatus(id: string, currentStatus: SubscriberStatus) {
  try {
    await getAuthorizedAdmin()
    const serviceSupabase = createServiceRoleClient()

    const newStatus: SubscriberStatus = currentStatus === "active" ? "unsubscribed" : "active"
    const isActive = newStatus === "active"
    if (!["active", "unsubscribed", "bounced"].includes(newStatus)) return { success: false, error: "Invalid subscription status." }
    if (isActive) return { success: false, error: "Reactivation requires the subscriber to sign up and confirm their email again." }

    const { data: updated, error } = await serviceSupabase
      .from("newsletter_subscriptions")
      .update({
        status: newStatus,
        is_active: isActive,
        unsubscribed_at: isActive ? null : new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("*")
      .single()

    if (error) {
      return { success: false, error: error.message }
    }

    void logAdminActivity({
      action: isActive ? "NEWSLETTER_SUBSCRIBER_ACTIVATED" : "NEWSLETTER_SUBSCRIBER_UNSUBSCRIBED",
      domain: "COMMUNICATIONS",
      entityType: "newsletter_subscriptions",
      entityId: id,
      description: `${isActive ? "Activated" : "Unsubscribed"} newsletter subscriber ${id}`,
      newData: { status: newStatus, is_active: isActive },
    })

    revalidatePath("/admin/newsletter")
    return { success: true, subscriber: normalizeSubscriber(updated) }
  } catch (err) {
    console.error("[toggleSubscriberStatus Error]:", err)
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update subscriber status",
    }
  }
}

export interface UpdateSubscriberInput {
  id: string
  name?: string | null
  status: SubscriberStatus
  source?: string
}

/**
 * Update subscriber details from the administrative dossier
 */
export async function updateSubscriberDetails(input: UpdateSubscriberInput) {
  try {
    await getAuthorizedAdmin()
    const serviceSupabase = createServiceRoleClient()

    if (!["active", "unsubscribed", "bounced"].includes(input.status)) return { success: false, error: "Invalid subscription status." }
    const isActive = input.status === "active"
    const { data: current, error: currentError } = await serviceSupabase.from("newsletter_subscriptions")
      .select("status, is_active, confirmed_at").eq("id", input.id).single()
    if (currentError || !current) return { success: false, error: "Subscriber not found." }
    if (isActive && (current.status !== "active" || !current.is_active || !current.confirmed_at)) {
      return { success: false, error: "Activation requires the subscriber to sign up and confirm their email." }
    }

    const { data: updated, error } = await serviceSupabase
      .from("newsletter_subscriptions")
      .update({
        name: input.name ? input.name.trim() : null,
        status: input.status,
        is_active: isActive,
        source: input.source || "manual_admin",
        unsubscribed_at: isActive ? null : new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.id)
      .eq("status", current.status)
      .eq("is_active", current.is_active)
      .select("*")
      .single()

    if (error) {
      return { success: false, error: error.message }
    }

    void logAdminActivity({
      action: "NEWSLETTER_SUBSCRIBER_UPDATED",
      domain: "COMMUNICATIONS",
      entityType: "newsletter_subscriptions",
      entityId: input.id,
      description: `Updated subscriber details for ${input.id}`,
      newData: { name: input.name, status: input.status, source: input.source },
    })

    revalidatePath("/admin/newsletter")
    return { success: true, subscriber: normalizeSubscriber(updated) }
  } catch (err) {
    console.error("[updateSubscriberDetails Error]:", err)
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update subscriber details",
    }
  }
}

/**
 * Send an on-demand welcome / introduction email to an existing subscriber
 */
export async function sendManualWelcomeEmail(subscriberId: string) {
  try {
    await getAuthorizedAdmin()
    const serviceSupabase = createServiceRoleClient()

    const { data: sub, error } = await serviceSupabase
      .from("newsletter_subscriptions")
      .select("email, name, unsubscribe_token")
      .eq("id", subscriberId)
      .single()

    if (error || !sub) {
      return { success: false, error: "Subscriber not found" }
    }

    const token = sub.unsubscribe_token
    if (!token) return { success: false, error: "Subscriber has no unsubscribe link." }
    const result = await sendWelcomeNewsletterEmail({
      email: sub.email,
      name: sub.name,
      unsubscribeToken: token,
    })

    return result
  } catch (err) {
    console.error("[sendManualWelcomeEmail Error]:", err)
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to dispatch welcome email",
    }
  }
}

/**
 * Delete a subscriber permanently
 */
export async function deleteNewsletterSubscriber(id: string) {
  try {
    await getAuthorizedAdmin()
    const serviceSupabase = createServiceRoleClient()

    const { error } = await serviceSupabase
      .from("newsletter_subscriptions")
      .delete()
      .eq("id", id)

    if (error) {
      return { success: false, error: error.message }
    }

    void logAdminActivity({
      action: "NEWSLETTER_SUBSCRIBER_DELETED",
      domain: "COMMUNICATIONS",
      entityType: "newsletter_subscriptions",
      entityId: id,
      description: `Deleted newsletter subscriber ${id}`,
    })

    revalidatePath("/admin/newsletter")
    return { success: true }
  } catch (err) {
    console.error("[deleteNewsletterSubscriber Error]:", err)
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete subscriber",
    }
  }
}

/**
 * Bulk update subscriber status
 */
export async function bulkUpdateSubscriberStatus(ids: string[], newStatus: SubscriberStatus) {
  try {
    await getAuthorizedAdmin()
    const serviceSupabase = createServiceRoleClient()

    const isActive = newStatus === "active"
    if (!["active", "unsubscribed", "bounced"].includes(newStatus)) return { success: false, error: "Invalid subscription status." }
    if (isActive) return { success: false, error: "Reactivation requires the subscriber to sign up and confirm their email again." }

    const { error } = await serviceSupabase
      .from("newsletter_subscriptions")
      .update({
        status: newStatus,
        is_active: isActive,
        unsubscribed_at: isActive ? null : new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .in("id", ids)

    if (error) {
      return { success: false, error: error.message }
    }

    void logAdminActivity({
      action: "NEWSLETTER_SUBSCRIBERS_BULK_UPDATED",
      domain: "COMMUNICATIONS",
      entityType: "newsletter_subscriptions",
      entityId: "bulk",
      description: `Bulk updated ${ids.length} newsletter subscriber(s) to ${newStatus}`,
      newData: { count: ids.length, status: newStatus, ids },
    })

    revalidatePath("/admin/newsletter")
    return { success: true, count: ids.length }
  } catch (err) {
    console.error("[bulkUpdateSubscriberStatus Error]:", err)
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to bulk update subscribers",
    }
  }
}

/**
 * Bulk delete subscribers
 */
export async function bulkDeleteSubscribers(ids: string[]) {
  try {
    await getAuthorizedAdmin()
    const serviceSupabase = createServiceRoleClient()

    const { error } = await serviceSupabase
      .from("newsletter_subscriptions")
      .delete()
      .in("id", ids)

    if (error) {
      return { success: false, error: error.message }
    }

    void logAdminActivity({
      action: "NEWSLETTER_SUBSCRIBERS_BULK_DELETED",
      domain: "COMMUNICATIONS",
      entityType: "newsletter_subscriptions",
      entityId: "bulk",
      description: `Bulk deleted ${ids.length} newsletter subscriber(s)`,
      newData: { count: ids.length, ids },
    })

    revalidatePath("/admin/newsletter")
    return { success: true, count: ids.length }
  } catch (err) {
    console.error("[bulkDeleteSubscribers Error]:", err)
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to bulk delete subscribers",
    }
  }
}
