"use client"

import Link from "next/link"
import {
  Clock3,
  Link2,
  LockKeyhole,
  Star,
  X,
} from "lucide-react"
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { flushSync } from "react-dom"
import { CardStage } from "@/components/card-stage"
import { CollectionCardBack } from "@/components/collection-cards"
import { CollectedCardArtwork, PackArtwork } from "@/components/pack-artwork"
import { useCardFlip } from "@/components/use-card-flip"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  nextPreviewJoke,
  notifyStashArrival,
  openDailyCard,
  previewDeck,
  rateJoke,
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
import { useCardAnimation } from "@/lib/card-animation"
import { getUndiscoveredCardback, undiscoveredCardbacks } from "@/lib/undiscovered-cardbacks"

const archiveJokes = repeatDraws ? [developmentJoke, ...jokes] : jokes

const versionBase = process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? ""
const showCollectionPreview = repeatDraws && !versionBase

type GalleryCard = {
  id: string
  label: string
  artwork: string
  joke?: Joke
  collectible?: Joke["collectible"]
  count?: number
}

function findDrawnOpeningIndex(game: ReturnType<typeof readGame>, day: string) {
  return game.openings.findLastIndex(
    (entry) =>
      entry.day === day && (!repeatDraws || previewDeck.some(({ slug }) => slug === entry.slug))
  )
}

