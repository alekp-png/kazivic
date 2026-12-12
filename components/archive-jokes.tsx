"use client"

import { useSyncExternalStore } from "react"
import { JokeCardFace } from "@/components/joke-card-face"
import { catalogEntryToJoke, getEnabledCatalogEntries, readCatalog, readServerCatalog, subscribeCatalog, type CatalogEntry } from "@/lib/joke-catalog"

export function ArchiveJokes({ entries }: { entries: CatalogEntry[] }) {
  const catalog = useSyncExternalStore(subscribeCatalog, readCatalog, readServerCatalog)

  return (
    <ul className="archive-cards">
      {getEnabledCatalogEntries(entries, catalog).map((entry) => {
        const joke = catalogEntryToJoke(entry)
        return (
        <li key={entry.id}>
          <JokeCardFace className="archive-card archive-joke-card" joke={joke} />
        </li>
        )
      })}
    </ul>
  )
}
