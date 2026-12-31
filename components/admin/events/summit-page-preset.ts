import {
  SUMMIT_FEATURED_VIDEO_DEFAULT,
  SUMMIT_SIGN_LANGUAGE_VIDEO_DEFAULT,
  type EventPageConfig,
} from "@/lib/types/event-page-config"
import { SUMMIT_DECLARATION_SUMMARY } from "@/lib/types/event-declaration"
import { pokharaDeclaration } from "@/lib/data/accessibility-summit"
import {
  NAS_2026_CLOSING_VIDEO_URL,
  NAS_2026_VIDEO_POSTER,
} from "@/lib/types/homepage-settings"

export function buildSummit2026Preset(current: EventPageConfig): EventPageConfig {
  return {
    ...current,
    hero_layout: "editorial_poster",
    show_hero_overlay_text: false,
    eyebrow: "Post-Summit Highlights & Outcomes",
    show_quick_nav: true,
    show_pricing_sidebar: "auto",
    show_payment_qr: "auto",
    show_gallery_section: true,
    show_venue_map: true,
    show_partners: true,
    external_link: {
      enabled: true,
      label: "Explore on Facebook",
      url: "https://www.facebook.com/share/19b3vkYJoN/",
    },
    stats: {
      enabled: true,
      items: [
        { value: "500+", label: "Participants", tone: "sky" },
        { value: "60+", label: "Districts", tone: "sunny" },
        { value: "7", label: "Provinces", tone: "mint" },
        { value: "10", label: "Countries", tone: "lavender" },
      ],
    },
    core_pillars: {
      enabled: true,
      eyebrow: "Core Pillars",
      title: "What we explored",
      items: [
        "Inclusive education",
        "Accessible health services",
        "Social protection",
        "Urban futures",
      ],
    },
    declaration: {
      enabled: true,
      show_sign_language: true,
      badge_text: `Official Outcome Document · ${pokharaDeclaration.issuedDate} · Pokhara`,
      title: pokharaDeclaration.title,
      nepali_title: pokharaDeclaration.nepaliTitle,
      summary: SUMMIT_DECLARATION_SUMMARY,
      pdf_url: current.declaration.pdf_url || pokharaDeclaration.pdfUrl,
      download_filename: current.declaration.pdf_url ? current.declaration.download_filename : "Pokhara-Declaration-2026.pdf",
      formats: current.declaration.formats,
      nepali_formats: current.declaration.nepali_formats,
      background_url: current.declaration.background_url,
      hide_background: current.declaration.hide_background,
      principles_eyebrow: "Guiding Principles · मार्गदर्शक सिद्धान्तहरु",
      principles_title: "Ten principles grounding our collective commitment",
      guiding_principles: [...pokharaDeclaration.guidingPrinciples],
      agenda_eyebrow: "मुख्य प्रतिबद्धता तथा आगामी कार्ययोजना",
      agenda_title: "10-Point National Accessibility Agenda",
      agenda_subtitle:
        "These summaries cover all ten commitments in the Pokhara Declaration. The full text is available in the Nepali PDF above.",
      action_agenda: pokharaDeclaration.actionAgenda.map((item) => ({ ...item })),
      sign_language_video: {
        ...SUMMIT_SIGN_LANGUAGE_VIDEO_DEFAULT,
        stream_url:
          current.declaration.sign_language_video.stream_url?.trim() ||
          SUMMIT_SIGN_LANGUAGE_VIDEO_DEFAULT.stream_url,
        poster_url:
          current.declaration.sign_language_video.poster_url?.trim() ||
          SUMMIT_SIGN_LANGUAGE_VIDEO_DEFAULT.poster_url,
        captions_url:
          current.declaration.sign_language_video.captions_url?.trim() ||
          SUMMIT_SIGN_LANGUAGE_VIDEO_DEFAULT.captions_url,
        fallback_url:
          current.declaration.sign_language_video.fallback_url?.trim() ||
          SUMMIT_SIGN_LANGUAGE_VIDEO_DEFAULT.fallback_url,
        chapters: current.declaration.sign_language_video.chapters.length
          ? current.declaration.sign_language_video.chapters.map((c) => ({ ...c }))
          : SUMMIT_SIGN_LANGUAGE_VIDEO_DEFAULT.chapters.map((c) => ({ ...c })),
      },
    },
    glimpses: {
      enabled: true,
      eyebrow: "Glimpses & Highlights",
      title: "Relive the Summit",
      subtitle: "Watch highlights from Pokhara with subtitles and Nepali Sign Language.",
      featured_video: {
        ...SUMMIT_FEATURED_VIDEO_DEFAULT,
        url: current.glimpses.featured_video.url?.trim() || SUMMIT_FEATURED_VIDEO_DEFAULT.url,
        poster:
          current.glimpses.featured_video.poster?.trim() || SUMMIT_FEATURED_VIDEO_DEFAULT.poster,
      },
      video: {
        enabled: true,
        url: NAS_2026_CLOSING_VIDEO_URL,
        poster: NAS_2026_VIDEO_POSTER,
        dialog_title: "Watch Summit Glimpse",
        dialog_description: "Nepal Accessibility Summit 2026 closing highlights, with subtitles and Nepali Sign Language",
        card_title: "Summit Closing Glimpse",
        card_description:
          "Highlights from two inspiring days in Pokhara, featuring voices of participants, speakers, and partners. Includes subtitles and Nepali Sign Language interpretation.",
      },
      flyer: {
        enabled: true,
        image_url: "/home/summit/nas-2026-thank-you.jpg",
        alt_text:
          "Nepal Accessibility Summit 2026 thank-you flyer: Together for an inclusive Nepal — 500+ participants from 60+ districts, 7 provinces and 10 countries.",
        card_title: "With Gratitude",
        card_description:
          "Thank you to every participant, speaker, partner, and volunteer who helped build an accessible and inclusive Nepal.",
      },
      photos_card: {
        enabled: true,
        title: "All Summit Photos",
        description_ready:
          "Browse and download high-resolution photographs from sessions, panels, cultural moments, and community gatherings across both days of the summit.",
        description_coming_soon: "We’ll share the full photo album here when it’s ready.",
        url: "",
        button_label: "Open Photo Album",
      },
    },
  }
}
