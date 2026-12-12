"use client"

import Link from "next/link"
import { ChevronRight, Clock3, Share2 } from "lucide-react"
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { flushSync } from "react-dom"
import { CardStage } from "@/components/card-stage"
import CursorGrid from "@/components/cursor-grid"
import { DotPattern } from "@/components/dot-pattern"
import { FavoriteButton } from "@/components/favorite-button"
import { useCardFlip } from "@/components/use-card-flip"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  randomCatalogJoke,
  openDailyCard,
  readGame,
  readServerGame,
  repeatDraws,
  skopjeDay,
  subscribeGame,
} from "@/lib/daily-game"
import {
  getJokeText,
  catalogEntryToJoke,
  getEnabledCatalogEntries,
  readCatalog,
  readServerCatalog,
  refreshProjectCatalog,
  subscribeCatalog,
  type CatalogEntry,
} from "@/lib/joke-catalog"
import type { Joke } from "@/lib/jokes"
import { useCardAnimation, usesPackArtwork } from "@/lib/card-animation"
import { useCardBackground } from "@/lib/card-background"
import { hasPreviewControls } from "@/lib/saved-preview"
import { getNavigationTarget } from "@/lib/navigation-target"
import { getUndiscoveredCardback, undiscoveredCardbacks } from "@/lib/undiscovered-cardbacks"

const versionBase = process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? ""

function findDrawnOpeningIndex(game: ReturnType<typeof readGame>, day: string) {
  return game.openings.findLastIndex(
    (entry) => entry.day === day
  )
}

