"use client"

import { X } from "lucide-react"
import { useRef, useState, useSyncExternalStore } from "react"
import { CollectionCardFlight } from "@/components/collection-cards"
import { JokeCardFace } from "@/components/joke-card-face"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { catalogEntryToJoke, getEnabledCatalogEntries, readCatalog, readServerCatalog, subscribeCatalog, type CatalogEntry } from "@/lib/joke-catalog"

export function ArchiveJokes({ entries }: { entries: CatalogEntry[] }) {
  const catalog = useSyncExternalStore(subscribeCatalog, readCatalog, readServerCatalog)
  const [selected, setSelected] = useState<{ slug: string; origin: DOMRectReadOnly } | null>(null)
  const returnFocus = useRef<HTMLButtonElement | null>(null)
  const jokes = getEnabledCatalogEntries(entries, catalog).map(catalogEntryToJoke)
  const activeJoke = jokes.find((joke) => joke.slug === selected?.slug)

  return (
    <>
      <ul className="archive-cards">
        {jokes.map((joke) => (
          <li key={joke.slug}>
            <div
              className="archive-joke-preview"
              data-in-flight={activeJoke?.slug === joke.slug || undefined}
              onClick={(event) => {
                const trigger = event.currentTarget.querySelector("button")
                if (!trigger?.getClientRects().length) return
                returnFocus.current = trigger
                setSelected({ slug: joke.slug, origin: event.currentTarget.getBoundingClientRect() })
              }}
            >
              <JokeCardFace className="archive-card archive-joke-card" joke={joke} />
              <button
                type="button"
                className="card-close"
                aria-label={`Отвори виц: ${joke.lines[0]}`}
                aria-haspopup="dialog"
              />
            </div>
          </li>
        ))}
      </ul>
      <Dialog open={Boolean(activeJoke)} onOpenChange={(open) => { if (!open) setSelected(null) }}>
        <DialogContent
          className="collection-card-dialog"
          overlayClassName="collection-card-backdrop"
          showCloseButton={false}
          finalFocus={returnFocus}
        >
          <DialogTitle className="sr-only">{activeJoke?.lines[0] ?? "Виц од Архива"}</DialogTitle>
          <DialogClose render={<Button type="button" variant="ghost" size="icon" className="collection-card-close" aria-label="Затвори ја картата" />}>
            <X aria-hidden="true" />
          </DialogClose>
          {activeJoke && selected && (
            <CollectionCardFlight
              origin={selected.origin}
              face={<JokeCardFace className="collection-card-side" joke={activeJoke} />}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
