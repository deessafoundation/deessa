import "server-only"

export function getNewsletterConfig() {
  if (process.env.NEWSLETTER_EMAIL_ENABLED !== "true") throw new Error("Newsletter email is disabled")
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL
  const postalAddress = process.env.NEWSLETTER_POSTAL_ADDRESS?.trim()
  if (!baseUrl || !postalAddress || !process.env.GOOGLE_EMAIL || !process.env.GOOGLE_APP_PASSWORD) {
    throw new Error("Newsletter configuration is incomplete")
  }
  const url = new URL(baseUrl)
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw new Error("Newsletter requires an explicit HTTPS site origin")
  }
  return { siteUrl: url.origin, postalAddress }
}

export function isNewsletterSignupOpen() {
  try {
    getNewsletterConfig()
    return true
  } catch {
    return false
  }
}
