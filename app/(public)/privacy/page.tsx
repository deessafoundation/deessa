import type { Metadata } from "next"
import Link from "next/link"
import styles from "@/components/newsletter/newsletter-controls.module.css"

export const metadata: Metadata = { title: "Privacy information | deessa Foundation" }

export default function PrivacyPage() {
  return <article className={`${styles.surface} mx-auto max-w-3xl space-y-8 px-6 py-16 leading-relaxed`}>
    <h1 className="text-3xl font-bold">Privacy information</h1>
    <p>This page describes our newsletter subscription process. It does not yet provide a complete account of data handling for donations, registrations, volunteering, or other services. Please contact us with questions about those services.</p>
    <section id="newsletter" aria-labelledby="newsletter-privacy-heading" className="space-y-4">
      <h2 id="newsletter-privacy-heading" className="text-2xl font-semibold">Newsletter subscriptions</h2>
      <p>When you request a subscription, we store your email address, your name if supplied, the consent wording and version, and the request time. A confirmation link expires after 24 hours. Opening the link does not subscribe you: you must select the confirmation button.</p>
      <p>After confirmation, we record your subscription status, consent and confirmation times, and newsletter sending activity. We use your address to send occasional updates about our work, events, and ways to get involved.</p>
      <p>Subscription data is stored using Supabase. Newsletter email is sent using Google email services when sending is enabled. These providers process the information needed to store subscriptions and deliver messages.</p>
      <p>You can unsubscribe using the link in any newsletter without logging in. We retain an inactive subscription record to record your preference and avoid sending further newsletters. Consent and unsubscribe events are also retained with that record. We have not yet established a fixed retention period for these records; contact us to request access, correction, or deletion.</p>
      <p>Expired confirmation requests are removed when new requests are processed. A separate request-rate counter is used to limit repeated signup attempts. Unsubscribing from newsletters does not cancel transactional messages such as donation receipts or registration confirmations.</p>
      <p>Newsletter sending may be unavailable while configuration is incomplete. A submitted form alone does not mean you have an active subscription.</p>
    </section>
    <section aria-labelledby="privacy-contact-heading" className="space-y-4">
      <h2 id="privacy-contact-heading" className="text-2xl font-semibold">Questions and requests</h2>
      <p><Link href="/contact" className={`${styles.link} inline-flex min-h-11 items-center`}>Contact deessa Foundation</Link> about your data or subscription. We may need to verify that a request concerns your own information.</p>
    </section>
  </article>
}
