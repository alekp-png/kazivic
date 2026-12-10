"use client"

import type { Ref } from "react"
import Link from "next/link"
import { UserRound } from "lucide-react"
import { JokeSubmission } from "@/components/joke-submission"
import { Button } from "@/components/ui/button"

const navItems = [
  { href: "/", label: "Дневен виц" },
  { href: "/shtek/", label: "Омилени" },
  { href: "/arhiva/", label: "Архива" },
  { href: "/za-nas/", label: "За нас" },
  { href: "/design/", label: "Design" },
] as const

export function SiteHeader({
  current,
  english = false,
  archiveLinkRef,
  archiveReceived,
}: {
  current?: (typeof navItems)[number]["href"]
  english?: boolean
  archiveLinkRef?: Ref<HTMLAnchorElement>
  archiveReceived?: boolean
}) {

  return (
    <header className="site-header site-header-branded" lang={english ? "en" : undefined}>
      <div className="site-header-inner">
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
          lang="mk"
        >
          {navItems.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              lang={href === "/design/" ? "en" : undefined}
              ref={href === "/arhiva/" ? archiveLinkRef : undefined}
              data-archive-received={(href === "/arhiva/" && archiveReceived) || undefined}
              aria-current={current === href ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="site-header-actions">
          <JokeSubmission />
          <Button variant="secondary" size="icon" className="site-login" lang="en" aria-label="Login" disabled>
            <UserRound aria-hidden="true" />
          </Button>
        </div>
      </div>
    </header>
  )
}
