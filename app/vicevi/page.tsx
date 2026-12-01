import { readFile } from "node:fs/promises"
import { join } from "node:path"
import type { Metadata } from "next"
import Link from "next/link"
import { JokeEditor } from "@/components/joke-editor"
import { SiteFooter } from "@/components/site-footer"
import { parseJokeCollection } from "@/lib/joke-catalog"

export const metadata: Metadata = { title: "Вицеви · Кажи виц" }

export default async function JokesPage() {
  const markdown = await readFile(
    join(process.cwd(), "docs", "vicevi-collection.md"),
    "utf8"
  )
  return (
    <>
      <header className="site-header shell">
        <Link href="/" className="wordmark" aria-label="Кажи виц, почетна">
          кажи<span>виц</span>
          <b>.</b>
        </Link>
        <nav className="nav" aria-label="Главна навигација">
          <Link href="/">Дневен виц</Link>
          <Link href="/shtek/">Штек</Link>
        </nav>
      </header>
      <main className="shell">
        <JokeEditor entries={parseJokeCollection(markdown)} />
      </main>
      <SiteFooter />
    </>
  )
}
