"use server"

import { createServiceRoleClient } from "@/lib/supabase/service"
import { isNewsletterToken } from "@/lib/newsletter/consent"

export interface UnsubscribeResult { success: boolean; error?: string; retryable?: boolean }

export async function unsubscribeByToken(token: string): Promise<UnsubscribeResult> {
  if (!isNewsletterToken(token)) return { success: false, error: "Invalid unsubscribe link." }
  try {
    const { data, error } = await createServiceRoleClient().rpc("unsubscribe_newsletter_by_token", { token_input: token })
    if (error) return { success: false, retryable: true, error: "Unable to unsubscribe right now. Please try again." }
    return data?.success ? { success: true } : { success: false, error: "This unsubscribe link is invalid. Please contact us for help." }
  } catch {
    return { success: false, retryable: true, error: "Unable to unsubscribe right now. Please try again." }
  }
}

// Older clients cannot use a historic unsubscribe link to restore consent.
export async function resubscribeByToken(_token: string): Promise<UnsubscribeResult> {
  return { success: false, error: "Please use the newsletter signup form and confirm your email to subscribe again." }
}
