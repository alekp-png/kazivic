"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Archive, Heart, House } from "lucide-react"

const destinations = [
  { href: "/", label: "Почетна", icon: House },
  { href: "/shtek/", label: "Зачувани", icon: Heart, target: "favorites" },
  { href: "/arhiva/", label: "Архива", icon: Archive, target: "archive" },
] as const

export function MobileNavigation() {
  const pathname = usePathname()
  const current = pathname?.startsWith("/vic/") ? "/" : `${pathname?.replace(/\/$/, "") ?? ""}/`

  return (
    <nav className="mobile-nav" lang="mk" aria-label="Главна навигација">
      {destinations.map(({ href, label, icon: Icon, ...destination }) => (
        <Link
          key={href}
          href={href}
          aria-label={label}
          aria-current={current === href ? "page" : undefined}
          data-nav-target={"target" in destination ? destination.target : undefined}
        >
          <Icon aria-hidden="true" />
          <span className="mobile-nav-label" aria-hidden="true"><span>{label}</span></span>
        </Link>
      ))}
    </nav>
  )
}
