"use client"

import gsap from "gsap"
import Image from "next/image"
import Link from "next/link"
import {
  Check,
  CircleHelp,
  Clock3,
  Link2,
  LockKeyhole,
  PenLine,
  Quote,
  RotateCcw,
  Sparkle,
  Star,
  X,
} from "lucide-react"
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type PointerEvent,
} from "react"
import { SiteFooter } from "@/components/site-footer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Textarea } from "@/components/ui/textarea"
import {
  openDailyCard,
  rateJoke,
  readDraft,
  readGame,
  readServerGame,
  repeatDraws,
  saveDraft,
  skopjeDay,
  subscribeGame,
  type Draft,
} from "@/lib/daily-game"
import {
  getJokeText,
  readCatalog,
  readServerCatalog,
  subscribeCatalog,
} from "@/lib/joke-catalog"
import { categories, developmentJoke, jokes, type Joke } from "@/lib/jokes"

const archiveJokes = repeatDraws ? [developmentJoke, ...jokes] : jokes

const versionBase = process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? ""

const sparks = Array.from({ length: 30 }, (_, index) => index)

const emptyDraft: Draft = { text: "", category: "" }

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
  const [flipping, setFlipping] = useState(false)
  const [showCardBack, setShowCardBack] = useState(true)
  const [sharedOpen, setSharedOpen] = useState(false)
  const [panel, setPanel] = useState<"submit" | "joke" | null>(null)
  const [archiveJoke, setArchiveJoke] = useState<Joke | null>(null)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [status, setStatus] = useState("")
  const [panelStatus, setPanelStatus] = useState("")
  const [shareLink, setShareLink] = useState("")
  const flipRef = useRef<HTMLDivElement>(null)
  const effects = useRef<HTMLDivElement>(null)
  const jokeStart = useRef<HTMLParagraphElement>(null)
  const cardBack = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const timeline = useRef<gsap.core.Timeline | null>(null)
  const turnCard = useRef<(() => Promise<void>) | null>(null)
  const canReplay = repeatDraws && !sharedJoke
  const opening = game.openings.findLast(
    (entry) =>
      entry.day === day && (!canReplay || entry.slug === developmentJoke.slug)
  )
  const savedJoke = sharedJoke
    ? sharedOpen
      ? sharedJoke
      : undefined
    : archiveJokes.find((entry) => entry.slug === opening?.slug)
  const revealedJoke = savedJoke && getJokeText(savedJoke, catalog)
  const visibleJoke = showCardBack ? undefined : revealedJoke
  const archive = [
    ...new Set(game.openings.map((entry) => entry.slug).reverse()),
  ].flatMap((slug) =>
    archiveJokes
      .filter((entry) => entry.slug === slug)
      .map((entry) => getJokeText(entry, catalog))
  )
  const points = Object.keys(game.ratings).length
  const canFlip = Boolean(sharedJoke || day) && !flipping
  const canDraw = canFlip && (!revealedJoke || canReplay)

  useEffect(() => {
    const updateDay = () => setDay(skopjeDay())
    updateDay()
    const timer = window.setInterval(updateDay, 1000)
    window.addEventListener("focus", updateDay)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener("focus", updateDay)
      timeline.current?.kill()
    }
  }, [])

  function tiltCard(event: PointerEvent<HTMLDivElement>) {
    if (visibleJoke || flipping || event.pointerType !== "mouse") return
    const stage = event.currentTarget
    const bounds = stage.getBoundingClientRect()
    stage.style.setProperty(
      "--tilt-y",
      `${((event.clientX - bounds.left) / bounds.width - 0.5) * 14}deg`
    )
    stage.style.setProperty(
      "--tilt-x",
      `${(0.5 - (event.clientY - bounds.top) / bounds.height) * 12}deg`
    )
  }

  function resetTilt(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.style.removeProperty("--tilt-x")
    event.currentTarget.style.removeProperty("--tilt-y")
  }

  function stopFlip() {
    timeline.current?.kill()
    timeline.current = null
    if (flipRef.current)
      gsap.set(flipRef.current, { clearProps: "transform,opacity" })
    if (effects.current)
      gsap.set(effects.current.children, { clearProps: "transform,opacity" })
  }

  async function reveal() {
    try {
      if (sharedJoke) {
        setSharedOpen(true)
      } else {
        await openDailyCard()
        setDay(skopjeDay())
      }
    } catch {
      setStatus("Не успеа отворањето. Пробај пак.")
      return
    } finally {
      setShowCardBack(false)
    }
  }

  function finishFlip() {
    stopFlip()
    turnCard.current = null
    setFlipping(false)
    window.requestAnimationFrame(() =>
      (cardBack.current ?? jokeStart.current)?.focus({ preventScroll: true })
    )
  }

  function animateFlip(turn: () => void | Promise<void>, direction = 1) {
    const node = flipRef.current
    if (!canFlip || !node || turnCard.current) return

    let task: Promise<void> | undefined
    const turnOnce = () => (task ??= Promise.resolve().then(turn))
    turnCard.current = turnOnce
    setFlipping(true)

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void turnOnce().finally(finishFlip)
      return
    }

    const opening = direction === 1
    const aura = effects.current?.querySelector(".reveal-aura")
    const ring = effects.current?.querySelector(".reveal-ring")
    const particles = effects.current?.querySelectorAll(".reveal-spark")
    const windup = gsap.timeline()
    timeline.current = windup

    if (opening) {
      windup.to(node, {
        y: 8,
        scale: 0.96,
        rotateZ: -4,
        duration: 0.22,
        ease: "power2.inOut",
      })
      if (aura)
        windup.fromTo(
          aura,
          { opacity: 0, scale: 0.65 },
          { opacity: 0.36, scale: 1, duration: 0.42 },
          0
        )
      windup.to(
        node,
        {
          keyframes: [
            { x: -9, rotateZ: -7 },
            { x: 9, rotateZ: 7 },
            { x: -7, rotateZ: -5 },
            { x: 5, rotateZ: 3 },
            { x: 0, rotateZ: 0 },
          ],
          duration: 0.24,
        },
        0.22
      )
    }

    windup.to(node, {
      rotateY: 90 * direction,
      scale: 0.9,
      y: opening ? -12 : 0,
      duration: opening ? 0.23 : 0.22,
      ease: "power3.in",
      onComplete: () => {
        void turnOnce().finally(() => {
          if (turnCard.current !== turnOnce || !timeline.current) return
          const arrival = gsap.timeline({ onComplete: finishFlip }).fromTo(
            node,
            { rotateY: -90 * direction, y: opening ? -12 : 0, scale: 0.9 },
            {
              rotateY: 0,
              y: 0,
              scale: 1,
              duration: opening ? 0.68 : 0.34,
              ease: "back.out(1.9)",
            }
          )
          timeline.current = arrival

          if (!opening) return
          if (aura)
            arrival.fromTo(
              aura,
              { opacity: 0.96, scale: 1.12 },
              { opacity: 0, scale: 1.95, duration: 0.7, ease: "power2.out" },
              0
            )
          if (ring)
            arrival.fromTo(
              ring,
              { opacity: 0.95, scale: 0.36 },
              { opacity: 0, scale: 1.86, duration: 0.66, ease: "power2.out" },
              0
            )
          if (particles?.length) {
            arrival.fromTo(
              particles,
              { opacity: 0.95, x: 0, y: 0, scale: 0.65 },
              {
                x: (index) =>
                  Math.cos(index * 2.39996) * (104 + (index % 5) * 21),
                y: (index) =>
                  Math.sin(index * 2.39996) * (96 + (index % 5) * 19),
                rotation: (index) => index * 31,
                scale: 0.2,
                opacity: 0,
                duration: 0.74,
                ease: "power3.out",
              },
              0.02
            )
          }
        })
      },
    })
  }

  function drawCard() {
    if (!canDraw || turnCard.current) return
    setStatus("")
    setShareLink("")
    setShowCardBack(Boolean(revealedJoke))
    animateFlip(reveal)
  }

  function toggleCard() {
    if (!revealedJoke) {
      drawCard()
      return
    }
    const closing = Boolean(visibleJoke)
    animateFlip(() => setShowCardBack(closing), closing ? -1 : 1)
  }

  function skipFlip() {
    const turn = turnCard.current
    if (!turn) return
    stopFlip()
    void turn().finally(finishFlip)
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

  function openPanel(type: "submit" | "joke", joke?: Joke) {
    returnFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    setPanelStatus("")
    setShareLink("")
    setArchiveJoke(joke ?? null)
    if (type === "submit") setDraft(readDraft() ?? emptyDraft)
    setPanel(type)
  }

  function closePanel() {
    setPanel(null)
    setPanelStatus("")
    setShareLink("")
  }

  function submitDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = draft.text.trim()
    if (!text || !categories.some((category) => category === draft.category)) {
      setPanelStatus("Внеси текст и ознака.")
      return
    }
    setPanelStatus(
      saveDraft({ text, category: draft.category })
        ? "Нацртот е зачуван на овој уред."
        : "Прелистувачот не дозволи зачувување."
    )
  }

  function jokeCopy(joke: Joke, focusJoke = false) {
    return (
      <>
        <div className="joke-tags">
          <Badge variant="secondary">{joke.category}</Badge>
          {joke.warning && joke.warning !== joke.category && (
            <Badge variant="destructive">{joke.warning}</Badge>
          )}
        </div>
        <div className="joke-copy">
          <Quote className="joke-quote" aria-hidden="true" />
          {joke.lines.map((line, index) => (
            <p
              key={index}
              ref={focusJoke && index === 0 ? jokeStart : undefined}
              tabIndex={focusJoke && index === 0 ? -1 : undefined}
            >
              {line}
            </p>
          ))}
        </div>
      </>
    )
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
      <header className="site-header shell">
        <Link href="/" className="wordmark" aria-label="Кажи виц, почетна">
          кажи<span>виц</span>
          <b>.</b>
        </Link>
        <nav aria-label="Главна навигација" className="nav">
          <Link
            href="/"
            aria-current={sharedJoke || collection ? undefined : "page"}
          >
            Дневен виц
          </Link>
          <Link href="/shtek/" aria-current={collection ? "page" : undefined}>
            Штек
          </Link>
        </nav>
        {collection && (
          <Button
            type="button"
            variant="outline"
            className="header-button"
            onClick={() => openPanel("submit")}
            aria-label="Кажи виц"
          >
            <PenLine /> <span>Кажи виц</span>
          </Button>
        )}
      </header>

      <main id="main" className="shell">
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

            <div
              className="hero-stage"
              onPointerMove={tiltCard}
              onPointerLeave={resetTilt}
            >
              <span className="stage-grid" aria-hidden="true" />
              <div className="reveal-effects" ref={effects} aria-hidden="true">
                <span className="reveal-aura" />
                <span className="reveal-ring" />
                {sparks.map((index) => (
                  <span className="reveal-spark" key={index} />
                ))}
              </div>
              <div className="card-tilt" data-idle={!visibleJoke && !flipping}>
                <div className="deck">
                  <div className="card-motion" ref={flipRef}>
                    {visibleJoke ? (
                      <Card
                        className="card-face joke-card"
                        data-testid="revealed-card"
                      >
                        <button
                          type="button"
                          className="card-close"
                          aria-label="Затвори ја картата"
                          disabled={!canFlip}
                          onClick={toggleCard}
                        >
                          <RotateCcw aria-hidden="true" />
                        </button>
                        <Sparkle className="joke-ornament" aria-hidden="true" />
                        <CardContent>{jokeCopy(visibleJoke, true)}</CardContent>
                      </Card>
                    ) : (
                      <button
                        type="button"
                        className="card-face card-back"
                        ref={cardBack}
                        disabled={!canFlip}
                        aria-label={
                          revealedJoke
                            ? "Отвори ја картата повторно"
                            : "Отвори ја картата"
                        }
                        onClick={toggleCard}
                      >
                        <span className="card-frame" aria-hidden="true" />
                        <span className="card-top" aria-hidden="true">
                          <Sparkle /> КВ
                        </span>
                        <Image
                          className="card-art"
                          src={`${versionBase}/card-smile.webp`}
                          alt=""
                          width={768}
                          height={768}
                          preload
                          draggable={false}
                        />
                        <span className="card-label" aria-hidden="true">
                          каживиц.
                        </span>
                        <span className="card-bottom" aria-hidden="true">
                          <Sparkle /> КВ
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
            {(visibleJoke || flipping || (canReplay && revealedJoke)) && (
              <div className="card-feedback">
                {visibleJoke && !sharedJoke && actions(visibleJoke)}
                {visibleJoke && sharedJoke && (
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
                {flipping && (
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
              {!panel && status}
            </p>
          </section>
        )}

        {collection && (
          <section className="archive" aria-labelledby="archive-title">
            <div className="section-heading">
              <h1 id="archive-title">
                Штек<span>.</span>
              </h1>
              <span className="archive-stats">
                {archive.length} {archive.length === 1 ? "карта" : "карти"}{" "}
                <span aria-hidden="true">/</span> {points}{" "}
                {points === 1 ? "поен" : "поени"}
              </span>
            </div>
            {archive.length ? (
              <ul className="archive-cards">
                {archive.map((joke) => {
                  const count = game.openings.filter(
                    (entry) => entry.slug === joke.slug
                  ).length
                  return (
                    <li key={joke.slug}>
                      <button
                        type="button"
                        className="archive-card"
                        onClick={() => openPanel("joke", joke)}
                      >
                        <Badge variant="outline">{joke.category}</Badge>
                        {count > 1 && (
                          <Badge variant="secondary" className="repeat-count">
                            ×{count}
                          </Badge>
                        )}
                        <span className="archive-excerpt">{joke.lines[0]}</span>
                      </button>
                    </li>
                  )
                })}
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
        open={panel !== null}
        onOpenChange={(open) => {
          if (!open) closePanel()
        }}
      >
        <DialogContent
          className="max-h-[calc(100%-2rem)] overflow-y-auto sm:max-w-lg"
          showCloseButton={false}
          finalFocus={returnFocus}
        >
          {panel && (
            <>
              <DialogHeader className="text-center">
                <DialogTitle>
                  {panel === "submit" ? "Кажи виц" : "Од твојот штек"}
                </DialogTitle>
                <DialogClose
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2"
                      aria-label="Затвори"
                    />
                  }
                >
                  <X />
                </DialogClose>
              </DialogHeader>
              {panel === "joke" && archiveJoke && (
                <>
                  <Card className="archive-joke">
                    <CardContent>{jokeCopy(archiveJoke)}</CardContent>
                  </Card>
                  {actions(archiveJoke, true)}
                </>
              )}
              {panel === "submit" && (
                <form className="submission" onSubmit={submitDraft}>
                  <label>
                    Виц
                    <Textarea
                      value={draft.text}
                      required
                      rows={5}
                      maxLength={1600}
                      onChange={(event) =>
                        setDraft({ ...draft, text: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    Категорија
                    <NativeSelect
                      className="w-full"
                      value={draft.category}
                      required
                      onChange={(event) =>
                        setDraft({ ...draft, category: event.target.value })
                      }
                    >
                      <NativeSelectOption value="" disabled>
                        Избери категорија
                      </NativeSelectOption>
                      {categories.map((category) => (
                        <NativeSelectOption key={category}>
                          {category}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </label>
                  <DialogDescription className="draft-note">
                    <CircleHelp aria-hidden="true" /> Оваа верзија чува нацрти
                    на уредот.
                  </DialogDescription>
                  <Button type="submit">
                    <Check /> Зачувај нацрт
                  </Button>
                </form>
              )}
              <p className="modal-status" role="status">
                {panelStatus}
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
