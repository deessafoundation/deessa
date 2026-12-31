import { getHomepagePartners, getPartnerLogoUrlFromDetailed } from "@/lib/data/context-partners"
import { cn } from "@/lib/utils"
import { GlobalPartnersMarquee } from "./global-partners-marquee"
import type { GlobalPartnerItem, GlobalPartnerCategoryItem } from "./global-partners-modal"
import styles from "./global-partners-display.module.css"

export interface GlobalPartnersDisplayProps {
  eyebrow?: string
  title?: string
  subtitle?: string
  className?: string
  id?: string
}

const DEVANAGARI_START_RE = /^[\u0900-\u097F]/

function cleanPartnerName(name: string): string {
  return name.replace(/\s+/g, " ").trim()
}

function comparePartnerNames(a: string, b: string): number {
  const aIsNepali = DEVANAGARI_START_RE.test(a)
  const bIsNepali = DEVANAGARI_START_RE.test(b)

  if (aIsNepali && !bIsNepali) return -1
  if (!aIsNepali && bIsNepali) return 1

  const locale = aIsNepali ? "ne" : "en"
  return a.localeCompare(b, locale, { sensitivity: "base", numeric: true })
}

/**
 * Server Component wrapper for Global / Foundation Partners (context_type = 'homepage').
 * Fetches live partners from Supabase and passes a lightweight, serializable list
 * to the 3-row alternating marquee + accessible "View all" modal.
 */
export async function GlobalPartnersDisplay({
  eyebrow = "OUR PARTNERS",
  title = "Trusted by Organizations Driving Inclusion",
  subtitle = "We collaborate with global institutions, community networks, and allies committed to building a more accessible future.",
  className,
  id = "global-partners-section",
}: GlobalPartnersDisplayProps) {
  const data = await getHomepagePartners()

  if (!data || data.total_partners === 0) {
    return null
  }

  const partners: GlobalPartnerItem[] = []
  const categories: GlobalPartnerCategoryItem[] = []

  for (const category of data.categories) {
    if (!category.partners || category.partners.length === 0) continue

    categories.push({
      key: category.category_key,
      label: category.category_label,
      count: category.partners.length,
    })

    for (const p of category.partners) {
      partners.push({
        id: p.id,
        partnerId: p.partner_id,
        name: cleanPartnerName(p.partner_name),
        logoUrl: getPartnerLogoUrlFromDetailed(p),
        website: p.partner_website && p.partner_website.trim().length > 0 ? p.partner_website.trim() : null,
        categoryKey: category.category_key,
        categoryLabel: category.category_label,
      })
    }
  }

  if (partners.length === 0) {
    return null
  }

  // Sort Nepali (Devanagari) partner names first, followed by A–Z (English/Latin)
  partners.sort((a, b) => comparePartnerNames(a.name, b.name))

  return (
    <GlobalPartnersMarquee
      partners={partners}
      categories={categories}
      eyebrow={eyebrow}
      title={title}
      subtitle={subtitle}
      className={className}
      id={id}
    />
  )
}

export function GlobalPartnersDisplaySkeleton({ className }: { className?: string }) {
  return (
    <section className={cn(styles.section, className)} aria-label="Loading global partners">
      <div className={styles.headerContainer}>
        <div className="mx-auto mb-3 h-3 w-36 animate-pulse rounded bg-muted/70" />
        <div className="mx-auto h-9 w-96 max-w-full animate-pulse rounded bg-muted/70" />
        <div className="mx-auto mt-3 h-4 w-[32rem] max-w-full animate-pulse rounded bg-muted/50" />
      </div>
      <div className="flex flex-col gap-4 overflow-hidden px-4">
        {[1, 2, 3].map((row) => (
          <div key={row} className="flex justify-center gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-[4.5rem] w-[10.5rem] shrink-0 animate-pulse rounded-xl border bg-muted/40"
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-10 flex justify-center gap-3">
        <div className="h-11 w-48 animate-pulse rounded-full bg-muted/70" />
        <div className="h-11 w-24 animate-pulse rounded-full bg-muted/50" />
      </div>
    </section>
  )
}
