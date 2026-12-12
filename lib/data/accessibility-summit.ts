// Standalone public content. This event is intentionally independent of the CMS.
import {
  NAS_2026_CLOSING_VIDEO_URL,
  NAS_2026_VIDEO_POSTER,
  POKHARA_DECLARATION_URL,
} from "@/lib/types/homepage-settings"

export type AccessibilityFeature =
  | "sign-language"
  | "captions"
  | "audio-description"
  | "wheelchair-accessible"
  | "sensory-friendly"

export interface SummitScheduleSession {
  id: string
  time: string
  startTime: string
  endTime: string
  title: string
  description: string
  speaker?: string
  speakerRole?: string
  track: string
  room: string
  accessibilityFeatures: AccessibilityFeature[]
}

export interface SummitScheduleDay {
  dayNumber: number
  date: string
  dateLabel: string
  fullDate: string
  theme: string
  sessions: SummitScheduleSession[]
}

export interface DeclarationAgendaItem {
  number: string
  title: string
  nepaliTitle: string
  summary: string
}

export interface SummitStat {
  value: string
  label: string
  tone: "sky" | "sunny" | "mint" | "lavender"
}

// Schedule data placeholder — will be populated when provided by organizer
export const summitSchedule: SummitScheduleDay[] = []

export const pokharaDeclaration = {
  title: "Pokhara Declaration 2026",
  nepaliTitle: "पोखरा घोषणापत्र — २०२६",
  issuedDate: "1 December 2026",
  issuedLocation: "Pokhara, Gandaki Province, Nepal",
  pdfUrl: POKHARA_DECLARATION_URL,
  summary:
    "Adopted collectively by persons with disabilities, representative organizations, government officials, academics, technology experts, development partners, private sector leaders, and civil society at the Nepal Accessibility Summit 2026. The declaration sets out 10 guiding principles and a 10-point national action agenda to translate constitutional and UN CRPD commitments into everyday accessibility across Nepal.",
  guidingPrinciples: [
    "Universal Design for Accessibility",
    "Universal Health Coverage",
    "Equity",
    "Inclusion",
    "Human Diversity & Dignity",
    "Social Justice",
    "Meaningful Participation",
    "Accessibility",
    "Person-Centered Approach",
    "Reasonable Accommodation",
  ],
  actionAgenda: [
    {
      number: "01",
      title: "Policy Formulation & Implementation",
      nepaliTitle: "नीति निर्माण तथा कार्यान्वयन",
      summary:
        "Amend and enforce the Rights of Persons with Disabilities Act 2074 with clear universal design and digital access provisions, ratify the Marrakesh Treaty, revive the Inclusive Education Policy 2073, embed accessibility in public procurement, and protect the 2069 Accessibility Guidelines.",
    },
    {
      number: "02",
      title: "Disability-Responsive Budgeting & Resources",
      nepaliTitle: "अपाङ्गता उत्तरदायी बजेट तथा स्रोत व्यवस्थापन",
      summary:
        "Establish disability-responsive budget codes across federal, provincial, and local governments with equitable allocation and participatory social audits.",
    },
    {
      number: "03",
      title: "Inclusive Education, Sports & Recreation",
      nepaliTitle: "समावेशी तथा पहुँचयुक्त शिक्षा, खेलकुद र मनोरञ्जन",
      summary:
        "Ensure free, accessible, non-discriminatory education from early childhood through higher learning, Personal Assistance Services, standardized Nepali Sign Language, accessible digital learning, flexible assessments, and equal para-sports opportunities.",
    },
    {
      number: "04",
      title: "Accessible Infrastructure, Transport, Urbanization & Disaster Resilience",
      nepaliTitle: "पहुँचयुक्त भौतिक संरचना, यातायात, सहरीकरण, विपद् व्यवस्थापन र जलवायु तथा पर्यटन",
      summary:
        "Mandate universal design and accessibility audits for public buildings, roads, transport, and tourism; enforce compliance during building permits; expand assistive technology; and guarantee inclusive early warning, relief, and reconstruction.",
    },
    {
      number: "05",
      title: "Accessible Communication & Digital Services",
      nepaliTitle: "पहुँचयुक्त सञ्चार तथा डिजिटल सेवा",
      summary:
        "Align government and public websites, apps, e-governance, and digital payments with WCAG 2.2 AA; invest in Nepali text-to-speech, AI, and screen readers; and expand sign language, Braille, captions, easy-read, and accessible banking.",
    },
    {
      number: "06",
      title: "Participation & Representation",
      nepaliTitle: "सहभागिता एवं प्रतिनिधित्व",
      summary:
        "Uphold “Nothing About Us Without Us” across policymaking and monitoring, make youth and child networks inclusive, designate trained focal persons, ensure accessible elections, and replace substituted with Supported Decision-Making.",
    },
    {
      number: "07",
      title: "Accessible Health Services",
      nepaliTitle: "पहुँचयुक्त स्वास्थ्य सेवा",
      summary:
        "Make hospitals, health posts, clinics, and sexual/reproductive health services accessible; include physiotherapy, therapy, assistive devices, and rehabilitation in health insurance; and protect autonomy and informed consent.",
    },
    {
      number: "08",
      title: "Disability Awareness & Everyday Practice",
      nepaliTitle: "अपाङ्गता सचेतना तथा अभ्यास",
      summary:
        "Replace charity-based views with a human-rights approach through regular awareness initiatives across schools, government agencies, private sector, communities, and media.",
    },
    {
      number: "09",
      title: "Access to Justice",
      nepaliTitle: "न्यायमा पहुँच",
      summary:
        "Provide sign language interpreters, Braille, and procedural accommodations across policing and courts, uphold equal legal capacity, and ensure accessible reporting, free legal aid, safe shelter, and remedies for rights violations.",
    },
    {
      number: "10",
      title: "Accessible Employment & Self-Employment",
      nepaliTitle: "पहुँचयुक्त रोजगार तथा स्वरोजगार प्रणाली",
      summary:
        "Ensure barrier-free recruitment, workplace accommodations, flexible hours, accessible vocational training, concessional credit, digital livelihood opportunities, and supported employment for women, youth, and persons needing ongoing support.",
    },
  ] satisfies DeclarationAgendaItem[],
}

