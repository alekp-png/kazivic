import type { Metadata } from "next"
import { catalogEntries } from "@/lib/catalog-entries"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { ArchiveJokes } from "@/components/archive-jokes"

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
          <ArchiveJokes entries={catalogEntries} />
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
