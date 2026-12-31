/**
 * Homepage Settings Data Loaders
 * 
 * These functions safely fetch homepage content from the CMS with fallbacks.
 * They follow the same pattern as existing getHomeHeroSettings() in site-settings.ts
 * 
 * IMPORTANT: All functions include fallbacks to prevent breaking the site if DB is unavailable
 * 
 * @module lib/data/homepage-settings
 */

"use server"

import { createServiceRoleClient } from "@/lib/supabase/service"
import type {
  HomepageStatsSettings,
  HomepageStorySettings,
  HomepageWhatWeDoSettings,
  HomepageProgramsSettings,
  HomepageHeroCTAsSettings,
  HomepageCTACardsSettings,
  HomepageBannersSettings,
  HomepageMarqueeSettings,
  HomepageSEOSettings,
  HomepageFlags,
  HomepageTrustIndicators,
  HomepageFeaturedStoriesRules,
  HomepageHeroCarouselSettings,
  HomepageTestimonialsSettings,
  HomepageTimelineSettings,
  HomepagePartnersConfig,
} from "@/lib/types/homepage-settings"
import {
  HOMEPAGE_SETTINGS_KEYS,
  DEFAULT_HOMEPAGE_STATS,
  DEFAULT_HOMEPAGE_STORY,
  DEFAULT_WHAT_WE_DO,
  DEFAULT_HOMEPAGE_FLAGS,
  DEFAULT_TRUST_INDICATORS,
  DEFAULT_FEATURED_STORIES_RULES,
  DEFAULT_HERO_CAROUSEL,
  DEFAULT_TESTIMONIALS,
  DEFAULT_TIMELINE,
  DEFAULT_HOMEPAGE_PARTNERS_CONFIG,
  NAS_2026_CLOSING_VIDEO_URL,
  POKHARA_DECLARATION_CTA,
  POKHARA_DECLARATION_URL,
} from "@/lib/types/homepage-settings"

// ============================================================================
// HELPER FUNCTION - Generic settings loader with fallback
// ============================================================================

async function getHomepageSetting<T>(key: string, defaultValue: T): Promise<T> {
  try {
    // Homepage settings are public content, but the site_settings table may be
    // protected by RLS for anonymous visitors. Read it on the server with the
    // service client so a logged-out homepage never falls back to stale
    // hard-coded content while the admin correctly shows the database value.
    const supabase = createServiceRoleClient()
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", key)
      // Homepage CMS entries are optional during setup. `maybeSingle()` returns
      // null for a missing row, allowing the default content below to render.
      .maybeSingle()

    if (error) {
      if (process.env.NODE_ENV === "development") {
        console.warn(`[homepage settings] Falling back for ${key}:`, error)
      }
      return defaultValue
    }

    if (!data || !data.value) {
      if (process.env.NODE_ENV === "development") {
        console.warn(`[homepage settings] Falling back for ${key}: no data`)
      }
      return defaultValue
    }

    // Merge with defaults to ensure all fields exist
    return {
      ...defaultValue,
      ...data.value,
    } as T
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn(`[homepage settings] Falling back for ${key}:`, error)
    }
    return defaultValue
  }
}

// ============================================================================
// HOMEPAGE STATS
// ============================================================================

/**
 * Get homepage stats with fallback to hard-coded defaults
 * This will eventually replace the stats1/stats2 arrays in ImpactClientPage.tsx
 */
export async function getHomepageStats(): Promise<HomepageStatsSettings> {
  return getHomepageSetting<HomepageStatsSettings>(
    HOMEPAGE_SETTINGS_KEYS.STATS,
    DEFAULT_HOMEPAGE_STATS
  )
}

// ============================================================================
// HOMEPAGE STORY SECTION
// ============================================================================

/**
 * Get homepage "How deessa Started" story section with fallback
 */
export async function getHomepageStory(): Promise<HomepageStorySettings> {
  const settings = await getHomepageSetting<HomepageStorySettings>(
    HOMEPAGE_SETTINGS_KEYS.STORY,
    DEFAULT_HOMEPAGE_STORY
  )
  return {
    ...settings,
    paragraphs: settings.paragraphs.map((paragraph) =>
      paragraph
        .replace("two little girls — our twin daughters", "two little girls, our twin daughters")
        .replace('their story — "Dee"', 'their story: "Dee"')
    ),
  }
}

