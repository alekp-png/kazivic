"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

export function SiteWordmark({ english = false }: { english?: boolean }) {
  const pathname = usePathname()

  return (
    <Link
      href="/"
      className="wordmark"
      aria-label={english ? "Vidivic home" : "Види виц, почетна"}
      onNavigate={(event) => {
        if (pathname !== "/") return
        event.preventDefault()
        window.scrollTo({ top: 0, behavior: "instant" })
        window.location.reload()
      }}
    >
      види<span>виц</span>
    </Link>
  )
}
