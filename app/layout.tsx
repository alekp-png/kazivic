import type { Metadata } from "next"
import { Geist_Mono, Inter } from "next/font/google"
import { VersionSwitcher } from "@/components/version-switcher"

import "./globals.css"

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-sans",
})
const mono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: "Кажи виц",
  description: "Една карта на ден. Преврти ја и види што ти се паднало.",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const version = process.env.NEXT_PUBLIC_KAZIVIC_VERSION
  return (
    <html lang="mk" className={`dark ${inter.variable} ${mono.variable}`}>
      <body>
        {children}
        {version && <VersionSwitcher active={version} />}
      </body>
    </html>
  )
}