// ============================================================================
// HOMEPAGE WHAT WE DO / CORE PILLARS
// ============================================================================

/**
 * Get homepage "What We Do" core pillars section with fallback
 */
export async function getHomepageWhatWeDo(): Promise<HomepageWhatWeDoSettings> {
  const settings = await getHomepageSetting<HomepageWhatWeDoSettings>(
    HOMEPAGE_SETTINGS_KEYS.WHAT_WE_DO,
    DEFAULT_WHAT_WE_DO
  )
  return {
    ...settings,
    title: settings.title.replace(
      "We turn understanding into action — for children, families, and communities.",
      "We turn understanding into action for children, families, and communities."
    ),
    pillars: settings.pillars.map((pillar) => ({
      ...pillar,
      description: pillar.description.replace(
        "child's rights — so inclusion",
        "child's rights, so inclusion"
      ),
    })),
  }
}

// ============================================================================
// HOMEPAGE PROGRAMS
// ============================================================================

/**
 * Get homepage program blocks with fallback
 * This will eventually replace the programs array in ImpactClientPage.tsx
 */
export async function getHomepagePrograms(): Promise<HomepageProgramsSettings> {
  const defaultPrograms: HomepageProgramsSettings = {
    programs: [
      {
        id: "education",
        badge: "📚 Education",
        headline: "Building Classrooms, Building Futures",
        body: "Since 2022, deessa Foundation has constructed and renovated 50+ schools across remote Himalayan and Terai communities, ensuring every child has a safe space to learn, grow, and dream. Our education initiatives combine infrastructure with holistic teacher training programs.",
        bullets: [
          "50+ schools built & renovated from Humla to Dang",
          "500+ teachers trained in child-centered pedagogy",
          "3,000+ scholarships awarded to marginalized students",
        ],
        stat: "3,000+",
        statLabel: "students supported",
        imageSrc: "/StoriesSectionImage.png",
        imageAlt: "Education in Nepal",
        link: "/whatwedo?category=education",
        linkText: "Read Education Stories →",
        order: 1,
        reversed: false,
        featured: true,
      },
      {
        id: "healthcare",
        badge: "🏥 Healthcare",
        headline: "Bringing Medicine to the Mountains",
        body: "200+ free health camps have reached villages where the nearest hospital is a full day's walk away. Our mobile health units carry everything from basic diagnostics to maternal care, meeting communities where they are, not where is convenient.",
        bullets: [
          "200+ free health camps across 25 districts",
          "Maternal & child health care for 5,000+ women",
          "Eye care, dental, and general checkups provided free",
        ],
        stat: "200+",
        statLabel: "health camps conducted",
        imageSrc: "/missionVisionObjectives.png",
        imageAlt: "Healthcare for mountain communities",
        link: "/whatwedo?category=health",
        linkText: "See Health Impact Stories →",
        order: 2,
        reversed: true,
        featured: true,
      },
      {
        id: "empowerment",
        badge: "👩 Women Empowerment",
        headline: "Women Who Lead",
        body: "When women rise, communities transform. Our women's empowerment programs provide vocational training, microfinance access, and leadership workshops, creating 500+ self-sufficient entrepreneurs and community advocates across Nepal's remotest corners.",
        bullets: [
          "500+ women trained in vocational skills",
          "Microfinance access for rural women entrepreneurs",
          "Leadership programs promoting women in governance",
        ],
        stat: "500+",
        statLabel: "women empowered",
        imageSrc: "/JoinTheMovement.png",
        imageAlt: "Women leadership in Nepal",
        link: "/whatwedo?category=empowerment",
        linkText: "See Women's Stories →",
        order: 3,
        reversed: false,
        featured: true,
      },
    ],
  }

  const settings = await getHomepageSetting<HomepageProgramsSettings>(
    HOMEPAGE_SETTINGS_KEYS.PROGRAMS,
    defaultPrograms
  )
  return {
    ...settings,
    programs: settings.programs.map((program) => ({
      ...program,
      body: program.body
        .replace("communities — ensuring", "communities, ensuring")
        .replace("maternal care — meeting", "maternal care, meeting")
        .replace("leadership workshops — creating", "leadership workshops, creating"),
    })),
  }
}

