"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { confirmNewsletterSubscription } from "@/lib/actions/newsletter"
import { NEWSLETTER_CONSENT_TEXT } from "@/lib/newsletter/consent"
import styles from "./newsletter-controls.module.css"

export function ConfirmSubscription({ token }: { token: string | null }) {
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState("")
  const [done, setDone] = useState(false)
  const [error, setError] = useState("")
  return <section aria-labelledby="confirmation-heading" className={`${styles.surface} mx-auto max-w-lg space-y-5 rounded-xl border p-6 sm:p-8`}>
    <h1 id="confirmation-heading" className="text-2xl font-bold">Confirm your newsletter subscription</h1>
    {!done && <p>{NEWSLETTER_CONSENT_TEXT}</p>}
    {!token ? <p>This confirmation link is invalid. Please use the newsletter form to request a new link.</p> : !done &&
      <button type="button" disabled={pending} className={`${styles.action} min-h-11 rounded-md border px-5 py-3 font-semibold disabled:opacity-60`}
        onClick={() => startTransition(async () => {
          setError("")
          try {
            const result = await confirmNewsletterSubscription(token)
            if (result.success) { setDone(true); setMessage(result.message) }
            else setError(result.message)
          } catch { setError("Unable to confirm your subscription. Please try again.") }
        })}>{pending ? "Confirming…" : "Confirm my subscription"}</button>}
    <p role="status">{pending ? "Confirming your subscription…" : message}</p>
    {error && <p role="alert">{error}</p>}
    <Link href="/privacy#newsletter" className={`${styles.link} inline-flex min-h-11 items-center`}>Newsletter privacy information</Link>
  </section>
}
