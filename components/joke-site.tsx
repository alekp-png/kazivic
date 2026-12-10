"use client"

import Link from "next/link"
import { Clock3, Share2 } from "lucide-react"
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { flushSync } from "react-dom"
import { CardStage } from "@/components/card-stage"
import { FavoriteButton } from "@/components/favorite-button"
import { useCardFlip } from "@/components/use-card-flip"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  nextPreviewJoke,
  openDailyCard,
  previewDeck,
  readGame,
  readServerGame,
  repeatDraws,
  skopjeDay,
  subscribeGame,
} from "@/lib/daily-game"
import {
  getJokeText,
  readCatalog,
  readServerCatalog,
  subscribeCatalog,
} from "@/lib/joke-catalog"
import { developmentJoke, jokes, type Joke } from "@/lib/jokes"
import { useCardAnimation, usesPackArtwork } from "@/lib/card-animation"
import { getUndiscoveredCardback } from "@/lib/undiscovered-cardbacks"

const archiveJokes = repeatDraws ? [developmentJoke, ...jokes] : jokes

const versionBase = process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? ""

function findDrawnOpeningIndex(game: ReturnType<typeof readGame>, day: string) {
  return game.openings.findLastIndex(
    (entry) =>
      entry.day === day && (!repeatDraws || previewDeck.some(({ slug }) => slug === entry.slug))
  )
}

export function JokeSite({ sharedJoke }: { sharedJoke?: Joke }) {
  const game = useSyncExternalStore(subscribeGame, readGame, readServerGame)
  const catalog = useSyncExternalStore(
    subscribeCatalog,
    readCatalog,
    readServerCatalog
  )
  const [day, setDay] = useState("")
  const [showCardBack, setShowCardBack] = useState(true)
  const [drawingIndex, setDrawingIndex] = useState<number | null>(null)
  const [archivedOpeningIndex, setArchivedOpeningIndex] = useState<number | null>(null)
  const [sharedOpen, setSharedOpen] = useState(false)
  const [status, setStatus] = useState("")
  const [shareLink, setShareLink] = useState("")
  const archiveLink = useRef<HTMLAnchorElement>(null)
  const canReplay = repeatDraws && !sharedJoke
  const openedToday = game.openings.filter((entry) => entry.day === day).length
  const openingIndex = findDrawnOpeningIndex(game, day)
  const opening = game.openings[openingIndex]
  const archived = openingIndex >= 0 && archivedOpeningIndex === openingIndex
  const mysteryBack = getUndiscoveredCardback(drawingIndex ?? (opening ? openingIndex : game.openings.length))
  const savedJoke = sharedJoke
    ? sharedOpen
      ? sharedJoke
      : undefined
    : archiveJokes.find(({ slug }) => slug === opening?.slug)
  const revealedJoke = savedJoke && getJokeText(savedJoke, catalog)
  const visibleJoke = showCardBack ? undefined : revealedJoke
  const animationPreference = useCardAnimation()
  const animation = canReplay && !versionBase ? animationPreference : "v1"
  const flip = useCardFlip(Boolean(sharedJoke || day), animation)
  const { flipping, flyingToArchive, canFlip, animateFlip, sendToArchive, skipFlip } = flip
  const canDraw = canFlip && (!revealedJoke || canReplay || (!sharedJoke && openedToday < 3))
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

  async function reveal() {
    try {
      let joke = sharedJoke
      if (sharedJoke) {
        setSharedOpen(true)
      } else {
        await openDailyCard()
        const today = skopjeDay()
        setDay(today)
        const updatedGame = readGame()
        const drawn = updatedGame.openings[findDrawnOpeningIndex(updatedGame, today)]
        joke = archiveJokes.find(({ slug }) => slug === drawn?.slug)
      }
      return joke && getJokeText(joke, readCatalog())
    } catch {
      setStatus("Не успеа отворањето. Пробај пак.")
      return
    } finally {
      setShowCardBack(false)
      setDrawingIndex(null)
    }
  }

  function drawCard() {
    if (!canDraw) return
    const prepareMysteryBack = () => {
      setDrawingIndex(game.openings.length)
      setShowCardBack(true)
    }
    const usesPack = usesPackArtwork(animation)
    if (usesPack) flushSync(prepareMysteryBack)
    const expected = canReplay
      ? getJokeText(nextPreviewJoke(game, skopjeDay()), catalog)
      : sharedJoke
    if (!animateFlip(reveal, 1, expected)) {
      setDrawingIndex(null)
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

  function toggleCard() {
    if (!revealedJoke) {
      drawCard()
      return
    }

    if (!sharedJoke && visibleJoke && archiveLink.current) {
      sendToArchive(archiveLink.current, () => {
        setArchivedOpeningIndex(openingIndex)
        setStatus("Дневниот виц е прочитан.")
      })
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
      <a className="skip-link" href="#main">
        Прескокни до вицот
      </a>
      <SiteHeader
        current={sharedJoke ? undefined : "/"}
        archiveLinkRef={archiveLink}
        archiveReceived={archived}
      />

      <main id="main" className="shell">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-content">
            <h1 id="hero-title">
              {sharedJoke ? "Ти пратија" : "Отвори"} <em>виц.</em>
            </h1>
            <p className="hero-description">
              {sharedJoke
                ? "Преврти ја картата да видиш што ти пратиле."
                : canReplay
                  ? "Преврти ја картата и види што ти се паднало."
                  : "Три вицеви на ден. Преврти ја картата и види што ти се паднало."}
            </p>
            {!sharedJoke && !canReplay && (
              <p className="next-card">
                <Clock3 /> Нова карта на полноќ
              </p>
            )}
          </div>

          <CardStage
            flip={flip}
            joke={visibleJoke}
            artwork={mysteryBack.artwork}
            onToggle={toggleCard}
            preload
            trackViewport={!sharedJoke}
            archived={archived}
            loading={!sharedJoke && !day}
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
                    </Button>
                  </div>
                  {!sharedJoke && <Button type="button" onClick={drawCard} disabled={!canDraw}>Види уште еден</Button>}
                  {!sharedJoke && <p className="card-action-count">{Math.min(openedToday, 3)}/3 отворени вицеви</p>}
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
              {flipping && !flyingToArchive && (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={skipFlip}
                >
                  Прескокни
                </Button>
              )}
            </div>
          )}
          <p className="stage-status" role="status">
            {status}
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
