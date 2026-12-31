"use client"

import { useMemo, useState } from "react"
import { Search, X, ExternalLink } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import styles from "./global-partners-display.module.css"

export interface GlobalPartnerItem {
  id: string
  partnerId: string
  name: string
  logoUrl: string | null
  website: string | null
  categoryKey: string
  categoryLabel: string
}

export interface GlobalPartnerCategoryItem {
  key: string
  label: string
  count: number
}

interface GlobalPartnersModalProps {
  isOpen: boolean
  onClose: () => void
  partners: GlobalPartnerItem[]
  categories?: GlobalPartnerCategoryItem[]
  title?: string
}

export function GlobalPartnersModal({
  isOpen,
  onClose,
  partners,
  title = "Our Partners",
}: GlobalPartnersModalProps) {
  const [search, setSearch] = useState("")

  const filteredPartners = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return partners
    return partners.filter((partner) => partner.name.toLowerCase().includes(query))
  }, [partners, search])

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-5xl max-h-[88dvh] flex flex-col gap-0 p-0 overflow-hidden rounded-2xl border-border/80 shadow-2xl">
        {/* Sticky Header + Search */}
        <div className="border-b border-border/70 bg-background/95 px-5 pt-5 pb-4 sm:px-6 sm:pt-6 backdrop-blur-sm space-y-4">
          <DialogHeader className="text-left space-y-1 pr-8">
            <DialogTitle className="text-xl sm:text-2xl font-bold tracking-tight">
              {title}
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
              Explore the organizations standing with us for a more inclusive future.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search partners by name..."
                aria-label="Search partners by name"
                className="h-10 rounded-full pl-10 pr-9 text-sm bg-muted/40 border-border/70 focus-visible:bg-background"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <p className="text-xs font-medium text-muted-foreground shrink-0" aria-live="polite">
              {search.trim()
                ? `${filteredPartners.length} matching partner${filteredPartners.length === 1 ? "" : "s"}`
                : `${partners.length} partner${partners.length === 1 ? "" : "s"}`}
            </p>
          </div>
        </div>

        {/* Clean Logo Grid with Bottom Dark Hover Overlay */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-5 sm:px-6 bg-muted/20">
          {filteredPartners.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-background p-12 text-center">
              <p className="text-sm font-semibold">No matching partners found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try searching with a different keyword.
              </p>
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="mt-4 inline-flex items-center rounded-full border border-border bg-background px-4 py-1.5 text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary cursor-pointer"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {filteredPartners.map((partner) => {
                const content = (
                  <>
                    <div className={styles.modalLogoBox}>
                      {partner.logoUrl ? (
                        <img
                          src={partner.logoUrl}
                          alt={`${partner.name} logo`}
                          className={styles.modalLogoImg}
                          loading="eager"
                          decoding="async"
                        />
                      ) : (
                        <span className={styles.modalNoLogoText} title={partner.name}>
                          {partner.name}
                        </span>
                      )}
                    </div>

                    {/* Partner name always visible by default (truncated cleanly) */}
                    <div className={styles.modalNameRow}>
                      <span className={styles.modalPartnerName} title={partner.name}>
                        {partner.name}
                      </span>
                      {partner.website && (
                        <ExternalLink className={styles.modalLinkIcon} aria-hidden="true" />
                      )}
                    </div>
                  </>
                )

                if (partner.website) {
                  return (
                    <a
                      key={partner.id}
                      href={partner.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(styles.modalCard, "group")}
                      title={partner.name}
                      aria-label={`Visit ${partner.name} website (opens in a new tab)`}
                    >
                      {content}
                    </a>
                  )
                }

                return (
                  <div
                    key={partner.id}
                    className={cn(styles.modalCard, "group")}
                    title={partner.name}
                  >
                    {content}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
