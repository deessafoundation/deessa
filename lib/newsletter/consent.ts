export const NEWSLETTER_CONSENT_VERSION = "2026-12-30-v2"
export const NEWSLETTER_CONSENT_TEXT =
  "Email me deessa Foundation news and events."

export function isNewsletterToken(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}
