import {
  documentUrl,
  normalizeDeclarationBackground,
  normalizeDeclarationFormats,
  SUMMIT_SLUG,
  type DeclarationFormats,
} from "./event-declaration"
import {
  NAS_2026_FULL_HIGHLIGHT_VIDEO_POSTER,
  NAS_2026_FULL_HIGHLIGHT_VIDEO_URL,
} from "./homepage-settings"

export type VisibilityMode = "auto" | "show" | "hide"
export type HeroLayoutMode = "overlay" | "editorial_poster"
export type StatTone = "sky" | "sunny" | "mint" | "lavender"

export interface EventStatItem {
  value: string
  label: string
  tone: StatTone
}

export interface EventActionAgendaItem {
  number: string
  title: string
  nepaliTitle?: string
  summary: string
}

export interface EventGlimpseVideo {
  enabled: boolean
  url: string
  poster: string
  badge?: string
  dialog_title: string
  dialog_description: string
  card_title: string
  card_description: string
}

export interface EventPageConfig {
  // Layout & visibility controls
  hero_layout: HeroLayoutMode
  show_hero_overlay_text: boolean
  eyebrow: string
  show_quick_nav: boolean
  show_pricing_sidebar: VisibilityMode
  show_payment_qr: VisibilityMode
  show_gallery_section: boolean
  show_venue_map: boolean
  show_partners: boolean

  // Optional external CTA (e.g., Facebook event link)
  external_link: {
    enabled: boolean
    label: string
    url: string
  }

  // Registration button source (built-in form builder vs external form URL)
  registration_cta: {
    mode: "builtin" | "external"
    label: string
    external_url: string
  }

  // Impact stats strip
  stats: {
    enabled: boolean
    items: EventStatItem[]
  }

  // Core pillars / themes card beside About
  core_pillars: {
    enabled: boolean
    eyebrow: string
    title: string
    items: string[]
  }

  // Outcome document / declaration & action agenda
  declaration: {
    enabled: boolean
    show_sign_language: boolean
    badge_text: string
    title: string
    nepali_title: string
    summary: string
    pdf_url: string
    download_filename: string
    background_url: string | null
    hide_background: boolean
    formats: DeclarationFormats
    nepali_formats: DeclarationFormats
    principles_eyebrow: string
    principles_title: string
    guiding_principles: string[]
    agenda_eyebrow: string
    agenda_title: string
    agenda_subtitle: string
    action_agenda: EventActionAgendaItem[]
  }

  // Glimpses, video, flyer & external photo album
  glimpses: {
    enabled: boolean
    eyebrow: string
    title: string
    subtitle: string
    featured_video: EventGlimpseVideo
    video: EventGlimpseVideo
    flyer: {
      enabled: boolean
      image_url: string
      alt_text: string
      card_title: string
      card_description: string
    }
    photos_card: {
      enabled: boolean
      title: string
      description_ready: string
      description_coming_soon: string
      url: string
      button_label: string
    }
  }
}

export const EVENT_PAGE_CONFIG_KEY_PREFIX = "event_page_config:"

export const SUMMIT_FEATURED_VIDEO_DEFAULT: EventGlimpseVideo = {
  enabled: true,
  url: NAS_2026_FULL_HIGHLIGHT_VIDEO_URL,
  poster: NAS_2026_FULL_HIGHLIGHT_VIDEO_POSTER,
  badge: "Full Highlight · 9 min · SLI & Subtitles",
  dialog_title: "Watch Full Summit Highlight",
  dialog_description:
    "Nepal Accessibility Summit 2026 full highlight film (9 min 38 sec), with subtitles and Nepali Sign Language interpretation",
  card_title: "Full Summit Highlight Film",
  card_description:
    "Experience the full two-day Nepal Accessibility Summit 2026 in Pokhara — keynotes, panels, accessibility showcases, and community voices. Includes English subtitles and Nepali Sign Language interpretation.",
}

