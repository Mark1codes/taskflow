import { notFound } from "next/navigation"
import { MarketingNav, MarketingFooter, DetailView } from "@/components/core/landing-navigation"
import { pageMetadata, topicNames, topics } from "@/lib/seo"

export const dynamicParams = false

export function generateStaticParams() {
  return topicNames.map(name => ({ topic: topics[name][0].slice(1).split("/") }))
}

type Props = { params: Promise<{ topic: string[] }> }

async function findTopic({ params }: Props) {
  const path = "/" + (await params).topic.join("/")
  return topicNames.find(name => topics[name][0] === path) ?? notFound()
}

export async function generateMetadata(props: Props) {
  const [path, label, description] = topics[await findTopic(props)]
  return pageMetadata(path, label.startsWith("TaskFlow") ? label : label + " | TaskFlow", description)
}

export default async function TopicPage(props: Props) {
  const name = await findTopic(props)
  return (
    <div className="min-h-screen overflow-clip bg-slate-50 text-[#171717]">
      <MarketingNav />
      <DetailView key={name} name={name} />
      <MarketingFooter />
    </div>
  )
}
