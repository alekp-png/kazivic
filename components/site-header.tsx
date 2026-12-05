import type { ReactNode } from "react"
import Link from "next/link"

const navItems = [
  { href: "/", label: "Дневен виц", english: "Daily joke" },
  { href: "/shtek/", label: "Штек", english: "Stash" },
  { href: "/design/", label: "Design", english: "Design" },
] as const

export function SiteHeader({
  current,
  children,
  english = false,
}: {
  current?: (typeof navItems)[number]["href"]
  children?: ReactNode
  english?: boolean
}) {
  return (
    <header className="site-header shell" lang={english ? "en" : undefined}>
      <Link
        href="/"
        className="wordmark"
        aria-label={english ? "Kazhivic home" : "Кажи виц, почетна"}
      >
        {english ? (
          "kazhivic"
        ) : (
          <>
            кажи<span>виц</span>
          </>
        )}
        <b>.</b>
      </Link>
      <nav
        aria-label={english ? "Main navigation" : "Главна навигација"}
        className="nav"
      >
        {navItems.map(({ href, label, english: englishLabel }) => (
          <Link
            key={href}
            href={href}
            aria-current={current === href ? "page" : undefined}
          >
            {english ? englishLabel : label}
          </Link>
        ))}
      </nav>
      {children}
    </header>
  )
}
