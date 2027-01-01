import type React from "react"
import type { Metadata } from "next"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import "@fontsource-variable/inter"
import "./globals.css"

import { siteUrl } from "@/lib/seo"

export const metadata: Metadata = { metadataBase: new URL(siteUrl), title: "TaskFlow" }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  )
}