export const accessibilitySummit = {
  id: "standalone-accessibility-summit-2026",
  title: "Nepal Accessibility Summit 2026",
  slug: "nepal-accessibility-summit-2026",
  short_description: "Accessible Nepal: inclusive education, health, social protection & urban futures.",
  event_date: "2026-11-30",
  event_end_date: "2026-12-01",
  event_time: "09:00 AM (Nepal time)",
  location: "Pokhara, Nepal",
  venue_name: "Hotel Pauwa, Lakeside Street No.1",
  image: "/events/accessibility-summit/poster.jpg",
  banner_url: "/events/accessibility-summit/poster.jpg",
  inner_poster: "/events/accessibility-summit/inner-poster.jpeg",
  thankYouPoster: "/home/summit/nas-2026-thank-you.jpg",
  glimpseVideo: {
    url: NAS_2026_CLOSING_VIDEO_URL,
    poster: NAS_2026_VIDEO_POSTER,
    title: "Watch Summit Glimpse",
    description: "Nepal Accessibility Summit 2026 closing highlights, with subtitles and Nepali Sign Language",
  },
  /** Populate with the Google Drive / Facebook photo album URL once available. */
  photosUrl: "",
  stats: [
    { value: "500+", label: "Participants", tone: "sky" },
    { value: "60+", label: "Districts", tone: "sunny" },
    { value: "7", label: "Provinces", tone: "mint" },
    { value: "10", label: "Countries", tone: "lavender" },
  ] satisfies SummitStat[],
  declaration: pokharaDeclaration,
  category: "conference" as const,
  is_free: false,
  facebookUrl: "https://www.facebook.com/share/19b3vkYJoN/",
  email: "nepalaccessibilitysummit@gmail.com",
  venueMapUrl: "https://maps.google.com/?q=Hotel+Pauwa+Lakeside+Pokhara",
  schedule: summitSchedule,
}
