import { NextResponse } from "next/server"
import { verifyAdminApiRequest } from "@/lib/supabase/admin-auth-guard"

function extractCoordinatesFromUrl(url: string): { lat: number; lng: number } | null {
  const trimmed = url.trim()
  if (!trimmed) return null

  // 1. !3dLAT!4dLNG (exact pin coordinates in Google Maps URLs)
  const bangMatch = trimmed.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)
  if (bangMatch) {
    return { lat: parseFloat(bangMatch[1]), lng: parseFloat(bangMatch[2]) }
  }

  // 2. @LAT,LNG
  const atMatch = trimmed.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)
  if (atMatch) {
    return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) }
  }

  // 3. ?q=LAT,LNG or &ll=LAT,LNG or &query=LAT,LNG
  const queryMatch = trimmed.match(/[?&](?:q|ll|query)=(-?\d+\.\d+),(-?\d+\.\d+)/)
  if (queryMatch) {
    return { lat: parseFloat(queryMatch[1]), lng: parseFloat(queryMatch[2]) }
  }

  // 4. Raw "LAT, LNG"
  const rawMatch = trimmed.match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/)
  if (rawMatch) {
    return { lat: parseFloat(rawMatch[1]), lng: parseFloat(rawMatch[2]) }
  }

  return null
}

const ALLOWED_SHORT_HOSTS = new Set(["maps.app.goo.gl", "goo.gl"])

export async function GET(request: Request) {
  const auth = await verifyAdminApiRequest(["SUPER_ADMIN", "ADMIN", "EDITOR"])
  if (!auth.success) return auth.response

  const { searchParams } = new URL(request.url)
  const input = searchParams.get("url")?.trim() || ""
  if (!input) {
    return NextResponse.json({ coords: null })
  }

  const direct = extractCoordinatesFromUrl(input)
  if (direct) {
    return NextResponse.json({ coords: direct })
  }

  try {
    const parsed = new URL(input)
    if (!ALLOWED_SHORT_HOSTS.has(parsed.hostname)) {
      return NextResponse.json({ coords: null })
    }

    const res = await fetch(input, {
      method: "GET",
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0" },
    })
    const finalCoords = extractCoordinatesFromUrl(res.url)
    return NextResponse.json({ coords: finalCoords })
  } catch {
    return NextResponse.json({ coords: null })
  }
}