export const DEFAULT_EVENT_PAGE_CONFIG: EventPageConfig = {
  hero_layout: "overlay",
  show_hero_overlay_text: true,
  eyebrow: "",
  show_quick_nav: false,
  show_pricing_sidebar: "auto",
  show_payment_qr: "auto",
  show_gallery_section: true,
  show_venue_map: true,
  show_partners: true,
  external_link: {
    enabled: false,
    label: "",
    url: "",
  },
  registration_cta: {
    mode: "builtin",
    label: "Register Now",
    external_url: "",
  },
  stats: {
    enabled: false,
    items: [],
  },
  core_pillars: {
    enabled: false,
    eyebrow: "Core Pillars",
    title: "What we explored",
    items: [],
  },
  declaration: {
    enabled: false,
    show_sign_language: true,
    badge_text: "",
    title: "",
    nepali_title: "",
    summary: "",
    pdf_url: "",
    download_filename: "Declaration.pdf",
    background_url: null,
    hide_background: false,
    formats: normalizeDeclarationFormats(),
    nepali_formats: normalizeDeclarationFormats(),
    principles_eyebrow: "Guiding Principles",
    principles_title: "Key principles grounding our commitment",
    guiding_principles: [],
    agenda_eyebrow: "Action Agenda",
    agenda_title: "Key Commitments & Action Plan",
    agenda_subtitle: "",
    action_agenda: [],
  },
  glimpses: {
    enabled: false,
    eyebrow: "Glimpses & Highlights",
    title: "Relive the Event",
    subtitle: "",
    featured_video: {
      enabled: false,
      url: "",
      poster: "",
      badge: "",
      dialog_title: "Watch Full Highlight",
      dialog_description: "",
      card_title: "Full Event Highlight",
      card_description: "",
    },
    video: {
      enabled: false,
      url: "",
      poster: "",
      badge: "",
      dialog_title: "Watch Highlights",
      dialog_description: "",
      card_title: "Event Highlights",
      card_description: "",
    },
    flyer: {
      enabled: false,
      image_url: "",
      alt_text: "Event thank-you flyer",
      card_title: "With Gratitude",
      card_description: "",
    },
    photos_card: {
      enabled: false,
      title: "All Event Photos",
      description_ready: "Browse and download high-resolution photographs from the event.",
      description_coming_soon: "We’ll share the full photo album here when it’s ready.",
      url: "",
      button_label: "Open Photo Album",
    },
  },
}

export function mergeEventPageConfig(raw: unknown, slug?: string): EventPageConfig {
  const defaultFeaturedVideo =
    slug === SUMMIT_SLUG
      ? SUMMIT_FEATURED_VIDEO_DEFAULT
      : DEFAULT_EVENT_PAGE_CONFIG.glimpses.featured_video
  if (!raw || typeof raw !== "object") {
    const fallback = structuredClone(DEFAULT_EVENT_PAGE_CONFIG)
    fallback.glimpses.featured_video = { ...defaultFeaturedVideo }
    return fallback
  }
  const r = raw as Partial<EventPageConfig>
  return {
    ...DEFAULT_EVENT_PAGE_CONFIG,
    ...r,
    external_link: {
      ...DEFAULT_EVENT_PAGE_CONFIG.external_link,
      ...(r.external_link || {}),
    },
    registration_cta: {
      ...DEFAULT_EVENT_PAGE_CONFIG.registration_cta,
      ...(r.registration_cta || {}),
    },
    stats: {
      ...DEFAULT_EVENT_PAGE_CONFIG.stats,
      ...(r.stats || {}),
      items: Array.isArray(r.stats?.items) ? r.stats.items : [],
    },
    core_pillars: {
      ...DEFAULT_EVENT_PAGE_CONFIG.core_pillars,
      ...(r.core_pillars || {}),
      items: Array.isArray(r.core_pillars?.items) ? r.core_pillars.items : [],
    },
    declaration: {
      ...DEFAULT_EVENT_PAGE_CONFIG.declaration,
      ...(r.declaration || {}),
      show_sign_language: r.declaration?.show_sign_language !== false,
      pdf_url: documentUrl(r.declaration?.pdf_url),
      hide_background: r.declaration?.hide_background === true,
      background_url: normalizeDeclarationBackground(r.declaration?.background_url),
      formats: normalizeDeclarationFormats(r.declaration?.formats),
      nepali_formats: normalizeDeclarationFormats(r.declaration?.nepali_formats),
      guiding_principles: Array.isArray(r.declaration?.guiding_principles)
        ? r.declaration.guiding_principles
        : [],
      action_agenda: Array.isArray(r.declaration?.action_agenda)
        ? r.declaration.action_agenda
        : [],
    },
    glimpses: {
      ...DEFAULT_EVENT_PAGE_CONFIG.glimpses,
      ...(r.glimpses || {}),
      featured_video: {
        ...defaultFeaturedVideo,
        ...(r.glimpses?.featured_video || {}),
      },
      video: {
        ...DEFAULT_EVENT_PAGE_CONFIG.glimpses.video,
        ...(r.glimpses?.video || {}),
      },
      flyer: {
        ...DEFAULT_EVENT_PAGE_CONFIG.glimpses.flyer,
        ...(r.glimpses?.flyer || {}),
      },
      photos_card: {
        ...DEFAULT_EVENT_PAGE_CONFIG.glimpses.photos_card,
        ...(r.glimpses?.photos_card || {}),
      },
    },
  }
}
