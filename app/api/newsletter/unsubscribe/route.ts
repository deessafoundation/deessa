import { unsubscribeByToken } from "@/lib/actions/newsletter-unsubscribe"

export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token") || ""
  // RFC 8058: no login, cookies, redirects, or further confirmation required.
  const result = await unsubscribeByToken(token)
  return Response.json(result, {
    status: result.success ? 200 : result.retryable ? 503 : 400,
    headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" },
  })
}
