import type { MetadataRoute } from "next"
import { siteUrl, topicNames, topics } from "@/lib/seo"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...topicNames.map(name => topics[name][0]), "/privacy", "/terms"]
    .map(path => ({ url: siteUrl + path }))
}
