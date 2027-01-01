import { LandingPage } from "@/components/core/landing-page"
import { SessionRedirect } from "@/components/auth/session-redirect"
import { pageMetadata, siteUrl } from "@/lib/seo"

const description = "Let AI help you pick your next task. Plan your day, track work on a Kanban board and focus with a built-in timer."
export const metadata = pageMetadata("/", "TaskFlow \u2013 AI Task Manager, Kanban Board & Daily Planner", description)

const application = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "TaskFlow",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  description,
  url: siteUrl,
}

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(application) }} />
      <LandingPage />
      <SessionRedirect />
    </>
  )
}
