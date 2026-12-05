import { readFile } from "node:fs/promises"
import { join } from "node:path"
import type { Metadata } from "next"
import { SiteHeader } from "@/components/site-header"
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
      <SiteHeader />
      <main className="shell">
        <JokeEditor entries={parseJokeCollection(markdown)} />
      </main>
      <SiteFooter />
    </>
  )
}
