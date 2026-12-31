"use server"

import { createServiceRoleClient } from "@/lib/supabase/service"
import { checkRateLimit } from "@/lib/rate-limit"
import { sendNewsletterConfirmationEmail } from "@/lib/email/newsletter-mailer"
import { getNewsletterConfig } from "@/lib/newsletter/config"
import { NEWSLETTER_CONSENT_TEXT, NEWSLETTER_CONSENT_VERSION, isNewsletterToken } from "@/lib/newsletter/consent"

export type ActionResult = { success: boolean; message: string; error?: string }
export interface SubscribeNewsletterOptions {
  name?: string | null
  source?: string
  consent?: boolean
  honeypot?: string
}

export async function subscribeToNewsletter(email: string, options: SubscribeNewsletterOptions = {}): Promise<ActionResult> {
  const generic = { success: true, message: "Check your inbox to confirm any new signup." }
  if (!options || options.consent !== true) return { success: false, message: "Please agree to receive newsletter emails." }
  if (options.honeypot) return generic
  if (typeof email !== "string" || email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email.trim())) {
    return { success: false, message: "Please provide a valid email address." }
  }
  if (options.name != null && (typeof options.name !== "string" || options.name.length > 100)) {
    return { success: false, message: "Please use a name of 100 characters or fewer." }
  }
  try {
    getNewsletterConfig()
  } catch {
    return { success: false, message: "Signups are paused." }
  }
  try {
    const cleanEmail = email.trim().toLowerCase()
    const limits = await Promise.all([
      checkRateLimit({ identifier: `newsletter:${cleanEmail}`, maxAttempts: 5, windowMinutes: 30 }),
      checkRateLimit({ identifier: "newsletter:global", maxAttempts: 100, windowMinutes: 60 }),
    ])
    // The shared limiter fails open; newsletter email must fail closed instead.
    if (limits.some((limit) => !limit.allowed || !limit.resetAt)) {
      return { success: false, message: "Please try again later." }
    }
    const db = createServiceRoleClient()
    const { data: token, error } = await db.rpc("request_newsletter_confirmation", {
      p_email: cleanEmail,
      p_name: options.name?.trim() || null,
      p_consent_text: NEWSLETTER_CONSENT_TEXT,
      p_consent_version: NEWSLETTER_CONSENT_VERSION,
    })
    if (error) throw error
    if (!token) return generic
    const sent = await sendNewsletterConfirmationEmail({ email: cleanEmail, token })
    if (!sent.success) {
      await db.from("newsletter_subscription_requests").delete().eq("confirmation_token", token)
      return { success: false, message: "Email confirmation failed. Please retry." }
    }
    return generic
  } catch {
    return { success: false, message: "Please try again later." }
  }
}

export async function confirmNewsletterSubscription(token: string): Promise<ActionResult> {
  if (!isNewsletterToken(token)) return { success: false, message: "This confirmation link is invalid or expired. Please sign up again." }
  try {
    const { data, error } = await createServiceRoleClient().rpc("confirm_newsletter_subscription", { p_token: token })
    if (error) throw error
    return data
      ? { success: true, message: "Your newsletter subscription is confirmed. You can unsubscribe using the link in any newsletter." }
      : { success: false, message: "This confirmation link is invalid, expired, or already used. Please sign up again if needed." }
  } catch {
    return { success: false, message: "We could not confirm your subscription. Please try again later." }
  }
}
