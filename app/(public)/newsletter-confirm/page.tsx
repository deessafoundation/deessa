import type { Metadata } from "next"
import { ConfirmSubscription } from "@/components/newsletter/confirm-subscription"
import { isNewsletterToken } from "@/lib/newsletter/consent"

export const metadata: Metadata = {
  title: "Confirm newsletter subscription | deessa Foundation",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
}

export default async function NewsletterConfirmPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  return <div className="px-4 py-16"><ConfirmSubscription token={isNewsletterToken(token) ? token : null} /></div>
}
