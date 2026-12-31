"use client"

import { useState, useTransition } from "react"
import Link from "next/link"
import { unsubscribeByToken } from "@/lib/actions/newsletter-unsubscribe"
import styles from "./newsletter-controls.module.css"

export function UnsubscribeClient({ token }: { token: string | null }) {
  const [pending, startTransition] = useTransition()
  const [done, setDone] = useState(false)
  const [error, setError] = useState("")
  return (
    <section aria-labelledby="unsubscribe-heading" className={`${styles.surface} space-y-5 rounded-xl border p-6 sm:p-8`}>
      <h1 id="unsubscribe-heading" className="text-2xl font-bold">{done ? "Newsletter subscription cancelled" : "Unsubscribe from our newsletter"}</h1>
      {done ? <p role="status">You have been removed from our newsletter mailing list. An email already being sent may still arrive. Donation receipts and messages about registrations or enquiries are separate.</p>
        : token ? <>
          <p>Select the button below to stop newsletter emails. No login is needed.</p>
          <button type="button" disabled={pending} className={`${styles.action} min-h-11 rounded-md border px-5 py-3 font-semibold disabled:opacity-60`}
            onClick={() => startTransition(async () => {
              setError("")
              try {
                const result = await unsubscribeByToken(token)
                if (result.success) setDone(true)
                else setError(result.error || "Unable to unsubscribe. Please try again.")
              } catch { setError("Unable to unsubscribe. Please try again.") }
            })}>{pending ? "Unsubscribing…" : "Unsubscribe me"}</button>
        </> : <p>This link is invalid or missing. Use the unsubscribe link in a newsletter or contact us for help.</p>}
      {pending && <p role="status">Updating your subscription…</p>}
      {error && <p role="alert">{error}</p>}
      <p>To subscribe again, use the newsletter form and confirm your email address.</p>
      <Link href="/contact" className={`${styles.link} inline-flex min-h-11 items-center`}>Contact us</Link>
    </section>
  )
}
