import { Suspense } from "react"
import type { Metadata } from "next"
import artHero from "@/public/home/hero/art_banner.jpeg"
import podcastBanner from "@/public/podcast_banner.jpeg"
import inclusionAtHomeImage from "@/public/home/hero/inclusion-begins-at-home.jpg"
import { SecretKeyListener } from "@/components/homepage/secret-key-listener"
import { HeroCarouselClassic } from "@/components/homepage/hero-carousel-classic"
import type { HeroSlide } from "@/components/homepage/hero-carousel-classic"
import {
  OurStorySection,
  MissionVisionSection,
  ProgramsSection,
  PodcastSection,
  TestimonialsSection,
  ContactSection,
  GlobalEnhancements,
} from "@/components/homepage/homepage-sections"
import {
  getHomepageStory,
  getHomepageWhatWeDo,
  getHomepageHeroCarousel,
  getHomepageTestimonials,
  getHomepageSEO,
  getHomepagePartnersConfig,
} from "@/lib/data/homepage-settings"
import { getArtsContent, getHomepageArtworks } from "@/lib/data/artworks"
import { HomeArtFeature } from "@/components/arts/home-art-feature"
import { CommunitySection } from "@/components/facebook-posts/community-section"
import { getHomepageFacebookPosts } from "@/lib/data/facebook-posts"
import { PartnersDisplay, PartnersDisplaySkeleton } from "@/components/shared/partners-display"
import { GlobalPartnersDisplay, GlobalPartnersDisplaySkeleton } from "@/components/shared/global-partners-display"
import { SummitThankYouSection } from "@/components/homepage/summit-thank-you-section"
import { showSummitVideoLink } from "@/lib/data/event-page-config"
import { getPageMetadata } from "@/lib/seo/page-metadata"

// Homepage content comes from the shared CMS. Always render it from the
// current database value so admin updates appear on both localhost and live.
export const dynamic = "force-dynamic"

/* ──────────────────  METADATA  ────────────────── */

export async function generateMetadata(): Promise<Metadata> {
  return getPageMetadata("/")
}

/* ──────────────────  PAGE  ────────────────── */

