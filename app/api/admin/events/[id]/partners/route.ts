import { NextResponse } from "next/server"
import { verifyAdminApiRequest } from "@/lib/supabase/admin-auth-guard"
import { createServiceRoleClient } from "@/lib/supabase/service"

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdminApiRequest(["SUPER_ADMIN", "ADMIN", "EDITOR"])
  if (!auth.success) return auth.response

  try {
    const { id } = await params
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      return NextResponse.json({ error: "Invalid event ID" }, { status: 400 })
    }
    const serviceSupabase = createServiceRoleClient()

    const [categoriesRes, availableRes, rawPartnersRes] = await Promise.all([
      auth.supabase
        .from("partner_categories")
        .select("*")
        .eq("context_type", "event")
        .eq("context_id", id)
        .order("display_order", { ascending: true }),
      auth.supabase.rpc("get_available_partners_for_context", {
        p_context_type: "event",
        p_context_id: id,
      }),
      serviceSupabase
        .from("context_partners")
        .select(`
          id,
          context_type,
          context_id,
          partner_id,
          category_key,
          display_order,
          is_visible,
          created_at,
          updated_at,
          partners (
            id,
            name,
            logo,
            website,
            description,
            type,
            logo_storage_path,
            logo_uploaded_at
          )
        `)
        .eq("context_type", "event")
        .eq("context_id", id)
        .order("display_order", { ascending: true }),
    ])

    if (categoriesRes.error) {
      return NextResponse.json({ error: categoriesRes.error.message }, { status: 500 })
    }
    if (availableRes.error) {
      console.error("Error fetching available partners:", availableRes.error)
      return NextResponse.json({ error: availableRes.error.message }, { status: 500 })
    }
    if (rawPartnersRes.error) {
      console.error("Error fetching linked partners:", rawPartnersRes.error)
      return NextResponse.json({ error: rawPartnersRes.error.message }, { status: 500 })
    }

    const categories = categoriesRes.data || []
    const categoryMap = new Map(categories.map((c) => [c.category_key, c]))

    const linkedPartners = (rawPartnersRes.data || [])
      .filter((cp) => cp.partners)
      .map((cp) => {
        const cat = categoryMap.get(cp.category_key)
        const p = Array.isArray(cp.partners) ? cp.partners[0] : cp.partners

        return {
          id: cp.id,
          context_type: cp.context_type,
          context_id: cp.context_id,
          partner_id: cp.partner_id,
          category_key: cp.category_key,
          partner_display_order: cp.display_order,
          is_visible: cp.is_visible,
          created_at: cp.created_at,
          updated_at: cp.updated_at,
          partner_name: p?.name || "",
          partner_logo: p?.logo || null,
          partner_logo_storage_path: p?.logo_storage_path || null,
          partner_logo_uploaded_at: p?.logo_uploaded_at || null,
          partner_website: p?.website || null,
          partner_description: p?.description || null,
          partner_type: p?.type || "partner",
          category_label: cat?.category_label || cp.category_key,
          category_display_order: cat?.display_order ?? 0,
        }
      })
      .sort((a, b) => {
        if (a.category_display_order !== b.category_display_order) {
          return a.category_display_order - b.category_display_order
        }
        return a.partner_display_order - b.partner_display_order
      })

    return NextResponse.json({
      categories,
      availablePartners: availableRes.data || [],
      linkedPartners,
    })
  } catch (error) {
    console.error("Error fetching event partners:", error)
    return NextResponse.json({ error: "Failed to fetch event partners" }, { status: 500 })
  }
}
