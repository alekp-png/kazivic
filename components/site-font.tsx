"use client"

import { useLayoutEffect } from "react"
import { createPreviewPreference } from "@/lib/preview-preference"

export const siteFonts = [
  { id: "fira-sans", label: "Fira Sans" },
  { id: "rubik", label: "Rubik" },
  { id: "commissioner", label: "Commissioner" },
] as const

export const { usePreference: useSiteFont, select: selectSiteFont, read: readSiteFont } =
  createPreviewPreference("vidivic:site-font", siteFonts, "fira-sans", { currentOnly: false })

export function SiteFont() {
  const font = useSiteFont()

  useLayoutEffect(() => {
    document.documentElement.dataset.siteFont = readSiteFont()
  }, [font])

  return null
}
