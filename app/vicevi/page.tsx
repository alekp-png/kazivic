import type { Metadata } from "next"
import { SiteHeader } from "@/components/site-header"
import { JokeEditor } from "@/components/joke-editor"
import { SiteFooter } from "@/components/site-footer"
import { catalogEntries } from "@/lib/catalog-entries"

export const metadata: Metadata = { title: "Вицеви · Кажи виц" }

export default function JokesPage() {
  return (
    <>
      <SiteHeader />
      <main className="shell">
        <JokeEditor entries={catalogEntries} />
      </main>
      <SiteFooter />
    </>
  )
}
