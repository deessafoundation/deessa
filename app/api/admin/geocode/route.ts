import { NextResponse } from "next/server"
import { verifyAdminApiRequest } from "@/lib/supabase/admin-auth-guard"

export async function GET(request: Request) {
  const auth = await verifyAdminApiRequest(["SUPER_ADMIN", "ADMIN", "EDITOR"])
  if (!auth.success) return auth.response

  const { searchParams } = new URL(request.url)
  const q = searchParams.get("q")?.trim()
  if (!q) {
    return NextResponse.json({ results: [] })
  }

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`,
      {
        headers: {
          "User-Agent": "deessa-foundation-admin/1.0",
          Accept: "application/json",
        },
      }
    )
    if (!res.ok) {
      return NextResponse.json({ results: [] }, { status: 200 })
    }
    const results = await res.json()
    return NextResponse.json({ results: Array.isArray(results) ? results : [] })
  } catch (error) {
    console.error("[geocode] Search error:", error)
    return NextResponse.json({ results: [] }, { status: 200 })
  }
}
