"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { MonitorSmartphone } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { PreviewWidget } from "@/components/version-switcher"

const views = [
  { href: "/", label: "Desktop" },
  { href: "/mobile/", label: "Mobile" },
] as const

export function PreviewViewSwitcher() {
  const pathname = usePathname()
  const mobile = pathname === "/mobile" || pathname === "/mobile/"
  const current = mobile ? "/mobile/" : "/"

  return (
    <PreviewWidget
      className="preview-view-widget"
      label="Preview view"
      panelLabel="Preview view"
      panelRole="navigation"
      icon={<MonitorSmartphone aria-hidden="true" />}
    >
      {(open) => views.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          lang="en"
          aria-current={href === current ? "true" : undefined}
          tabIndex={open ? undefined : -1}
          className={buttonVariants({ size: "sm", variant: href === current ? "secondary" : "ghost" })}
        >
          {label}
        </Link>
      ))}
    </PreviewWidget>
  )
}
