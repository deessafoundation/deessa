import type { Metadata } from "next"
import { UnsubscribeClient } from "@/components/newsletter/unsubscribe-client"
import { isNewsletterToken } from "@/lib/newsletter/consent"

export const metadata: Metadata = {
  title: "Unsubscribe from newsletter | deessa Foundation",
  description: "Manage your deessa Foundation newsletter subscription.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
}

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  return <div className="mx-auto min-h-[70vh] max-w-lg px-4 py-16"><UnsubscribeClient token={isNewsletterToken(token) ? token : null} /></div>
}
