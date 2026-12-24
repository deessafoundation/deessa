// Shared artwork types and helpers (safe to import from client and server).

export const ARTWORKS_BUCKET = "site-assets"
export const ARTWORKS_STORAGE_PREFIX = "artworks/"
export const ARTWORK_COLLECTION_CREDIT = ""
export const ARTWORK_MAX_UPLOAD_BYTES = 5 * 1024 * 1024
export const ARTWORK_MIN_DIMENSION = 400
export const ARTWORK_MAX_DIMENSION = 8000

export type ArtworkRow = {
  id: string
  title: string
  artist_credit: string | null
  description: string | null
  alt_text: string
  local_image_path: string | null
  storage_path: string | null
  width: number
  height: number
  display_order: number
  is_published: boolean
  is_featured: boolean
  source_filename: string | null
  created_at: string
  updated_at: string
}

/** Public-facing shape: image source already resolved. */
export type Artwork = {
  id: string
  title: string
  credit: string
  description: string | null
  alt: string
  src: string
  width: number
  height: number
  order: number
  isPublished: boolean
  isFeatured: boolean
  isUpload: boolean
  /** CMS rows carry a real publish date; curated shared photos may omit it. */
  createdAt?: string
}

export const ARTWORK_COLUMNS =
  "id, title, artist_credit, description, alt_text, local_image_path, storage_path, width, height, display_order, is_published, is_featured, source_filename, created_at, updated_at"

export function artworkStorageUrl(path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) return path
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "")
  const encoded = path.split("/").map(encodeURIComponent).join("/")
  return `${base}/storage/v1/object/public/${ARTWORKS_BUCKET}/${encoded}`
}

export function toArtwork(row: ArtworkRow): Artwork | null {
  const src = row.storage_path
    ? artworkStorageUrl(row.storage_path)
    : row.local_image_path
  if (!src) return null
  const rawCredit = row.artist_credit?.trim() || ARTWORK_COLLECTION_CREDIT
  const credit = /deetya|marissa/i.test(rawCredit) ? "" : rawCredit
  const rawTitle = row.title?.trim() || ""
  const title = rawTitle.replace(/art by deetya & marissa/i, "Artwork").replace(/deetya & marissa/i, "").trim() || rawTitle
  return {
    id: row.id,
    title,
    credit,
    description: row.description?.trim() || null,
    alt: row.alt_text,
    src,
    width: row.width,
    height: row.height,
    order: row.display_order,
    isPublished: row.is_published,
    isFeatured: row.is_featured,
    isUpload: Boolean(row.storage_path),
    createdAt: row.created_at || undefined,
  }
}

export function artworkAnchor(id: string): string {
  return `artwork-${id}`
}

// ---------------------------------------------------------------------------
// Collections (public gallery grouping)
//
// There is no category column yet, so the public gallery groups pieces by
// reading the title / alt text / description the admin already maintains.
// Order matters: animals and people win over scenery, night sky wins over
// abstract patterns. Anything unrecognised lands in "more" so every piece
// stays findable. When a real category column lands, only this helper needs
// to change — the gallery UI consumes ArtworkCollection, not keywords.
// ---------------------------------------------------------------------------
export const ARTWORK_COLLECTIONS = ["animals", "people", "night-sky", "abstract", "nature", "more"] as const

export type ArtworkCollection = (typeof ARTWORK_COLLECTIONS)[number]

export const ARTWORK_COLLECTION_LABELS: Record<ArtworkCollection, string> = {
  animals: "Animals",
  people: "People & Portraits",
  "night-sky": "Night Sky",
  abstract: "Abstract & Colour",
  nature: "Nature & Sunsets",
  more: "More to Explore",
}

const COLLECTION_KEYWORDS: { collection: ArtworkCollection; words: string[] }[] = [
  {
    collection: "animals",
    words: ["unicorn", "panda", "koi", "flamingo", "deer", "horse", "fish", "bird", "birds", "butterfly", "cat", "dog", "owl", "fox", "bear"],
  },
  {
    collection: "people",
    words: ["girl", "boy", "portrait", "woman", "face", "figure", "figures", "person", "people", "child"],
  },
  {
    collection: "night-sky",
    words: ["night", "moonlit", "moon", "starry", "stars", "crescent", "evening sky"],
  },
  {
    collection: "abstract",
    words: ["abstract", "abstraction", "mosaic", "silhouette", "silhouettes", "geometric", "pattern", "doodle"],
  },
  {
    collection: "nature",
    words: [
      "flower", "floral", "dandelion", "leaf", "leaves", "mushroom", "mushrooms", "cypress", "garden", "meadow",
      "mountain", "lake", "sailboat", "sunset", "sunrise", "sunshine", "rainbow", "cloud", "tree", "trees",
      "pond", "lotus", "sun", "sky",
    ],
  },
]

export function getArtworkCollection(
  artwork: Pick<Artwork, "title" | "alt" | "description">,
): ArtworkCollection {
  const haystack = `${artwork.title} ${artwork.alt} ${artwork.description ?? ""}`.toLowerCase()
  for (const { collection, words } of COLLECTION_KEYWORDS) {
    if (words.some((word) => haystack.includes(word))) return collection
  }
  return "more"
}

/** A piece counts as "new" for 30 days after its CMS publish date. */
export function isNewArtwork(artwork: Pick<Artwork, "createdAt">, now: number = Date.now()): boolean {
  if (!artwork.createdAt) return false
  const created = new Date(artwork.createdAt).getTime()
  if (Number.isNaN(created)) return false
  const ageMs = now - created
  return ageMs >= 0 && ageMs <= 30 * 24 * 60 * 60 * 1000
}
