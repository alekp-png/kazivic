"use client"

import { Heart, Link2, X } from "lucide-react"
import Link from "next/link"
import { useRef, useState, useSyncExternalStore } from "react"
import { CollectionCardFlight } from "@/components/collection-cards"
import { FavoriteButton } from "@/components/favorite-button"
import { JokeCardFace } from "@/components/joke-card-face"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { readGame, readServerGame, subscribeGame } from "@/lib/daily-game"
import { catalogEntryToJoke, getEnabledCatalogEntries, readCatalog, readServerCatalog, subscribeCatalog, type CatalogEntry } from "@/lib/joke-catalog"
import type { Joke } from "@/lib/jokes"

const versionBase = process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? ""

export function FavoriteJokes({ entries }: { entries: CatalogEntry[] }) {
  const game = useSyncExternalStore(subscribeGame, readGame, readServerGame)
  const catalog = useSyncExternalStore(subscribeCatalog, readCatalog, readServerCatalog)
  const [selected, setSelected] = useState<{ slug: string; origin: DOMRectReadOnly } | null>(null)
  const [shareLink, setShareLink] = useState("")
  const [status, setStatus] = useState("")
  const returnFocus = useRef<HTMLElement | null>(null)
  const enabledEntries = new Map(getEnabledCatalogEntries(entries, catalog).map((entry) => [entry.id, entry]))
  const favorites = game.favorites.flatMap((slug) => {
    const entry = enabledEntries.get(slug)
    return entry ? [catalogEntryToJoke(entry)] : []
  })
  const activeJoke = favorites.find((joke) => joke.slug === selected?.slug)

  async function share(joke: Joke) {
    const url = new URL(`${versionBase}/vic/${joke.slug}/`, window.location.origin).href
    try {
      await navigator.clipboard.writeText(url)
      setShareLink("")
      setStatus("Линкот е копиран.")
    } catch {
      setShareLink(url)
    }
  }

  return (
    <>
      <a className="skip-link" href="#main">Прескокни до омилените вицеви</a>
      <SiteHeader current="/shtek/" />
      <main id="main" className="shell collection-shell">
        <section className="archive" aria-labelledby="favorites-title">
          <div className="section-heading">
            <h1 id="favorites-title">Омилени<span>.</span></h1>
            <p className="archive-subtitle">Вицевите што си ги додал во омилени.</p>
          </div>
          {favorites.length ? (
            <ul className="archive-cards">
              {favorites.map((joke) => (
                <li className="favorite-card" key={joke.slug}>
                  <div className="favorite-face" data-in-flight={activeJoke?.slug === joke.slug || undefined}>
                    <JokeCardFace className="archive-card" joke={joke} />
                    <button
                      type="button"
                      className="card-close"
                      aria-label={`Отвори виц: ${joke.lines[0]}`}
                      onClick={(event) => {
                        returnFocus.current = event.currentTarget
                        setShareLink("")
                        setStatus("")
                        setSelected({ slug: joke.slug, origin: event.currentTarget.getBoundingClientRect() })
                      }}
                    />
                  </div>
                  <FavoriteButton slug={joke.slug} favorite />
                </li>
              ))}
            </ul>
          ) : (
            <div className="archive-empty">
              <Heart aria-hidden="true" />
              <p>Сè уште немаш омилени вицеви.</p>
              <Button variant="link" nativeButton={false} render={<Link href="/" />}>
                Дневен виц
              </Button>
            </div>
          )}
        </section>
      </main>
      <SiteFooter />
      <Dialog open={Boolean(activeJoke)} onOpenChange={(open) => { if (!open) setSelected(null) }}>
        <DialogContent
          className="collection-card-dialog"
          overlayClassName="collection-card-backdrop"
          showCloseButton={false}
          finalFocus={returnFocus}
        >
          <DialogTitle className="sr-only">{activeJoke?.lines[0] ?? "Омилен виц"}</DialogTitle>
          <DialogClose render={<Button type="button" variant="ghost" size="icon" className="collection-card-close" aria-label="Затвори ја картата" />}>
            <X aria-hidden="true" />
          </DialogClose>
          {activeJoke && selected && (
            <CollectionCardFlight
              origin={selected.origin}
              face={<JokeCardFace className="collection-card-side" joke={activeJoke} />}
            >
              <Button type="button" variant="outline" size="icon" aria-label="Копирај линк до вицот" onClick={() => void share(activeJoke)}>
                <Link2 aria-hidden="true" />
              </Button>
              {shareLink && <Input className="mt-3" aria-label="Линк до вицот" value={shareLink} readOnly onFocus={(event) => event.target.select()} />}
              <p className="modal-status" role="status">{status}</p>
            </CollectionCardFlight>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
