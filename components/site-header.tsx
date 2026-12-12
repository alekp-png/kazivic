"use client"

import { useLayoutEffect, useRef, type MouseEvent, type Ref } from "react"
import Link from "next/link"
import { UserRound } from "lucide-react"
import { JokeSubmission } from "@/components/joke-submission"
import { Button } from "@/components/ui/button"

const navItems = [
  { href: "/", label: "Дневен виц" },
  { href: "/shtek/", label: "Зачувани" },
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
  const navRef = useRef<HTMLElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const nav = navRef.current
    const pill = pillRef.current
    if (!nav || !pill) return
    const position = () => {
      const selected = nav.querySelector<HTMLElement>('a[aria-current="page"]')
      if (!selected) { pill.style.opacity = "0"; return }
      pill.style.opacity = "1"
      pill.style.left = `${selected.offsetLeft}px`
      pill.style.width = `${selected.offsetWidth}px`
      pill.style.top = `${selected.offsetTop}px`
      pill.style.height = `${selected.offsetHeight}px`
    }
    position()
    nav.dataset.pillReady = "true"
    let transition: { from: string; to: string } | null = null
    try {
      transition = JSON.parse(sessionStorage.getItem("vidivic:nav-transition") ?? "null")
      sessionStorage.removeItem("vidivic:nav-transition")
    } catch {}
    if (transition && transition.to === current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const from = Array.from(nav.querySelectorAll<HTMLAnchorElement>("a")).find((link) => link.getAttribute("href") === transition.from)
      if (from) {
        pill.animate([
          { left: `${from.offsetLeft}px`, top: `${from.offsetTop}px`, width: `${from.offsetWidth}px`, height: `${from.offsetHeight}px` },
          { left: pill.style.left, top: pill.style.top, width: pill.style.width, height: pill.style.height },
        ], { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" })
      }
    }
    const observer = new ResizeObserver(position)
    observer.observe(nav)
    return () => observer.disconnect()
  }, [current])

  function navigate(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !current || href === current) return
    try { sessionStorage.setItem("vidivic:nav-transition", JSON.stringify({ from: current, to: href })) } catch {}
  }

  return (
    <header className="site-header site-header-branded" lang={english ? "en" : undefined}>
      <div className="site-header-inner">
        <Link
          href="/"
          className="wordmark"
          aria-label={english ? "Vidivic home" : "Види виц, почетна"}
        >
          види<span>виц</span>
        </Link>
        <nav
          ref={navRef}
          aria-label={english ? "Main navigation" : "Главна навигација"}
          className="nav"
          lang="mk"
        >
          <span ref={pillRef} className="nav-selection-pill" aria-hidden="true" />
          {navItems.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              lang={href === "/design/" ? "en" : undefined}
              ref={href === "/arhiva/" ? archiveLinkRef : undefined}
              data-archive-received={(href === "/arhiva/" && archiveReceived) || undefined}
              data-favorites-link={href === "/shtek/" || undefined}
              data-pill-selected={current === href || undefined}
              aria-current={current === href ? "page" : undefined}
              onClick={(event) => navigate(event, href)}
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
