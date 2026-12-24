import fs from "node:fs"
import path from "node:path"
import { randomUUID } from "node:crypto"
import { createClient } from "@supabase/supabase-js"

const ROOT = process.cwd()
const ARTWORK_DIR = path.join(ROOT, "public", "artWork")
const BUCKET = "site-assets"
const STORAGE_PREFIX = "artworks/"

// Load .env / .env.local without extra dependencies
for (const envName of [".env.local", ".env"]) {
  const envPath = path.join(ROOT, envName)
  if (!fs.existsSync(envPath)) continue
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const idx = trimmed.indexOf("=")
    if (idx === -1) continue
    const key = trimmed.slice(0, idx).trim()
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "")
    if (!process.env[key]) process.env[key] = val
  }
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, serviceRoleKey)

const ARTWORKS = [
  {
    source_filename: "DSC04347.jpg",
    filename: "cypress-sun.webp",
    width: 1600,
    height: 1067,
    title: "Cypress trees under the sun",
    alt_text: "A painted canvas of two tall green cypress trees beside a blue hill under a bright yellow sun in a light blue sky.",
  },
  {
    source_filename: "DSC04341.jpg",
    filename: "floral-portrait.webp",
    width: 1600,
    height: 1067,
    title: "Sunlit floral portrait",
    alt_text: "An expressive abstract portrait of a woman's face framed by golden sunflowers and bold blue, ochre, and coral shapes.",
  },
  {
    source_filename: "DSC04337.jpg",
    filename: "girl-with-lotus-leaves.webp",
    width: 1600,
    height: 1067,
    title: "Girl among lotus leaves",
    alt_text: "A soft painting of a girl with flowing brown hair holding a yellow flower, surrounded by large green lotus leaves on a pink background.",
  },
  {
    source_filename: "DSC04345.jpg",
    filename: "rainbow-hot-air-balloon.webp",
    width: 1600,
    height: 1067,
    title: "Rainbow hot air balloon",
    alt_text: "A colourful painting of a rainbow-striped hot air balloon floating above fluffy white clouds in a blue sky.",
  },
  {
    source_filename: "DSC04343.jpg",
    filename: "colourful-unicorn.webp",
    width: 1600,
    height: 1067,
    title: "Colourful unicorn",
    alt_text: "A vibrant painting of a white unicorn outlined in bold black strokes with a rainbow-coloured mane against a pink background.",
  },
  {
    source_filename: "DSC04351.jpg",
    filename: "starry-night-study.webp",
    width: 1600,
    height: 1067,
    title: "Starry night study",
    alt_text: "A painting inspired by Starry Night featuring swirling blue skies, glowing yellow stars, a dark cypress tree, and a village below.",
  },
  {
    source_filename: "DSC04356.jpg",
    filename: "forest-mushrooms.webp",
    width: 1600,
    height: 1067,
    title: "Forest mushrooms",
    alt_text: "A cheerful painting of two brown-capped mushrooms standing in green grass with autumn leaves under a pale blue sky.",
  },
  {
    source_filename: "DSC04358.jpg",
    filename: "mountain-lake-sailboat.webp",
    width: 1600,
    height: 1067,
    title: "Mountain lake sailboat",
    alt_text: "A landscape painting of a small white sailboat gliding on a blue lake beneath purple mountains, pine trees, and a bright sky.",
  },
  {
    source_filename: "DSC04359.jpg",
    filename: "koi-pond.webp",
    width: 1600,
    height: 1067,
    title: "Koi pond",
    alt_text: "A bright painting of two orange and white koi fish swimming in a circle among green lily pads in a blue pond.",
  },
  {
    source_filename: "DSC04366.jpg",
    filename: "peeking-panda.webp",
    width: 1600,
    height: 1067,
    title: "Peeking panda",
    alt_text: "A playful painting of a black-and-white panda peeking up from the bottom edge against a light blue sky with a tiny heart.",
  },
  {
    source_filename: "DSC04363.jpg",
    filename: "twin-koi-silhouettes.webp",
    width: 1600,
    height: 1067,
    title: "Twin koi silhouettes",
    alt_text: "A painting of two dark fish silhouettes swimming in a circle inside a glowing blue pool framed by a black border.",
  },
  {
    source_filename: "DSC04373.jpg",
    filename: "sunny-flag-medallion.webp",
    width: 1600,
    height: 1067,
    title: "Sunny flag medallion",
    alt_text: "A scalloped flower-shaped artwork featuring a yellow and green flag on a pastel pink background.",
  },
]

async function main() {
  const { data: existing, error: listErr } = await supabase
    .from("artworks")
    .select("id, title, display_order, source_filename")
    .order("display_order", { ascending: true })

  if (listErr) {
    console.error("Failed to query existing artworks:", listErr.message)
    process.exit(1)
  }

  const existingSources = new Set((existing ?? []).map((r) => (r.source_filename || "").toLowerCase()))
  const existingTitles = new Set((existing ?? []).map((r) => (r.title || "").toLowerCase()))
  let nextOrder = (existing ?? []).reduce((max, r) => Math.max(max, r.display_order || 0), 0) + 1

  console.log(`Existing artworks in DB: ${existing?.length ?? 0}. Starting display_order at ${nextOrder}.`)

  let added = 0
  let skipped = 0

  for (const item of ARTWORKS) {
    if (existingSources.has(item.source_filename.toLowerCase()) || existingTitles.has(item.title.toLowerCase())) {
      console.log(`SKIP (already exists): ${item.title} (${item.source_filename})`)
      skipped++
      continue
    }

    const filePath = path.join(ARTWORK_DIR, item.filename)
    if (!fs.existsSync(filePath)) {
      console.error(`MISSING FILE: ${filePath}`)
      continue
    }

    const bytes = fs.readFileSync(filePath)
    const storagePath = `${STORAGE_PREFIX}${randomUUID()}.webp`

    const { error: uploadErr } = await supabase.storage.from(BUCKET).upload(storagePath, bytes, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: false,
    })

    if (uploadErr) {
      console.error(`UPLOAD FAILED for ${item.filename}:`, uploadErr.message)
      continue
    }

    const { error: insertErr } = await supabase.from("artworks").insert({
      title: item.title,
      artist_credit: null,
      description: null,
      alt_text: item.alt_text,
      storage_path: storagePath,
      width: item.width,
      height: item.height,
      display_order: nextOrder,
      is_published: true,
      is_featured: false,
      source_filename: item.source_filename,
    })

    if (insertErr) {
      console.error(`DB INSERT FAILED for ${item.title}:`, insertErr.message)
      await supabase.storage.from(BUCKET).remove([storagePath])
      continue
    }

    // Best-effort media_assets registration so it also appears in Media Library
    const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(storagePath)
    await supabase.from("media_assets").insert({
      filename: item.filename,
      bucket: BUCKET,
      storage_path: storagePath,
      url: urlData.publicUrl,
      type: "image",
      mime_type: "image/webp",
      size_bytes: bytes.length,
      dimensions: { width: item.width, height: item.height },
      alt_text: item.alt_text,
      tags: ["artwork"],
      usage_locations: [{ type: "artwork" }],
    })

    console.log(`ADDED #${nextOrder}: ${item.title} -> ${storagePath}`)
    nextOrder++
    added++
  }

  console.log(`\nDone! Added: ${added}, Skipped: ${skipped}, Total now: ${(existing?.length ?? 0) + added}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