export function JokeSite({
  sharedJoke,
  collection = false,
}: {
  sharedJoke?: Joke
  collection?: boolean
}) {
  const game = useSyncExternalStore(subscribeGame, readGame, readServerGame)
  const catalog = useSyncExternalStore(
    subscribeCatalog,
    readCatalog,
    readServerCatalog
  )
  const [day, setDay] = useState("")
  const [showCardBack, setShowCardBack] = useState(true)
  const [drawingIndex, setDrawingIndex] = useState<number | null>(null)
  const [stashed, setStashed] = useState(false)
  const [sharedOpen, setSharedOpen] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)
  const [archiveCard, setArchiveCard] = useState<
    (GalleryCard & { origin: DOMRectReadOnly }) | null
  >(null)
  const [status, setStatus] = useState("")
  const [panelStatus, setPanelStatus] = useState("")
  const [shareLink, setShareLink] = useState("")
  const returnFocus = useRef<HTMLElement | null>(null)
  const stashLink = useRef<HTMLAnchorElement>(null)
  const canReplay = repeatDraws && !sharedJoke
  const openingIndex = findDrawnOpeningIndex(game, day)
  const opening = game.openings[openingIndex]
  const mysteryBack = getUndiscoveredCardback(drawingIndex ?? (opening ? openingIndex : game.openings.length))
  const savedJoke = sharedJoke
    ? sharedOpen
      ? sharedJoke
      : undefined
    : archiveJokes.find(({ slug }) => slug === opening?.slug)
  const revealedJoke = savedJoke && getJokeText(savedJoke, catalog)
  const visibleJoke = showCardBack ? undefined : revealedJoke
  const archive: GalleryCard[] = collection
    ? [...new Set(game.openings.map(({ slug }) => slug).reverse())].flatMap((slug) => {
        const original = archiveJokes.find((joke) => joke.slug === slug)
        if (!original) return []
        const latest = game.openings.findLastIndex((entry) => entry.slug === slug)
        const discovered = game.openings.some((entry) => entry.slug === slug && entry.stashNotice)
        const back = getUndiscoveredCardback(latest)
        const collectible = discovered ? original.collectible : undefined
        return [{
          id: slug,
          label: collectible?.title ?? back.label,
          artwork: back.artwork,
          joke: getJokeText(original, catalog),
          collectible,
          count: game.openings.filter((entry) => entry.slug === slug).length,
        }]
      })
    : []
  const previewCards: GalleryCard[] = showCollectionPreview
    ? undiscoveredCardbacks
        .filter(({ artwork }) => !archive.some((card) => !card.collectible && card.artwork === artwork))
        .slice(0, Math.max(0, undiscoveredCardbacks.length - archive.length))
        .map((back) => ({ ...back, id: back.artwork }))
    : []
  const collectionCards = [...archive, ...previewCards]
  const points = Object.keys(game.ratings).length
  const animationPreference = useCardAnimation()
  const animation = canReplay && !versionBase ? animationPreference : "v1"
  const flip = useCardFlip(Boolean(sharedJoke || day), animation)
  const { flipping, stashing, canFlip, animateFlip, skipFlip } = flip
  const canDraw = canFlip && (!revealedJoke || canReplay)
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
    if (animation === "v3") flushSync(prepareMysteryBack)
    const expected = canReplay
      ? getJokeText(nextPreviewJoke(game, skopjeDay()), catalog)
      : sharedJoke
    if (!animateFlip(reveal, 1, expected)) {
      setDrawingIndex(null)
      setShowCardBack(!visibleJoke)
      return
    }
    if (animation !== "v3") prepareMysteryBack()
    setStashed(false)
    setStatus("")
    setShareLink("")
  }

  function toggleCard() {
    if (!revealedJoke) {
      drawCard()
      return
    }
    const closing = Boolean(visibleJoke)
    const target = closing && !sharedJoke ? stashLink.current : null
    const started = animateFlip(
      () => {
        setShowCardBack(closing)
        return closing ? undefined : revealedJoke
      },
      closing ? -1 : 1,
      closing ? undefined : revealedJoke,
      target
        ? {
            target,
            onArrive: () => {
              setStashed(true)
              setStatus("Card available in Штек.")
              void notifyStashArrival(openingIndex)
            },
          }
        : undefined
    )
    if (started && stashed) {
      setStashed(false)
      setStatus("")
    }
  }

  async function vote(joke: Joke, value: number, inPanel: boolean) {
    const show = inPanel ? setPanelStatus : setStatus
    try {
      const previous = readGame().ratings[joke.slug]
      await rateJoke(joke.slug, value)
      show(previous ? "Оценката е зачувана." : "Оценката е зачувана. +1 поен")
    } catch {
      show("Оценката не се зачува. Пробај пак.")
    }
  }

  async function share(joke: Joke, inPanel: boolean) {
    const url = new URL(
      `${versionBase}/vic/${joke.slug}/`,
      window.location.origin
    ).href
    try {
      await navigator.clipboard.writeText(url)
      setShareLink("")
      const show = inPanel ? setPanelStatus : setStatus
      show("Линкот е копиран.")
    } catch {
      setShareLink(url)
    }
  }

  function openPanel(trigger: HTMLButtonElement) {
    returnFocus.current = trigger
    setPanelStatus("")
    setShareLink("")
    setPanelOpen(true)
  }

  function closePanel() {
    setPanelOpen(false)
    setPanelStatus("")
    setShareLink("")
  }

  function actions(joke: Joke, inPanel = false) {
    const rating = game.ratings[joke.slug] ?? 0
    return (
      <>
        <div className="joke-actions">
          <div className="stars" role="group" aria-label="Оцени го вицот">
            {[1, 2, 3, 4, 5].map((value) => (
              <Button
                type="button"
                key={value}
                variant="ghost"
                size="icon-lg"
                className={value <= rating ? "star selected" : "star"}
                aria-label={value === 1 ? "1 ѕвезда" : `${value} ѕвезди`}
                aria-pressed={value === rating}
                onClick={() => void vote(joke, value, inPanel)}
              >
                <Star className="size-6" />
              </Button>
            ))}
          </div>
          {inPanel && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Копирај линк до вицот"
              onClick={() => void share(joke, inPanel)}
            >
              <Link2 />
            </Button>
          )}
        </div>
        {inPanel && shareLink && (
          <Input
            className="mt-3"
            aria-label="Линк до вицот"
            value={shareLink}
            readOnly
            onFocus={(event) => event.target.select()}
          />
        )}
      </>
    )
  }

  return (
    <>
      <a className="skip-link" href="#main">
        {collection ? "Прескокни до колекцијата" : "Прескокни до вицот"}
      </a>
      <SiteHeader
        current={collection ? "/shtek/" : sharedJoke ? undefined : "/"}
        stashLinkRef={stashLink}
        stashReceived={stashed}
      />

      <main id="main" className={collection ? "shell collection-shell" : "shell"}>
        {!collection && (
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
                    : "Една карта на ден. Преврти ја и види што ти се паднало."}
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
              collectible={revealedJoke?.collectible}
              onToggle={toggleCard}
              preload
              trackViewport={!sharedJoke}
              stashed={stashed}
              openLabel={
                revealedJoke
                  ? "Отвори ја картата повторно"
                  : animation === "v3"
                    ? "Open the pack"
                    : "Отвори ја картата"
              }
              closeLabel={sharedJoke ? "Затвори ја картата" : "Send card to Штек"}
            />

            {(visibleJoke || flipping || stashed || (canReplay && revealedJoke)) && (
              <div className="card-feedback">
                {visibleJoke &&
                  !flipping &&
                  !sharedJoke &&
                  actions(visibleJoke)}
                {visibleJoke && !flipping && sharedJoke && (
                  <Button
                    variant="link"
                    nativeButton={false}
                    render={<Link href="/" />}
                  >
                    Мојот дневен виц
                  </Button>
                )}
                {canReplay && revealedJoke && !flipping && (
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    onClick={drawCard}
                    disabled={!canDraw}
                  >
                    Отвори нова карта
                  </Button>
                )}
                {stashed && (
                  <Button type="button" variant="link" size="sm" onClick={toggleCard}>
                    Reopen card
                  </Button>
                )}
                {flipping && !stashing && (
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
              {!panelOpen && status}
            </p>
          </section>
        )}

        {collection && (
          <section className="archive" aria-labelledby="archive-title">
            <div className="section-heading">
              <h1 id="archive-title">
                Штек<span>.</span>
              </h1>
              <p className="archive-subtitle">
                Тука се сите карти со вицеви што си ги открил.
              </p>
              {!showCollectionPreview && (
                <span className="archive-stats">
                  {archive.length} {archive.length === 1 ? "карта" : "карти"}{" "}
                  <span aria-hidden="true">/</span> {points}{" "}
                  {points === 1 ? "поен" : "поени"}
                </span>
              )}
            </div>
            {collectionCards.length ? (
              <ul className="archive-cards">
                {collectionCards.map((card) => (
                    <li key={card.id}>
                      <button
                        type="button"
                        className={`card-face card-back archive-card${card.collectible ? " collected-card-back" : ""}`}
                        data-in-flight={
                          (panelOpen &&
                            archiveCard?.id === card.id) ||
                          undefined
                        }
                        aria-label={`View card back: ${card.label}`}
                        onClick={(event) => {
                          setArchiveCard({
                            ...card,
                            origin: event.currentTarget.getBoundingClientRect(),
                          })
                          openPanel(event.currentTarget)
                        }}
                      >
                        {card.collectible ? (
                          <CollectedCardArtwork collectible={card.collectible} />
                        ) : (
                          <PackArtwork artwork={card.artwork} />
                        )}
                        {(card.count ?? 0) > 1 && (
                          <Badge variant="secondary" className="repeat-count">
                            ×{card.count}
                          </Badge>
                        )}
                      </button>
                    </li>
                ))}
              </ul>
            ) : (
              <div className="archive-empty">
                <LockKeyhole aria-hidden="true" />
                <p>Отвори ја првата карта и ќе те чека тука.</p>
                <Button
                  variant="link"
                  nativeButton={false}
                  render={<Link href="/" />}
                >
                  Назад до картата
                </Button>
              </div>
            )}
          </section>
        )}
      </main>

      <SiteFooter />

      <Dialog
        open={panelOpen}
        onOpenChange={(open) => {
          if (!open) closePanel()
        }}
      >
        <DialogContent
          className="collection-card-dialog"
          overlayClassName="collection-card-backdrop"
          showCloseButton={false}
          finalFocus={returnFocus}
        >
          <DialogTitle className="sr-only">
            {archiveCard?.label ?? "Collection card back"}
          </DialogTitle>
          <DialogClose
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="collection-card-close"
                aria-label="Close card"
              />
            }
          >
            <X aria-hidden="true" />
          </DialogClose>
          {archiveCard && (
            <CollectionCardBack
              artwork={archiveCard.artwork}
              collectible={archiveCard.collectible}
              origin={archiveCard.origin}
            >
              {archiveCard.joke && (
                <>
                  {actions(archiveCard.joke, true)}
                  <p className="modal-status" role="status">
                    {panelStatus}
                  </p>
                </>
              )}
            </CollectionCardBack>
          )}
        </DialogContent>
      </Dialog>

    </>
  )
}
