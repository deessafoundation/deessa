import { AccessibilitySummit } from "@/components/events/accessibility-summit"
import { accessibilitySummit } from "@/lib/data/accessibility-summit"
import { generateSEOMetadata } from "@/lib/seo/metadata-utils"

export const metadata = generateSEOMetadata({
  title: accessibilitySummit.title,
  description: "Read the Pokhara Declaration and its ten commitments, and watch highlights from the Nepal Accessibility Summit 2026.",
  path: `/events/${accessibilitySummit.slug}`,
  image: accessibilitySummit.image,
  imageAlt: "Nepal Accessibility Summit 2026 poster",
})

export default function AccessibilitySummitPage() {
  return <AccessibilitySummit />
}