export function JokeSite({ sharedJoke, entries = [] }: { sharedJoke?: Joke; entries?: CatalogEntry[] }) {
  const game = useSyncExternalStore(subscribeGame, readGame, readServerGame)
  const catalog = useSyncExternalStore(
    subscribeCatalog,
    readCatalog,
    readServerCatalog
  )
  const [day, setDay] = useState("")
  const [showCardBack, setShowCardBack] = useState(true)
  const [artworkIndex, setArtworkIndex] = useState(0)
  const [nextArtworkIndex, setNextArtworkIndex] = useState(1)
  const artworkInitialized = useRef(false)
  const [archivedOpeningIndex, setArchivedOpeningIndex] = useState<number | null>(null)
  const [sharedOpen, setSharedOpen] = useState(false)
  const [status, setStatus] = useState("")
  const [shareLink, setShareLink] = useState("")
  const [previewOpened, setPreviewOpened] = useState(0)
  const preparingDraw = useRef(false)
  const canReplay = repeatDraws && !sharedJoke
  const background = useCardBackground()
  const openedToday = game.openings.filter((entry) => entry.day === day).length
  const openingIndex = findDrawnOpeningIndex(game, day)
  const opening = game.openings[openingIndex]
  const archived = openingIndex >= 0 && archivedOpeningIndex === openingIndex
  const mysteryBack = getUndiscoveredCardback(artworkIndex)
  const savedJoke = sharedJoke
    ? sharedOpen
      ? sharedJoke
      : undefined
    : (() => {
        const entry = getEnabledCatalogEntries(entries, catalog).find(({ id }) => id === opening?.slug)
        return entry ? catalogEntryToJoke(entry) : undefined
      })()
  const revealedJoke = savedJoke && getJokeText(savedJoke, catalog, entries)
  const visibleJoke = showCardBack ? undefined : revealedJoke
  const displayedOpening = canReplay
    ? showCardBack ? (previewOpened % 3) + 1 : Math.max(1, previewOpened)
    : Math.min(3, Math.max(1, openedToday + (showCardBack ? 1 : 0)))
  const animationPreference = useCardAnimation()
  const animation = canReplay && hasPreviewControls ? animationPreference : "v1"
  const flip = useCardFlip(true, animation)
  const { flipping, flyingToArchive, canFlip, animateFlip, sendToArchive } = flip
  const canDraw = canFlip && (!revealedJoke || canReplay || (!sharedJoke && openedToday < 3))
  useLayoutEffect(() => {
    if (artworkInitialized.current) return
    artworkInitialized.current = true
    let previous = -1
    let initial: string | null = null
    try { previous = Number(sessionStorage.getItem("vidivic:last-cardback") ?? -1); initial = sessionStorage.getItem("vidivic:initial-cardback"); sessionStorage.removeItem("vidivic:initial-cardback") } catch {}
    const index = initial !== null ? Number(initial) : (previous + 1 + Math.floor(Math.random() * (undiscoveredCardbacks.length - 1))) % undiscoveredCardbacks.length
    setArtworkIndex(index)
    setNextArtworkIndex((index + 1 + Math.floor(Math.random() * (undiscoveredCardbacks.length - 1))) % undiscoveredCardbacks.length)
    try { sessionStorage.setItem("vidivic:last-cardback", String(index)) } catch {}
    window.requestAnimationFrame(() => {
      const clearInitialStyle = () => {
        const sheet = (document.getElementById("initial-cardback-style") as HTMLStyleElement | null)?.sheet
        if (sheet) while (sheet.cssRules.length) sheet.deleteRule(0)
      }
      const image = document.querySelector<HTMLImageElement>(".hero-stage .pack-artwork-face")
      if (!image || image.complete) clearInitialStyle()
      else {
        image.addEventListener("load", clearInitialStyle, { once: true })
        image.addEventListener("error", clearInitialStyle, { once: true })
      }
    })
  }, [])
  useEffect(() => {
    const updateDay = () => setDay(skopjeDay())
    updateDay()
    const timer = window.setInterval(updateDay, 1000)
    window.addEventListener("focus", updateDay)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener("focus", updateDay)
    }
  }, [])

  async function reveal(selectedJoke?: Joke) {
    try {
      let joke = sharedJoke
      if (sharedJoke) {
        const entry = readCatalog()[sharedJoke.slug]
        if (entry?.tag === "Disabled" || entry?.deleted) throw new Error("The joke is no longer available.")
        setSharedOpen(true)
      } else {
        if (!selectedJoke) throw new Error("No joke selected")
        await openDailyCard(entries, selectedJoke.slug, previewOpened % 3)
        if (canReplay) setPreviewOpened((count) => (count % 3) + 1)
        const today = skopjeDay()
        setDay(today)
        const entry = getEnabledCatalogEntries(entries, readCatalog()).find(({ id }) => id === selectedJoke.slug)
        if (!entry) throw new Error("The selected joke is no longer available.")
        joke = catalogEntryToJoke(entry)
      }
      setShowCardBack(false)
      return joke && getJokeText(joke, readCatalog(), entries)
    } catch {
      setShowCardBack(true)
      setStatus("Не успеа отворањето. Пробај пак.")
      return
    }
  }

  async function drawCard() {
    if (!canDraw || preparingDraw.current) return
    if (!sharedJoke) {
      preparingDraw.current = true
      try {
        await refreshProjectCatalog()
      } catch {
        setStatus("Не успеа вчитувањето на вицевите. Пробај пак.")
        return
      } finally {
        preparingDraw.current = false
      }
    }
    const prepareMysteryBack = () => {
      setShowCardBack(true)
    }
    const usesPack = usesPackArtwork(animation)
    if (usesPack) flushSync(prepareMysteryBack)
    let expected = sharedJoke
    try {
      if (!sharedJoke) {
        const today = game.openings.filter((opening) => opening.day === skopjeDay())
        const groupCount = previewOpened % 3
        const currentGroup = canReplay ? (groupCount ? today.slice(-groupCount) : []) : today
        expected = randomCatalogJoke(entries, currentGroup.map((opening) => opening.slug))
      }
    } catch {
      setShowCardBack(showCardBack)
      setStatus("Нема доволно различни достапни вицеви.")
      return
    }
    if (!animateFlip(() => reveal(expected), 1, expected)) {
      setShowCardBack(showCardBack)
      return
    }
    if (!usesPack) prepareMysteryBack()
    setArchivedOpeningIndex(null)
    setStatus("")
    setShareLink("")
  }

  async function shareJoke(joke: Joke) {
    const url = new URL(`${versionBase}/vic/${joke.slug}/`, window.location.origin).href
    try {
      if (navigator.share) {
        await navigator.share({ url })
      } else {
        await navigator.clipboard.writeText(url)
        setStatus("Линкот е копиран.")
      }
      setShareLink("")
    } catch {
      setShareLink(url)
    }
  }

  function travelCard(openNext = false) {
    const target = getNavigationTarget("archive")
    if (!target) return
    sendToArchive(target, () => {
      if (canReplay || openedToday < 3) {
          setArtworkIndex(nextArtworkIndex)
          setNextArtworkIndex((nextArtworkIndex + 1 + Math.floor(Math.random() * (undiscoveredCardbacks.length - 1))) % undiscoveredCardbacks.length)
        setShowCardBack(true)
        setStatus("")
        if (openNext) window.requestAnimationFrame(drawCard)
      } else {
        setArchivedOpeningIndex(openingIndex)
        setStatus("Дневниот виц е прочитан.")
      }
    })
  }

  function toggleCard() {
    if (!revealedJoke || (!sharedJoke && showCardBack && canDraw)) {
      drawCard()
      return
    }

    if (!sharedJoke && visibleJoke) {
      travelCard()
      return
    }

    const closing = Boolean(visibleJoke)
    animateFlip(
      () => {
        setShowCardBack(closing)
        return closing ? undefined : revealedJoke
      },
      closing ? -1 : 1,
      closing ? undefined : revealedJoke
    )
  }

  return (
    <>
      {!sharedJoke && background === "v2" && (
        <CursorGrid
          className="site-card-background"
          gridStyle="dots"
          cellSize={48}
          holdTime={700}
          fadeDuration={250}
          fillOpacity={0.01}
          lineWidth={1.1}
          gridOpacity={0.07}
          maxOpacity={0.85}
          ambient={0.73}
          edgeFade={0.22}
          intro={false}
          interactive={false}
        />
      )}
      {!sharedJoke && background === "v3" && <DotPattern />}
      <a className="skip-link" href="#main">
        Прескокни до вицот
      </a>
      <SiteHeader
        current={sharedJoke ? undefined : "/"}
        archiveReceived={archived}
      />

      <main id="main" className={sharedJoke ? "shell" : "shell daily-home"}>
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-content">
            <h1 id="hero-title">
              {sharedJoke ? <>Ти пратија <em>виц.</em></> : <><em>Виц</em> на денот.</>}
            </h1>
            <p className="hero-description">
              {sharedJoke ? "Преврти ја картата да видиш што ти пратиле." : (
                <>
                  <span className="hero-description-desktop">
                    {canReplay
                      ? "Преврти ја картата и види што ти се паднало."
                      : "Три вицеви на ден. Преврти ја картата и види што ти се паднало."}
                  </span>
                  <span className="hero-description-mobile">Кликни ја картата.</span>
                </>
              )}
            </p>
            {!sharedJoke && !canReplay && (
              <p className="next-card">
                <Clock3 /> Нова карта на полноќ
              </p>
            )}
          </div>

          <div className="hero-card-group">
            <CardStage
              flip={flip}
              joke={visibleJoke}
              artwork={mysteryBack.artwork}
              onToggle={toggleCard}
              preload
              trackViewport={!sharedJoke}
              archived={archived}
              remainingBehind={sharedJoke || archived ? 0 : Math.max(0, 3 - displayedOpening - (flyingToArchive ? 1 : 0))}
              nextArtwork={!sharedJoke && (canReplay || openedToday < 3) ? getUndiscoveredCardback(nextArtworkIndex).artwork : undefined}
              openLabel={
                revealedJoke
                  ? "Отвори ја картата повторно"
                  : animation === "v3"
                    ? "Open the pack"
                    : "Отвори ја картата"
              }
              closeLabel={sharedJoke ? "Затвори ја картата" : "Испрати ја картата во Архива"}
            />

            {(visibleJoke || flipping || (canReplay && revealedJoke)) && (
              <div className="card-feedback">
                {visibleJoke && !flipping && !archived && (
                  <div className="card-actions">
                    <div className="card-action-row">
                      <FavoriteButton slug={visibleJoke.slug} favorite={game.favorites.includes(visibleJoke.slug)} iconOnly />
                      <Button type="button" variant="outline" aria-label="Сподели виц" onClick={() => void shareJoke(visibleJoke)}>
                        <Share2 aria-hidden="true" />
                        Сподели
                      </Button>
                    </div>
                    {!sharedJoke && (
                      <Button type="button" className="next-joke-button" onClick={() => travelCard(true)} disabled={!canDraw}>
                        <span className="next-joke-label">Види уште еден</span>
                        <span className="next-joke-arrow" aria-hidden="true"><ChevronRight size={16} strokeWidth={2} /></span>
                      </Button>
                    )}
                    {!sharedJoke && <p className="card-action-count">{displayedOpening}/3 отворени вицеви</p>}
                    {shareLink && <Input aria-label="Линк до вицот" value={shareLink} readOnly onFocus={(event) => event.target.select()} />}
                  </div>
                )}
                {visibleJoke && !flipping && sharedJoke && (
                  <Button
                    variant="link"
                    nativeButton={false}
                    render={<Link href="/" />}
                  >
                    Мојот дневен виц
                  </Button>
                )}
                {archived && (
                  <Button type="button" variant="link" size="sm" onClick={() => {
                    setArchivedOpeningIndex(null)
                    setStatus("")
                  }}>
                    Види го вицот
                  </Button>
                )}
              </div>
            )}
            {!sharedJoke && !visibleJoke && !flipping && !archived && (
              <p className="card-action-count">{displayedOpening}/3 отворени вицеви</p>
            )}
          </div>
          <p className="stage-status" role="status">
            {status}
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