// ============================================================================
// HOMEPAGE HERO CTAs
// ============================================================================

/**
 * Get homepage hero call-to-action buttons
 */
export async function getHomepageHeroCTAs(): Promise<HomepageHeroCTAsSettings> {
  const defaultCTAs: HomepageHeroCTAsSettings = {
    ctas: [
      {
        id: "donate",
        label: "Donate Now",
        url: "/donate",
        variant: "primary",
        icon: "heart",
        order: 1,
        visible: true,
      },
      {
        id: "learn-more",
        label: "Our Impact",
        url: "/impact",
        variant: "secondary",
        icon: "arrow-right",
        order: 2,
        visible: true,
      },
    ],
  }

  return getHomepageSetting<HomepageHeroCTAsSettings>(
    HOMEPAGE_SETTINGS_KEYS.HERO_CTAS,
    defaultCTAs
  )
}

// ============================================================================
// HOMEPAGE CTA CARDS
// ============================================================================

/**
 * Get homepage CTA cards (Get Involved section)
 */
export async function getHomepageCTACards(): Promise<HomepageCTACardsSettings> {
  const defaultCards: HomepageCTACardsSettings = {
    cards: [
      {
        id: "donate",
        title: "Make a Donation",
        description: "Your contribution directly funds education, healthcare, and community development programs across Nepal.",
        icon: "heart",
        ctaLabel: "Donate Now",
        ctaUrl: "/donate",
        color: "orange",
        order: 1,
        visible: true,
      },
      {
        id: "volunteer",
        title: "Volunteer With Us",
        description: "Join our team on the ground and make a hands-on difference in the lives of communities we serve.",
        icon: "users",
        ctaLabel: "Get Involved",
        ctaUrl: "/get-involved",
        color: "teal",
        order: 2,
        visible: true,
      },
      {
        id: "partner",
        title: "Become a Partner",
        description: "Collaborate with us to amplify impact through corporate partnerships and institutional support.",
        icon: "handshake",
        ctaLabel: "Partner With Us",
        ctaUrl: "/contact",
        color: "white",
        order: 3,
        visible: true,
      },
    ],
  }

  return getHomepageSetting<HomepageCTACardsSettings>(
    HOMEPAGE_SETTINGS_KEYS.CTA_CARDS,
    defaultCards
  )
}

// ============================================================================
// HOMEPAGE BANNERS
// ============================================================================

/**
 * Get homepage brush stroke / quote banners
 */
export async function getHomepageBanners(): Promise<HomepageBannersSettings> {
  const defaultBanners: HomepageBannersSettings = {
    banners: [
      {
        id: "education-quote",
        type: "brush-quote",
        color: "#8B8DD4",
        headline: "Education is not preparation for life; education is life itself.",
        body: "Every classroom we build, every teacher we train, every scholarship we award; these are not just programs. They are promises kept.",
        ctaLabel: null,
        ctaUrl: null,
        order: 1,
        visible: true,
        animate: true,
        animationDuration: 1.2,
      },
    ],
  }

  const settings = await getHomepageSetting<HomepageBannersSettings>(
    HOMEPAGE_SETTINGS_KEYS.BANNERS,
    defaultBanners
  )
  return {
    ...settings,
    banners: settings.banners.map((banner) => ({
      ...banner,
      body: banner.body?.replace("we award — these are", "we award. These are"),
    })),
  }
}

// ============================================================================
// HOMEPAGE MARQUEE SETTINGS
// ============================================================================

/**
 * Get homepage marquee (partner logos) settings
 */
export async function getHomepageMarqueeSettings(): Promise<HomepageMarqueeSettings> {
  const defaultMarquee: HomepageMarqueeSettings = {
    enabled: true,
    speed: 50,
    pauseOnHover: true,
    repeatOnMobile: true,
    maxLogoHeight: 60,
    spacing: "comfortable",
    grouping: {
      enabled: true,
      groups: [
        { id: "platinum", name: "Platinum Partners", order: 1, visible: true },
        { id: "gold", name: "Gold Sponsors", order: 2, visible: true },
        { id: "community", name: "Community Partners", order: 3, visible: true },
      ],
    },
    spacingPresets: {
      compact: 16,
      comfortable: 32,
      spacious: 48,
    },
  }

  return getHomepageSetting<HomepageMarqueeSettings>(
    HOMEPAGE_SETTINGS_KEYS.MARQUEE,
    defaultMarquee
  )
}