export default async function HomePage() {
  // Fetch CMS data for homepage
  const [storySettings, whatWeDoSettings, heroCarouselSettings, testimonialsSettings, homeArtworks, communityPosts, showVideo, partnersConfig] = await Promise.all([
    getHomepageStory(),
    getHomepageWhatWeDo(),
    getHomepageHeroCarousel(),
    getHomepageTestimonials(),
    getHomepageArtworks(),
    getHomepageFacebookPosts(),
    showSummitVideoLink(),
    getHomepagePartnersConfig(),
  ])
  const artsContent = homeArtworks.length ? await getArtsContent() : null

  // Convert hero carousel settings to slides format
  // Normalize CMS image paths: fix Windows backslashes and ensure leading
  // slash so next/image never crashes on values like "home\hero\img.jpg".
  const normalizeSlideImage = (src: string, fallback: string) => {
    if (!src || typeof src !== "string") return fallback
    const trimmed = src.trim()
    // Replace only the superseded CMS uploads; future admin uploads remain authoritative.
    if (trimmed === "https://tqljblbdfhjfqnegjobi.supabase.co/storage/v1/object/public/hero-images/homepage-hero/hero-slide-2_2026-09-17_05-05-14_ev8e62b8.jpg") return inclusionAtHomeImage.src
    if (trimmed === "https://tqljblbdfhjfqnegjobi.supabase.co/storage/v1/object/public/hero-images/homepage-hero/hero-slide-4_2026-09-16_15-29-11_aarw2dxz.png") return podcastBanner.src
    if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("data:")) return trimmed
    const forward = trimmed.replace(/\\/g, "/")
    const withSlash = forward.startsWith("/") ? forward : `/${forward}`
    // Resolve both saved filenames to the current asset; its content hash prevents stale caches.
    if (["/home/hero/inclusion-begins-at-home.jpg", "/home/hero/inclusion-begins-at-home-v2.jpg"].includes(withSlash.split("?")[0])) {
      return inclusionAtHomeImage.src
    }
    if (["/podcast_banner.jpeg", "/podcast_banner.png", "/home/podcast/deessa-podcast-studio.png"].includes(withSlash.split("?")[0])) {
      return podcastBanner.src
    }
    return withSlash
  }

  const heroSlides: HeroSlide[] = heroCarouselSettings.slides
    .filter(slide => slide.visible)
    .sort((a, b) => a.order - b.order)
    .map((slide) => ({
      id: slide.id,
      image: slide.id === "slide-1" && ["/home/hero/real-voices-young-speaker.jpg", "/home/hero/art_banner.jpeg"].includes(slide.image.replace(/\\/g, "/")) ? artHero.src : normalizeSlideImage(slide.image, artHero.src),
      mobileImage: slide.mobileImage ? normalizeSlideImage(slide.mobileImage, slide.mobileImage) : undefined,
      title: slide.id === "slide-1" && slide.title === "Understanding Begins with Lived Experience" ? "Every child deserves space to thrive" : slide.title,
      subtitle: slide.id === "slide-1" && slide.title === "Understanding Begins with Lived Experience" ? "Through creativity, learning, and everyday moments of connection, deessa helps build a world where every child feels understood, included, and free to explore their potential." : slide.subtitle,
      cta: slide.cta,
      ctaHref: slide.ctaHref,
      ctaVariant: slide.ctaVariant,
      extraCta: slide.extraCta,
      extraCtaHref: slide.extraCtaHref,
      videoCta: slide.videoCta,
      videoUrl: slide.videoUrl,
    }))

  return (
    <SecretKeyListener>
      {/* The accessibility launcher is mounted once for every public page in
          app/(public)/layout.tsx — see components/accessibility. */}

      {/* 1. HERO BANNER CAROUSEL - CMS POWERED
           Classic dark banner design (client's choice). The light editorial
           hero stays available in components/homepage/hero-carousel.tsx — see
           docs/in-progress/homepage-hero-classic/README.md to switch back. */}
      <HeroCarouselClassic
        slides={heroSlides}
        interval={heroCarouselSettings.interval}
      />

      {/* 2. NEPAL ACCESSIBILITY SUMMIT 2026 — thank-you poster + closing video */}
      <SummitThankYouSection showVideo={showVideo} />

      {/* 3. EVENT PARTNERS (shown below hero when mode === "event") */}
      {partnersConfig.mode === "event" && partnersConfig.eventId && (
        <Suspense fallback={<PartnersDisplaySkeleton />}>
          <PartnersDisplay contextType="event" contextId={partnersConfig.eventId} />
        </Suspense>
      )}

      {/* 3. OUR STORY - CMS POWERED */}
      <OurStorySection story={storySettings} />

      {/* 4. MISSION, VISION, OBJECTIVES */}
      <MissionVisionSection />

      {/* 5. WHAT WE DO - CMS POWERED */}
      <ProgramsSection whatWeDo={whatWeDoSettings} />

      {/* 6. ART FEATURE - CMS artwork highlights and the art activity feature */}
      <HomeArtFeature artworks={homeArtworks} content={artsContent?.home} />

      {/* 7. PODCAST FEATURE */}
      <PodcastSection />

      {/* 8. TESTIMONIALS - CMS POWERED */}
      <TestimonialsSection testimonials={testimonialsSettings} />

      {/* 9. GLOBAL PARTNERS (shown below Global Voices testimonials when mode === "global") */}
      {partnersConfig.mode === "global" && (
        <Suspense fallback={<GlobalPartnersDisplaySkeleton />}>
          <GlobalPartnersDisplay />
        </Suspense>
      )}

      <CommunitySection posts={communityPosts} />

      {/* 9. CONTACT / VISIT OFFICE */}
      <ContactSection />

      {/* GLOBAL ENHANCEMENTS */}
      <GlobalEnhancements />
    </SecretKeyListener>
  )
}
