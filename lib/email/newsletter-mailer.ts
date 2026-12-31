import "server-only"

import nodemailer from "nodemailer"
import { createServiceRoleClient } from "@/lib/supabase/service"
import { getNewsletterConfig } from "@/lib/newsletter/config"
import { escapeHtml } from "@/lib/utils/html"
import { buildNewsletterEmailHtml, buildWelcomeEmailHtml } from "./templates/newsletter"

function createTransporter() {
  getNewsletterConfig()
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.GOOGLE_EMAIL, pass: process.env.GOOGLE_APP_PASSWORD },
    connectionTimeout: 10000,
    socketTimeout: 20000,
  })
}

export interface RecipientInfo { email: string; name?: string | null; unsubscribe_token: string }
export interface DispatchCampaignParams {
  campaignId: string; subject: string; previewText?: string | null; contentHtml: string; recipients: RecipientInfo[]
}
export interface DispatchCampaignResult { total: number; sent: number; failed: number; errors: string[]; successfulEmails: string[]; recordingFailures: number }

function interpolate(content: string, recipient: RecipientInfo, unsubscribeUrl: string) {
  return content.replace(/\{\{\s*name\s*\}\}/gi, () => escapeHtml(recipient.name?.trim() || "Friend"))
    .replace(/\{\{\s*unsubscribe_url\s*\}\}/gi, () => escapeHtml(unsubscribeUrl))
    .replace(/\{\{\s*current_year\s*\}\}/gi, String(new Date().getFullYear()))
}

function unsubscribeHeaders(siteUrl: string, token: string) {
  return {
    "List-Unsubscribe": `<${siteUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    "List-ID": `deessa Foundation newsletter <newsletter.${new URL(siteUrl).hostname}>`,
  }
}

export async function sendNewsletterConfirmationEmail({ email, token }: { email: string; token: string }) {
  try {
    const { siteUrl, postalAddress } = getNewsletterConfig()
    const url = `${siteUrl}/newsletter-confirm?token=${encodeURIComponent(token)}`
    await createTransporter().sendMail({
      from: `"deessa Foundation" <${process.env.GOOGLE_EMAIL}>`, to: email,
      subject: "Confirm your deessa Foundation newsletter request",
      text: `Someone requested newsletter emails for this address. Confirm only if you requested them: ${url}\nThis link expires in 24 hours. If you did not request this, ignore this email; you will not be subscribed.\ndeessa Foundation\n${postalAddress}`,
      html: `<p>Someone requested newsletter emails for this address.</p><p><a href="${escapeHtml(url)}">Review and confirm your subscription</a></p><p>This link expires in 24 hours. If you did not request this, ignore this email; you will not be subscribed.</p><p>deessa Foundation<br>${escapeHtml(postalAddress)}</p>`,
    })
    return { success: true }
  } catch { return { success: false, error: "Unable to send confirmation email." } }
}

export async function sendTestNewsletterEmail({ toEmail, subject, previewText, contentHtml }: {
  toEmail: string; subject: string; previewText?: string | null; contentHtml: string
}) {
  try {
    const { siteUrl, postalAddress } = getNewsletterConfig()
    const unsubscribeUrl = `${siteUrl}/unsubscribe?token=test-preview-only`
    await createTransporter().sendMail({
      from: `"deessa Foundation" <${process.env.GOOGLE_EMAIL}>`, to: toEmail, subject: `[TEST] ${subject}`,
      html: buildNewsletterEmailHtml({ subject: `[TEST] ${subject}`, previewText,
        contentHtml: interpolate(contentHtml, { email: toEmail, name: "Admin Reviewer", unsubscribe_token: "" }, unsubscribeUrl),
        unsubscribeUrl, postalAddress, isTest: true }),
    })
    return { success: true }
  } catch { return { success: false, error: "Unable to send test email. Check newsletter configuration." } }
}

export async function sendWelcomeNewsletterEmail({ email, name, unsubscribeToken }: {
  email: string; name?: string | null; unsubscribeToken: string
}) {
  try {
    const { siteUrl, postalAddress } = getNewsletterConfig()
    const { data, error } = await createServiceRoleClient().from("newsletter_subscriptions")
      .select("id").eq("email", email).eq("unsubscribe_token", unsubscribeToken)
      .eq("status", "active").eq("is_active", true).not("confirmed_at", "is", null).maybeSingle()
    if (error || !data) return { success: false, error: "A confirmed, active subscription is required." }
    await createTransporter().sendMail({
      from: `"deessa Foundation" <${process.env.GOOGLE_EMAIL}>`, to: email,
      subject: "Welcome to the deessa Foundation newsletter",
      html: buildWelcomeEmailHtml({ name, unsubscribeUrl: `${siteUrl}/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`, postalAddress }),
      headers: unsubscribeHeaders(siteUrl, unsubscribeToken),
    })
    return { success: true }
  } catch { return { success: false, error: "Unable to send welcome email." } }
}

export async function sendNewsletterCampaignBatch({ campaignId, subject, previewText, contentHtml, recipients }: DispatchCampaignParams): Promise<DispatchCampaignResult> {
  const { siteUrl, postalAddress } = getNewsletterConfig()
  const transporter = createTransporter()
  const db = createServiceRoleClient()
  const result: DispatchCampaignResult = { total: recipients.length, sent: 0, failed: 0, errors: [], successfulEmails: [], recordingFailures: 0 }
  for (const recipient of recipients) {
    try {
      // Recheck suppression immediately before each send; never rely only on a captured audience.
      const { data, error } = await db.from("newsletter_subscriptions").select("id")
        .eq("email", recipient.email).eq("unsubscribe_token", recipient.unsubscribe_token)
        .eq("status", "active").eq("is_active", true).not("confirmed_at", "is", null).maybeSingle()
      if (error || !data) throw new Error("Recipient unavailable or suppressed")
      const unsubscribeUrl = `${siteUrl}/unsubscribe?token=${encodeURIComponent(recipient.unsubscribe_token)}`
      const info = await transporter.sendMail({
        from: `"deessa Foundation" <${process.env.GOOGLE_EMAIL}>`, to: recipient.email, subject,
        html: buildNewsletterEmailHtml({ subscriberName: recipient.name, subject, previewText,
          contentHtml: interpolate(contentHtml, recipient, unsubscribeUrl), unsubscribeUrl, campaignId, postalAddress }),
        headers: unsubscribeHeaders(siteUrl, recipient.unsubscribe_token),
      })
      if (!info.accepted?.length) throw new Error("SMTP did not accept recipient")
      result.sent += 1
      result.successfulEmails.push(recipient.email)
      try {
        const { error: recordError } = await db.rpc("record_newsletter_acceptance", { p_subscriber_id: data.id })
        if (recordError) result.recordingFailures += 1
      } catch { result.recordingFailures += 1 }
    } catch {
      result.failed += 1
      result.errors.push("A recipient was suppressed or could not be sent an email.")
    }
  }
  return result
}
