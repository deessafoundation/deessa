import Image from "next/image"
import Link from "next/link"
import { ArrowRight, CalendarHeart, Globe2, Map as MapIcon, MapPin, Play, Speech, Users } from "lucide-react"
import thankYouPoster from "@/public/home/summit/nas-2026-thank-you.jpg"
import { ScrollReveal } from "@/components/homepage/scroll-animations"
import { VideoDialog } from "@/components/homepage/video-dialog"
import { HomeSectionHeading } from "@/components/home/home-section-heading"
import { HOME_TILE_TONES, HOME_TONES, homeUi } from "@/components/home/home-ui"
import type { HomeTone } from "@/components/home/home-tone"
import { PastelBlob } from "@/components/decor/pastel-blob"
import { NAS_2026_CLOSING_VIDEO_URL, NAS_2026_VIDEO_POSTER } from "@/lib/types/homepage-settings"
import { cn } from "@/lib/utils"
import styles from "./summit-thank-you-section.module.css"

const SUMMIT_PAGE = "/events/nepal-accessibility-summit-2026"

const STATS: { value: string; label: string; icon: typeof Users; tone: HomeTone }[] = [
  { value: "500+", label: "Participants", icon: Users, tone: "sky" },
  { value: "60+", label: "Districts", icon: MapPin, tone: "sunny" },
  { value: "7", label: "Provinces", icon: MapIcon, tone: "mint" },
  { value: "10", label: "Countries", icon: Globe2, tone: "lavender" },
]

/** Post-summit thank-you: the closing poster, headline numbers, and the closing video. */
export function SummitThankYouSection({ showVideo }: { showVideo: boolean }) {
  return (
    <section
      aria-labelledby="summit-thank-you-heading"
      data-tts-section=""
      className={cn(homeUi.surface, homeUi.sectionY, styles.section)}
    >
      <div className={cn(homeUi.container, "z-10")}>
        <div className="grid grid-cols-1 items-center gap-y-12 md:grid-cols-2 md:gap-x-12 lg:gap-x-20">
          {/* Poster */}
          <ScrollReveal animation="fade-up" duration={700}>
            <div className="relative mx-auto w-full max-w-[34rem]">
              <PastelBlob className="-left-[8%] -top-[6%] w-[116%] aspect-square" />
              <div className={cn(homeUi.frame, "rounded-[2rem]")}>
                <Link
                  href={SUMMIT_PAGE}
                  aria-label="Explore summit details for Nepal Accessibility Summit 2026"
                  className={cn(styles.posterLink, "relative block overflow-hidden rounded-[1.6rem]")}
                >
                  <Image
                    src={thankYouPoster}
                    alt="Nepal Accessibility Summit 2026 thank-you poster: “Together for an inclusive Nepal.” 500+ participants from 60+ districts, 7 provinces and 10 countries, with the logos of the summit's organizers, partners and supporting organizations."
                    placeholder="blur"
                    sizes="(max-width: 767px) calc(100vw - 40px), (max-width: 1279px) 45vw, 544px"
                    className="h-auto w-full"
                  />
                  <span
                    className={cn(
                      styles.zoomChip,
                      "mx-auto mb-9 mt-2 flex w-fit items-center gap-1.5 rounded-full px-3 py-2 font-comic text-sm font-bold shadow-md md:absolute md:right-3 md:top-3 md:m-0",
                    )}
                  >
                    Explore summit details
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </span>
                </Link>
              </div>

              <ScrollReveal animation="scale-in" delay={400}>
                <div className="pointer-events-none relative z-10 -mt-7 ml-4 flex md:absolute md:-bottom-7 md:-left-7 md:m-0">
                  <div className={cn(homeUi.floatCard, "flex items-center gap-3 p-3 sm:p-4")}>
                    <span className={cn(homeUi.iconCircle, HOME_TONES.sunny, "size-10 sm:size-12")}>
                      <CalendarHeart aria-hidden="true" className="size-5 sm:size-6" strokeWidth={1.8} />
                    </span>
                    <div>
                      <p className="font-comic-num text-lg font-bold leading-none text-[#063F5B] sm:text-xl">
                        Nov 30 – Dec 1, 2026
                      </p>
                      <p className={cn(homeUi.muted, "mt-1 text-sm font-bold")}>Pokhara, Nepal</p>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </ScrollReveal>

          {/* Message */}
          <ScrollReveal animation="fade-left" delay={200}>
            <div>
              <HomeSectionHeading
                id="summit-thank-you-heading"
                align="responsive"
                eyebrow="Nepal Accessibility Summit 2026"
                title="Thank you for building an"
                accent="inclusive Nepal"
                intro={
                  <p>
                    To every participant, speaker, partner and volunteer who joined us in Pokhara: thank you. Together
                    we moved closer to a Nepal that is accessible, inclusive and equitable for everyone.
                  </p>
                }
              />

              <ul aria-label="Summit at a glance" className="mt-8 grid grid-cols-2 gap-3 sm:gap-4">
                {STATS.map(({ value, label, icon: Icon, tone }) => (
                  <li key={label} className={cn(homeUi.tile, HOME_TILE_TONES[tone], "flex items-center gap-3 p-3 sm:p-4")}>
                    <span className={cn(homeUi.iconCircle, HOME_TONES[tone], "size-10 sm:size-11")}>
                      <Icon aria-hidden="true" className="size-5" strokeWidth={1.8} />
                    </span>
                    <span>
                      <span className="block font-comic-num text-2xl font-bold leading-none text-[#063F5B] sm:text-[1.75rem]">
                        {value}
                      </span>
                      <span className={cn(homeUi.muted, "mt-1 block text-sm font-bold")}>{label}</span>
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <VideoDialog
                  url={NAS_2026_CLOSING_VIDEO_URL}
                  poster={NAS_2026_VIDEO_POSTER}
                  title="Watch Summit Glimpse"
                  description="Nepal Accessibility Summit 2026, with subtitles and sign language"
                  className={cn(homeUi.primaryButton, styles.watchBtn, "w-full sm:w-auto")}
                >
                  <span
                    aria-hidden="true"
                    className={cn(styles.playBadge, "flex size-9 shrink-0 items-center justify-center rounded-full")}
                  >
                    <Play className="ml-0.5 size-4 fill-current" />
                  </span>
                  Watch Summit Glimpse
                </VideoDialog>
                <Link href={SUMMIT_PAGE} className={cn(homeUi.secondaryButton, "w-full sm:w-auto")}>
                  About the Summit
                  <ArrowRight aria-hidden="true" className={homeUi.buttonArrow} />
                </Link>
                {showVideo && (
                  <Link href={`${SUMMIT_PAGE}#declaration-video`} className={cn(homeUi.secondaryButton, "w-full")}>
                    <Speech aria-hidden="true" className="size-5 shrink-0" />
                    Watch Declaration in Sign Language
                  </Link>
                )}
              </div>
              <p className={cn(homeUi.muted, "mt-3 text-center text-sm md:text-left")}>
                The summit glimpse includes subtitles and sign language.
              </p>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  )
}
