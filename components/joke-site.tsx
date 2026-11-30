"use client"

import gsap from "gsap"
import Image from "next/image"
import Link from "next/link"
import {
  Check,
  CircleHelp,
  Clock3,
  Layers3,
  Link2,
  LockKeyhole,
  PenLine,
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
} from "react"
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
import { categories, jokes, type Joke } from "@/lib/jokes"

const versionBase = process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? ""

const emptyDraft: Draft = { title: "", text: "", category: "" }

export function JokeSite({ sharedJoke }: { sharedJoke?: Joke }) {
  const game = useSyncExternalStore(subscribeGame, readGame, readServerGame)
  const [day, setDay] = useState("")
  const [flipping, setFlipping] = useState(false)
  const [showCardBack, setShowCardBack] = useState(false)
  const [sharedOpen, setSharedOpen] = useState(false)
  const [panel, setPanel] = useState<"submit" | "joke" | null>(null)
  const [archiveJoke, setArchiveJoke] = useState<Joke | null>(null)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [status, setStatus] = useState("")
  const [panelStatus, setPanelStatus] = useState("")
  const [shareLink, setShareLink] = useState("")
  const flipRef = useRef<HTMLDivElement>(null)
  const jokeHeading = useRef<HTMLHeadingElement>(null)
  const cardBack = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const timeline = useRef<gsap.core.Timeline | null>(null)
  const turnCard = useRef<(() => Promise<void>) | null>(null)
  const canReplay = repeatDraws && !sharedJoke
  const opening = game.openings.findLast((entry) => entry.day === day)
  const revealedJoke = sharedJoke
    ? sharedOpen
      ? sharedJoke
      : undefined
    : jokes.find((entry) => entry.slug === opening?.slug)
  const visibleJoke = showCardBack ? undefined : revealedJoke
  const archive = [
    ...new Set(game.openings.map((entry) => entry.slug).reverse()),
  ].flatMap((slug) => jokes.filter((entry) => entry.slug === slug))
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

  function stopFlip() {
    timeline.current?.kill()
    timeline.current = null
    if (flipRef.current)
      gsap.set(flipRef.current, { clearProps: "transform,opacity" })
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
      (cardBack.current ?? jokeHeading.current)?.focus({ preventScroll: true })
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

    timeline.current = gsap.timeline().to(node, {
      rotateY: 90 * direction,
      scale: 0.96,
      duration: 0.28,
      ease: "power2.in",
      onComplete: () => {
        void turnOnce().finally(() => {
          if (turnCard.current !== turnOnce || !timeline.current) return
          timeline.current = gsap
            .timeline({ onComplete: finishFlip })
            .fromTo(
              node,
              { rotateY: -90 * direction, scale: 0.96 },
              { rotateY: 0, scale: 1, duration: 0.52, ease: "back.out(1.4)" }
            )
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
    const title = draft.title.trim()
    const text = draft.text.trim()
    if (
      !title ||
      !text ||
      !categories.some((category) => category === draft.category)
    ) {
      setPanelStatus("Пополнете ги насловот, вицот и категоријата.")
      return
    }
    setPanelStatus(
      saveDraft({ ...draft, title, text })
        ? "Нацртот е зачуван на овој уред."
        : "Прелистувачот не дозволи зачувување."
    )
  }

  function jokeCopy(joke: Joke, focusHeading = false) {
    return (
      <>
        <div className="joke-tags">
          <Badge variant="secondary">{joke.category}</Badge>
          {joke.warning && joke.warning !== joke.category && (
            <Badge variant="destructive">{joke.warning}</Badge>
          )}
        </div>
        <h2
          ref={focusHeading ? jokeHeading : undefined}
          tabIndex={focusHeading ? -1 : undefined}
        >
          {joke.title}
        </h2>
        <div className="joke-copy">
          {joke.lines.map((line, index) => (
            <p key={index}>{line}</p>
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
                size="icon"
                className={value <= rating ? "star selected" : "star"}
                aria-label={value === 1 ? "1 ѕвезда" : `${value} ѕвезди`}
                aria-pressed={value === rating}
                onClick={() => void vote(joke, value, inPanel)}
              >
                <Star />
              </Button>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Копирај линк до вицот"
            onClick={() => void share(joke, inPanel)}
          >
            <Link2 />
          </Button>
        </div>
        {shareLink && (!panel || inPanel) && (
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
        Прескокни до вицот
      </a>
      <header className="site-header shell">
        <Link href="/" className="wordmark" aria-label="Кажи виц, почетна">
          кажи<span>виц</span>
          <b>.</b>
        </Link>
        <nav aria-label="Главна навигација" className="nav">
          <Link href="/" aria-current={sharedJoke ? undefined : "page"}>
            Дневен виц
          </Link>
          <Link href="/#shtek">Штек</Link>
        </nav>
        <Button
          type="button"
          variant="outline"
          className="header-button"
          onClick={() => openPanel("submit")}
          aria-label="Кажи виц"
        >
          <PenLine /> <span>Кажи виц</span>
        </Button>
      </header>

      <main id="main" className="shell">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-content">
            <Badge variant="outline" className="text-sm">
              {sharedJoke ? "Споделен виц" : "Дневен виц"}
            </Badge>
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
            <div className="hero-actions">
              {revealedJoke && !canReplay && (
                <Button
                  size="lg"
                  nativeButton={false}
                  render={<Link href={sharedJoke ? "/" : "#shtek"} />}
                >
                  {sharedJoke ? "Мојот дневен виц" : "Отвори го штекот"}
                </Button>
              )}
              {(!revealedJoke || canReplay) && (
                <Button
                  type="button"
                  size="lg"
                  onClick={drawCard}
                  disabled={!canDraw}
                >
                  <RotateCcw />{" "}
                  {canReplay && revealedJoke
                    ? "Отвори нова карта"
                    : "Преврти ја картата"}
                </Button>
              )}
              {flipping && (
                <Button type="button" variant="link" onClick={skipFlip}>
                  Прескокни
                </Button>
              )}
            </div>
            {!sharedJoke && !canReplay && (
              <p className="next-card">
                <Clock3 /> Нова карта на полноќ
              </p>
            )}
          </div>

          <div className="hero-stage">
            <span className="stage-grid" aria-hidden="true" />
            <div className={visibleJoke ? "deck has-joke" : "deck"}>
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
                    <CardContent>
                      {jokeCopy(visibleJoke, true)}
                      {!sharedJoke && (
                        <>
                          <div className="card-controls">
                            {actions(visibleJoke)}
                          </div>
                          <Button
                            type="button"
                            variant="link"
                            className="relative z-10 mt-2 h-auto px-0"
                            onClick={() => openPanel("submit")}
                          >
                            Знаеш појак? Кажи го.
                          </Button>
                        </>
                      )}
                    </CardContent>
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
            <p className="stage-status" role="status">
              {!panel && status}
            </p>
          </div>
        </section>

        {!sharedJoke && (
          <>
            <section className="action-grid" aria-label="Штек и нови вицеви">
              <a href="#shtek" className="action-tile">
                <span className="tile-icon">
                  <Layers3 />
                </span>
                <span>
                  <strong>Твојот штек</strong>
                  <small>Вицовите што си ги отворил.</small>
                </span>
              </a>
              <button
                type="button"
                className="action-tile submit-tile"
                onClick={() => openPanel("submit")}
              >
                <span className="tile-icon">
                  <PenLine />
                </span>
                <span>
                  <strong>Знаеш појак? Кажи го.</strong>
                  <small>Додај свој виц.</small>
                </span>
              </button>
            </section>

            <section
              className="archive"
              id="shtek"
              aria-labelledby="archive-title"
            >
              <div className="section-heading">
                <h2 id="archive-title">
                  Штек<span>.</span>
                </h2>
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
                          <strong>{joke.title}</strong>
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
                    className="ml-auto"
                    variant="link"
                    nativeButton={false}
                    render={<a href="#main" />}
                  >
                    Назад до картата
                  </Button>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="shell site-footer">
        <Link href="/" className="wordmark" aria-label="Кажи виц, почетна">
          кажи<span>виц</span>
          <b>.</b>
        </Link>
        <span>Македонски хумор · 18+</span>
      </footer>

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
              <DialogHeader>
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
                <div className="archive-joke">
                  {jokeCopy(archiveJoke)}
                  {actions(archiveJoke, true)}
                </div>
              )}
              {panel === "submit" && (
                <form className="submission" onSubmit={submitDraft}>
                  <label>
                    Наслов
                    <Input
                      value={draft.title}
                      required
                      maxLength={80}
                      onChange={(event) =>
                        setDraft({ ...draft, title: event.target.value })
                      }
                    />
                  </label>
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
