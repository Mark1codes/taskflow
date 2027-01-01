import { LandingPage } from "@/components/core/landing-page"
import { SessionRedirect } from "@/components/auth/session-redirect"
import { pageMetadata, siteUrl } from "@/lib/seo"

const description = "Plan your day with TaskFlow, an AI task manager with smart suggestions, Kanban boards, team collaboration, a calendar and a built-in focus timer."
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
