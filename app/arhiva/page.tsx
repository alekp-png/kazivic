import type { Metadata } from "next"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = { title: "Архива · Кажи виц" }

export default function ArchivePage() {
  return (
    <>
      <SiteHeader current="/arhiva/" />
      <main className="shell collection-shell">
        <section className="archive" aria-labelledby="archive-title">
          <div className="section-heading">
            <h1 id="archive-title">Архива<span>.</span></h1>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
