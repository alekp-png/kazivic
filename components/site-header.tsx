"use client"

import { useEffect, useSyncExternalStore, type Ref } from "react"
import Link from "next/link"
import { JokeSubmission } from "@/components/joke-submission"
import { Button } from "@/components/ui/button"
import { markStashSeen, readStashUnread, subscribeGame } from "@/lib/daily-game"

const navItems = [
  { href: "/", label: "Дневен виц", english: "Daily joke" },
  { href: "/shtek/", label: "Штек", english: "Stash" },
  { href: "/design/", label: "Design", english: "Design" },
] as const
const noUnread = () => 0

export function SiteHeader({
  current,
  english = false,
  stashLinkRef,
  stashReceived,
}: {
  current?: (typeof navItems)[number]["href"]
  english?: boolean
  stashLinkRef?: Ref<HTMLAnchorElement>
  stashReceived?: boolean
}) {
  const unread = useSyncExternalStore(subscribeGame, readStashUnread, noUnread)
  const inStash = current === "/shtek/"

  useEffect(() => {
    if (inStash && readStashUnread()) void markStashSeen()
  }, [inStash])

  return (
    <header className="site-header" lang={english ? "en" : undefined}>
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
        >
          {navItems.map(({ href, label, english: englishLabel }) => (
            <Link
              key={href}
              href={href}
              ref={href === "/shtek/" ? stashLinkRef : undefined}
              className={href === "/shtek/" ? "nav-stash" : undefined}
              data-stash-received={(href === "/shtek/" && stashReceived) || undefined}
              aria-current={current === href ? "page" : undefined}
            >
              {english ? englishLabel : label}
              {href === "/shtek/" && !inStash && unread > 0 && (
                <span key={unread} className="nav-stash-badge">
                  <span aria-hidden="true">{unread}</span>
                  <span className="sr-only">
                    {english
                      ? ` ${unread} new ${unread === 1 ? "card" : "cards"}`
                      : ` ${unread} ${unread === 1 ? "нова карта" : "нови карти"}`}
                  </span>
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="site-header-actions">
          <Button variant="ghost" lang="en" disabled>
            Login
          </Button>
          <JokeSubmission />
        </div>
      </div>
    </header>
  )
}
