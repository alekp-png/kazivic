import type { Metadata } from "next"
import { Geist_Mono } from "next/font/google"
import localFont from "next/font/local"
import { CardAnimationSwitcher } from "@/components/card-animation-switcher"
import { CardDesignSwitcher } from "@/components/card-design-switcher"
import { CardTiltWidget } from "@/components/card-tilt-widget"
import { StrokeEasingSwitcher } from "@/components/stroke-easing-switcher"
import { VersionSwitcher } from "@/components/version-switcher"

import "./globals.css"
import "./navigation.css"
import "./card-designs.css"
import "./card-animations.css"

const mono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})
const firaFallback = localFont({
  src: [
    { path: "./fonts/FiraSans-Regular.ttf", weight: "400" },
    { path: "./fonts/FiraSans-Bold.ttf", weight: "700" },
  ],
  variable: "--font-fira-local",
  preload: false,
  adjustFontFallback: false,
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
    <html
      lang="mk"
      className={`dark ${mono.variable} ${firaFallback.variable}`}
      data-scroll-behavior="smooth"
    >
      <head>
        <link rel="stylesheet" href="https://use.typekit.net/jtf2vma.css" />
      </head>
      <body>
        {children}
        {version && !process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE && (
          <>
            <StrokeEasingSwitcher />
            <CardTiltWidget />
            <CardAnimationSwitcher />
            <CardDesignSwitcher />
          </>
        )}
        {version && <VersionSwitcher active={version} />}
      </body>
    </html>
  )
}
