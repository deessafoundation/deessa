import { NextResponse } from "next/server"
import { verifyAdminApiRequest } from "@/lib/supabase/admin-auth-guard"
import { createServiceRoleClient } from "@/lib/supabase/service"
import {
  DECLARATION_BUCKET,
  DECLARATION_MAX_BYTES,
  fileExtension,
} from "@/lib/types/event-declaration"

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await verifyAdminApiRequest(["SUPER_ADMIN", "ADMIN", "EDITOR"])
  if (!auth.success) return auth.response

  try {
    const { id } = await params
    const { data: event, error } = await auth.supabase.from("events").select("id").eq("id", id).maybeSingle()
    if (error) throw error
    if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 })

    if (Number(request.headers.get("content-length")) > DECLARATION_MAX_BYTES + 16384) {
      return NextResponse.json({ error: "Choose a document up to 4 MB." }, { status: 413 })
    }
    const form = await request.formData()
    const file = form.get("file")
    const original = form.get("original") === "true"
    if (!(file instanceof File) || !file.size || file.size > DECLARATION_MAX_BYTES) {
      return NextResponse.json({ error: "Choose a nonempty file up to 4 MB." }, { status: 400 })
    }
    const ext = fileExtension(file.name)
    const bytes = Buffer.from(await file.arrayBuffer())
    if (original && (ext !== "pdf" || bytes.subarray(0, 5).toString() !== "%PDF-")) {
      return NextResponse.json({ error: "Choose a PDF for the original declaration." }, { status: 400 })
    }

    // Keep public documents separate from registration uploads, which allow anonymous writes.
    const { storage } = createServiceRoleClient()
    const { data: bucket, error: lookupError } = await storage.getBucket(DECLARATION_BUCKET)
    if (!bucket) {
      if (lookupError && !/not found/i.test(lookupError.message)) throw lookupError
      const { error: createError } = await storage.createBucket(DECLARATION_BUCKET, {
        public: true,
        fileSizeLimit: DECLARATION_MAX_BYTES,
        allowedMimeTypes: ["application/pdf", "application/octet-stream"],
      })
      if (createError && !/already exists/i.test(createError.message)) throw createError
    } else if (!bucket.public) {
      throw new Error("Event declarations bucket is private")
    }

    const documents = storage.from(DECLARATION_BUCKET)
    // Never let uploaded content choose an executable storage MIME type or object suffix.
    const suffix = original ? "pdf" : ext === "html" || ext === "htm" ? "html.bin" : "bin"
    const path = `${event.id}/${crypto.randomUUID()}.${suffix}`
    const { error: uploadError } = await documents.upload(path, bytes, {
      contentType: original ? "application/pdf" : "application/octet-stream",
      upsert: false,
    })
    if (uploadError) throw uploadError
    return NextResponse.json({ url: documents.getPublicUrl(path).data.publicUrl })
  } catch (error) {
    console.error("Event declaration upload failed", error)
    return NextResponse.json({ error: "Could not upload the document. Please try again." }, { status: 500 })
  }
}