// ============================================================================
// HOMEPAGE SEO
// ============================================================================

/**
 * Get homepage SEO metadata overrides (reads directly from the centralized page_seo store)
 */
export async function getHomepageSEO(): Promise<HomepageSEOSettings> {
  try {
    const { getPageSEO } = await import("@/lib/data/seo-settings")
    const pageSEO = await getPageSEO("/")
    return {
      title: pageSEO.title,
      description: pageSEO.description,
      keywords: pageSEO.keywords || [],
      ogImage: pageSEO.og_image || "/og-image.png",
    }
  } catch {
    return {
      title: "deessa Foundation - Empowering Autistic Children & Families in Nepal",
      description:
        "A non-profit organization dedicated to autism support, neurodiversity acceptance, and inclusive education for autistic children and their families across Nepal.",
      ogImage: "/og-image.png",
      keywords: [
        "Nepal NGO",
        "autism Nepal",
        "autism support Nepal",
        "autistic children Nepal",
        "neurodiversity Nepal",
        "inclusive education",
        "special education Nepal",
        "disability rights Nepal",
        "child development Nepal",
        "deessa Foundation",
      ],
    }
  }
}

// ============================================================================
// HOMEPAGE FLAGS
// ============================================================================

/**
 * Get homepage feature flags and display toggles
 */
export async function getHomepageFlags(): Promise<HomepageFlags> {
  return getHomepageSetting<HomepageFlags>(
    HOMEPAGE_SETTINGS_KEYS.FLAGS,
    DEFAULT_HOMEPAGE_FLAGS
  )
}

// ============================================================================
// HOMEPAGE TRUST INDICATORS
// ============================================================================

/**
 * Get homepage trust indicators and micro-copy
 */
export async function getHomepageTrustIndicators(): Promise<HomepageTrustIndicators> {
  return getHomepageSetting<HomepageTrustIndicators>(
    HOMEPAGE_SETTINGS_KEYS.TRUST_INDICATORS,
    DEFAULT_TRUST_INDICATORS
  )
}

// ============================================================================
// HOMEPAGE FEATURED STORIES RULES
// ============================================================================

/**
 * Get homepage featured stories selection rules
 */
export async function getHomepageFeaturedStoriesRules(): Promise<HomepageFeaturedStoriesRules> {
  return getHomepageSetting<HomepageFeaturedStoriesRules>(
    HOMEPAGE_SETTINGS_KEYS.FEATURED_STORIES_RULES,
    DEFAULT_FEATURED_STORIES_RULES
  )
}

// ============================================================================
// HOMEPAGE HERO CAROUSEL
// ============================================================================

/**
 * Get homepage hero carousel slides
 */
export async function getHomepageHeroCarousel(): Promise<HomepageHeroCarouselSettings> {
  const settings = await getHomepageSetting<HomepageHeroCarouselSettings>(
    HOMEPAGE_SETTINGS_KEYS.HERO_CAROUSEL,
    DEFAULT_HERO_CAROUSEL
  )
  return {
    ...settings,
    slides: settings.slides.map((slide) => {
      // Replace legacy "View Summit Schedule" hero button with the Pokhara Declaration PDF.
      const replaceSchedule = /^\s*view summit schedule\s*$/i.test(slide.extraCta ?? "")
      const nextExtra = replaceSchedule
        ? { extraCta: POKHARA_DECLARATION_CTA, extraCtaHref: POKHARA_DECLARATION_URL }
        : {}
      // Saved slides predate the video fields. Seed the summit slide with the closing video until
      // an admin saves these fields; saving them empty hides the button.
      const seedClosingVideo =
        slide.videoCta === undefined &&
        (slide.id === "slide-1793189315885" || /summit schedule|pokhara declaration/i.test(slide.extraCta ?? ""))
      return {
        ...slide,
        subtitle: slide.subtitle.replace(
          "Real voices, real stories — honest conversations",
          "Real voices, real stories. Honest conversations"
        ),
        ...nextExtra,
        ...(seedClosingVideo ? { videoCta: "Watch Summit Glimpse", videoUrl: NAS_2026_CLOSING_VIDEO_URL } : {}),
      }
    }),
  }
}

