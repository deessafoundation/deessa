"use client"

import { useId, useState, type FormEvent } from "react"
import Link from "next/link"
import { subscribeToNewsletter } from "@/lib/actions/newsletter"
import { NEWSLETTER_CONSENT_TEXT } from "@/lib/newsletter/consent"
import { cn } from "@/lib/utils"
import styles from "./newsletter-controls.module.css"

interface NewsletterFormProps {
  variant?: "inline" | "stacked" | "footer"
  signupOpen: boolean
  className?: string
}

export function NewsletterForm({ variant = "inline", signupOpen, className }: NewsletterFormProps) {
  const id = useId()
  const [email, setEmail] = useState("")
  const [consent, setConsent] = useState(false)
  const [honeypot, setHoneypot] = useState("")
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!signupOpen || pending) return
    setPending(true)
    setError("")
    try {
      const result = await subscribeToNewsletter(email, { consent, honeypot, source: variant })
      if (result.success) setMessage(result.message)
      else setError(result.message)
    } catch {
      setError("Please try again later.")
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className={cn("text-left", className)} aria-busy={pending}>
      <div hidden>
        <label htmlFor={`${id}-fax`}>Leave this field empty</label>
        <input id={`${id}-fax`} tabIndex={-1} autoComplete="off" value={honeypot} onChange={(event) => setHoneypot(event.target.value)} />
      </div>
      <label htmlFor={`${id}-email`} className="sr-only">Newsletter email address</label>
      <div className={cn("flex flex-col gap-2.5", variant !== "stacked" && "sm:flex-row sm:items-center")}>
        <input
          id={`${id}-email`}
          type="email"
          placeholder="your@email.com"
          disabled={!signupOpen}
          required={signupOpen}
          aria-required={signupOpen}
          autoComplete="email"
          maxLength={254}
          value={email}
          readOnly={pending}
          onChange={(event) => {
            setEmail(event.target.value)
            setMessage("")
            setError("")
          }}
          aria-describedby={signupOpen ? `${id}-feedback` : undefined}
          className={cn(
            styles.field,
            "newsletter-input h-11 min-h-11 min-w-0 rounded-xl border px-3.5 text-sm placeholder:text-slate-500 sm:flex-1"
          )}
        />
        <button
          type="submit"
          disabled={!signupOpen || pending || Boolean(message)}
          className={cn(
            styles.action,
            "h-11 min-h-11 shrink-0 cursor-pointer rounded-xl border px-6 text-sm font-bold motion-safe:transition-colors disabled:cursor-default"
          )}
        >
          {!signupOpen ? "Paused" : pending ? "Sending…" : message ? "Requested" : "Subscribe"}
        </button>
      </div>
      {signupOpen && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-5">
          <label className="inline-flex cursor-pointer items-center gap-2 py-1">
            <input
              type="checkbox"
              required
              aria-required="true"
              checked={consent}
              disabled={pending}
              onChange={(event) => setConsent(event.target.checked)}
              className="size-4 shrink-0 rounded accent-newsletter-navy"
            />
            <span>{NEWSLETTER_CONSENT_TEXT}</span>
          </label>
          <Link
            href="/privacy#newsletter"
            className={cn(styles.link, "inline-flex items-center font-semibold underline-offset-2")}
          >
            Privacy policy
          </Link>
        </div>
      )}
      <div id={`${id}-feedback`} hidden={!signupOpen} className="mt-1 text-xs text-newsletter-label">
        <p role="status">{pending ? "Sending…" : message || (!error && "Confirm by email. Unsubscribe anytime.")}</p>
        <p role="alert">{error}</p>
      </div>
    </form>
  )
}
