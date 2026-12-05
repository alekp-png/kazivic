import type { Metadata } from "next"
import { DesignSystem } from "@/components/design-system"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"

import "./design.css"

export const metadata: Metadata = { title: "Design · Kazhivic" }

export default function DesignPage() {
  return (
    <>
      <a className="skip-link" href="#design-main" lang="en">
        Skip to the design system
      </a>
      <SiteHeader current="/design/" english />
      <main id="design-main" className="shell design-page" lang="en">
        <header className="design-heading">
          <h1>
            Design<span>.</span>
          </h1>
          <p>The Kazhivic design system.</p>
        </header>
        <DesignSystem />
      </main>
      <SiteFooter english />
    </>
  )
}