// ============================================================================
// HOMEPAGE TESTIMONIALS
// ============================================================================

/**
 * Get homepage testimonials
 */
export async function getHomepageTestimonials(): Promise<HomepageTestimonialsSettings> {
  const settings = await getHomepageSetting<HomepageTestimonialsSettings>(
    HOMEPAGE_SETTINGS_KEYS.TESTIMONIALS,
    DEFAULT_TESTIMONIALS
  )

  // Replace only the original placeholder testimonials (including the User 1,
  // User 2 style records). This makes the new Global Voices section available
  // in production without overwriting administrators' real CMS entries.
  const legacyNames = new Set(['Sita Sharma', 'Ram Bahadur Thapa', 'Maya Gurung'])
  const isPlaceholderName = (name: string) =>
    legacyNames.has(name.trim()) || /^User\s+\d+$/i.test(name.trim())
  const isLegacyPlaceholder =
    settings.testimonials.length > 0 &&
    settings.testimonials.length <= DEFAULT_TESTIMONIALS.testimonials.length &&
    settings.testimonials.every((testimonial) => isPlaceholderName(testimonial.name))

  return isLegacyPlaceholder ? DEFAULT_TESTIMONIALS : settings
}

// ============================================================================
// HOMEPAGE TIMELINE
// ============================================================================

/**
 * Get homepage timeline milestones
 */
export async function getHomepageTimeline(): Promise<HomepageTimelineSettings> {
  return getHomepageSetting<HomepageTimelineSettings>(
    HOMEPAGE_SETTINGS_KEYS.TIMELINE,
    DEFAULT_TIMELINE
  )
}

// ============================================================================
// HOMEPAGE PARTNERS DISPLAY CONFIG (MUTUALLY EXCLUSIVE)
// ============================================================================

/**
 * Get the mutually exclusive homepage partners display configuration.
 * Controls whether the homepage renders Global partners, a selected Event's
 * partners, or hides the partners section entirely.
 */
export async function getHomepagePartnersConfig(): Promise<HomepagePartnersConfig> {
  const raw = await getHomepageSetting<HomepagePartnersConfig>(
    HOMEPAGE_SETTINGS_KEYS.PARTNERS_CONFIG,
    DEFAULT_HOMEPAGE_PARTNERS_CONFIG
  )

  const mode = raw.mode === "hidden" || raw.mode === "global" || raw.mode === "event"
    ? raw.mode
    : DEFAULT_HOMEPAGE_PARTNERS_CONFIG.mode

  return {
    mode,
    eventId: mode === "event" ? (raw.eventId || DEFAULT_HOMEPAGE_PARTNERS_CONFIG.eventId) : raw.eventId || null,
  }
}

// ============================================================================
// CONVENIENCE FUNCTION - Get all homepage settings at once
// ============================================================================

/**
 * Get all homepage settings in a single call
 * Useful for admin UI or when you need multiple settings
 */
export async function getAllHomepageSettings() {
  const [
    heroCarousel,
    stats,
    story,
    whatWeDo,
    programs,
    heroCTAs,
    ctaCards,
    banners,
    marquee,
    seo,
    flags,
    trustIndicators,
    featuredStoriesRules,
    testimonials,
    timeline,
  ] = await Promise.all([
    getHomepageHeroCarousel(),
    getHomepageStats(),
    getHomepageStory(),
    getHomepageWhatWeDo(),
    getHomepagePrograms(),
    getHomepageHeroCTAs(),
    getHomepageCTACards(),
    getHomepageBanners(),
    getHomepageMarqueeSettings(),
    getHomepageSEO(),
    getHomepageFlags(),
    getHomepageTrustIndicators(),
    getHomepageFeaturedStoriesRules(),
    getHomepageTestimonials(),
    getHomepageTimeline(),
  ])

  return {
    heroCarousel,
    stats,
    story,
    whatWeDo,
    programs,
    heroCTAs,
    ctaCards,
    banners,
    marquee,
    seo,
    flags,
    trustIndicators,
    featuredStoriesRules,
    testimonials,
    timeline,
  }
}
