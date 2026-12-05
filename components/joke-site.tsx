"use client"

import gsap from "gsap"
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
  Volume2,
  VolumeX,
  X,
} from "lucide-react"
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type PointerEvent,
} from "react"
import { flushSync } from "react-dom"
import {
  animateCaptionWord,
  animateCardWindup,
  animatePackBurst,
  MotionJokeCopy,
  revealSpeed,
} from "@/components/joke-motion"
import { PackArtwork } from "@/components/pack-artwork"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import {
  registerRevealAdjust,
  runRevealInspection,
  type RevealAdjustment,
  type RevealInspection,
} from "@/components/reveal-adjust"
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
import { getJokeVoice, jokeVoice } from "@/lib/joke-voice"

const archiveJokes = repeatDraws ? [developmentJoke, ...jokes] : jokes

const versionBase = process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? ""
const draftPreview = process.env.NEXT_PUBLIC_KAZIVIC_VERSION === "draft"

const setupWordDuration = 0.2 + 0.2 * revealSpeed
const punchlinePause = 0.5
const readingHold = 3
const cardArrivalOffset = 0.16
const cardArrivalDuration = 0.52

const emptyDraft: Draft = { text: "", category: "" }

function findDrawnJoke(game: ReturnType<typeof readGame>, day: string) {
  const opening = game.openings.findLast(
    (entry) =>
      entry.day === day && (!repeatDraws || entry.slug === developmentJoke.slug)
  )
  return archiveJokes.find((entry) => entry.slug === opening?.slug)
}

function inspectionDuration() {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const handoff = reduced
    ? 0
    : (cardArrivalOffset + cardArrivalDuration) / revealSpeed
  return Math.ceil((jokeVoice.duration + readingHold + handoff) * 100) / 100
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
  const [flipping, setFlipping] = useState(false)
  const [motionJoke, setMotionJoke] = useState<Joke>()
  const [inspectionJoke, setInspectionJoke] = useState<Joke>()
  const [muted, setMuted] = useState(false)
  const [showCardBack, setShowCardBack] = useState(true)
  const [sharedOpen, setSharedOpen] = useState(false)
  const [panel, setPanel] = useState<"submit" | "joke" | null>(null)
  const [archiveJoke, setArchiveJoke] = useState<Joke | null>(null)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [status, setStatus] = useState("")
  const [panelStatus, setPanelStatus] = useState("")
  const [shareLink, setShareLink] = useState("")
  const flipRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const inspectionRef = useRef<RevealInspection | null>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const detachVoiceClock = useRef<(() => void) | null>(null)
  const motionText = useRef<HTMLDivElement>(null)
  const jokeStart = useRef<HTMLParagraphElement>(null)
  const cardBack = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const timeline = useRef<gsap.core.Timeline | null>(null)
  const turnCard = useRef<(() => Promise<Joke | undefined>) | null>(null)
  const canReplay = repeatDraws && !sharedJoke
  const savedJoke = sharedJoke
    ? sharedOpen
      ? sharedJoke
      : undefined
    : findDrawnJoke(game, day)
  const revealedJoke = savedJoke && getJokeText(savedJoke, catalog)
  const visibleJoke =
    inspectionJoke ?? (showCardBack ? undefined : revealedJoke)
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
  const onTimelineAdjust = useEffectEvent((adjustment: RevealAdjustment) => {
    const existing = inspectionRef.current
    if (adjustment.kind === "reset") {
      if (existing) finishFlip()
      return
    }
    if (!existing && !canFlip) return

    const review = existing ?? {
      time: 0,
      playing: false,
      rate: 0.5,
      seekPending: true,
    }
    if (adjustment.kind === "seek") {
      review.time = adjustment.seconds
      review.seekPending = true
    } else if (adjustment.kind === "play") {
      review.playing = adjustment.playing
      if (review.playing && review.time >= inspectionDuration() - 0.01) {
        review.time = 0
        review.seekPending = true
      }
    } else {
      review.rate = adjustment.rate
    }

    if (existing) {
      existing.apply?.()
      return
    }
    const joke = getJokeText(developmentJoke, readCatalog())
    if (!getJokeVoice(joke)) return
    inspectionRef.current = review
    animateFlip(
      () => {
        setInspectionJoke(joke)
        return joke
      },
      1,
      joke,
      review
    )
  })

  useEffect(() => {
    const stage = stageRef.current
    const card = flipRef.current
    if (!draftPreview || !canReplay || !stage || !card) return
    return registerRevealAdjust(
      stage,
      card,
      inspectionDuration(),
      onTimelineAdjust
    )
  }, [canReplay])

  useEffect(() => {
    const audio = audioRef.current
    try {
      if (audio)
        audio.muted = localStorage.getItem("kazivic:mute-voice") === "true"
    } catch {
      // The mute control works without browser storage.
    }
    const updateDay = () => setDay(skopjeDay())
    updateDay()
    const timer = window.setInterval(updateDay, 1000)
    window.addEventListener("focus", updateDay)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener("focus", updateDay)
      audio?.pause()
      detachVoiceClock.current?.()
      timeline.current?.kill()
      timeline.current = null
      turnCard.current = null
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

  function stopFlip(continueAudio = false) {
    detachVoiceClock.current?.()
    if (!continueAudio) audioRef.current?.pause()
    timeline.current?.kill()
    timeline.current = null
    if (flipRef.current)
      gsap.set(flipRef.current, { clearProps: "transform,opacity" })
    resetPack()
  }

  function resetPack() {
    const pack = cardBack.current
    if (!pack) return
    gsap.set(pack, { clearProps: "transform" })
    gsap.set(
      pack.querySelectorAll(
        ".pack-shell, .pack-piece, .pack-burst-light, .pack-halo, .pack-seam, .pack-spark"
      ),
      {
        clearProps: "transform,opacity,visibility,--pack-inflation,--pack-width,--pack-height",
      }
    )
  }

  async function reveal() {
    try {
      let joke = sharedJoke
      if (sharedJoke) {
        setSharedOpen(true)
      } else {
        await openDailyCard()
        const today = skopjeDay()
        setDay(today)
        joke = findDrawnJoke(readGame(), today)
      }
      return joke && getJokeText(joke, readCatalog())
    } catch {
      setStatus("Не успеа отворањето. Пробај пак.")
      return
    } finally {
      setShowCardBack(false)
    }
  }

  function finishFlip(continueAudio = false) {
    stopFlip(continueAudio)
    const inspected = inspectionRef.current
    inspectionRef.current = null
    turnCard.current = null
    setMotionJoke(undefined)
    setInspectionJoke(undefined)
    setFlipping(false)
    if (inspected) return
    window.requestAnimationFrame(() =>
      (cardBack.current ?? jokeStart.current)?.focus({ preventScroll: true })
    )
  }

  function animateFlip(
    turn: () => Joke | undefined | Promise<Joke | undefined>,
    direction = 1,
    expectedJoke?: Joke,
    inspection?: RevealInspection
  ) {
    const node = flipRef.current
    if (!canFlip || !node || turnCard.current) return

    let task: Promise<Joke | undefined> | undefined
    const turnOnce = () => (task ??= Promise.resolve().then(turn))
    turnCard.current = turnOnce
    setFlipping(true)

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    const opening = direction === 1
    const pack = cardBack.current
    const burstPack = opening && !reduced && !inspection ? pack : null
    const audio = getJokeVoice(expectedJoke) && audioRef.current
    function playVoice(start: number) {
      if (!audio) return Promise.resolve(false)
      audio.playbackRate = 1
      audio.currentTime = start
      return audio.play().then(
        () => true,
        () => false
      )
    }
    audioRef.current?.pause()
    // The burst has its own timing. Keep a short lead-in from the recording
    // after it clears, with the caption clock still using the original cues.
    const playback = !inspection && !burstPack ? playVoice(0) : undefined

    if (reduced && !audio) {
      void turnOnce().finally(finishFlip)
      return
    }

    const windup = gsap.timeline()
    timeline.current = windup

    if (burstPack) {
      animatePackBurst(windup, burstPack)
    } else {
      if (opening && !reduced && !inspection) animateCardWindup(windup, node)
      windup.to(node, {
        rotateY: 90 * direction,
        scale: 0.9,
        y: opening ? -12 : 0,
        duration: reduced || inspection ? 0 : opening ? 0.14 : 0.22,
        ease: "power3.in",
      })
    }
    windup.call(() => {
      void turnOnce().then((joke) => {
        if (turnCard.current !== turnOnce || !timeline.current) return
        const voice = getJokeVoice(joke)
        const arrival = gsap.timeline({
          paused: Boolean(voice),
          onComplete:
            inspection && voice ? undefined : () => finishFlip(Boolean(voice)),
        })
        timeline.current = arrival

        if (!joke) {
          resetPack()
          arrival.fromTo(
            node,
            { rotateY: -90 * direction, scale: 0.9 },
            {
              rotateY: 0,
              y: 0,
              scale: 1,
              duration: 0.34,
              ease: "back.out(1.9)",
            }
          )
          return
        }

        gsap.set(node, { opacity: 0, rotateY: 0, y: 0, scale: 1 })
        flushSync(() => setMotionJoke(joke))
        const text = motionText.current
        const punch = text?.querySelector(".motion-punch")
        if (!text || !punch) {
          finishFlip()
          return
        }

        const setup = text.querySelectorAll(".motion-setup .motion-word")
        const words = punch.querySelectorAll(".motion-word")
        arrival.timeScale(revealSpeed)
        if (voice) {
          const subtitleWords = [...setup, ...words]
          voice.cues.forEach((cue, index) => {
            animateCaptionWord(arrival, subtitleWords[index], cue, reduced)
          })
        } else if (setup.length) {
          arrival.fromTo(
            setup,
            { opacity: 0, y: 16, scale: 0.86, filter: "blur(4px)" },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              filter: "blur(0px)",
              duration: setupWordDuration,
              stagger: { amount: 0.3 },
              ease: "power3.out",
            },
            0
          )
        }
        if (!voice) {
          arrival
            .addLabel(
              "punchline",
              arrival.duration() + punchlinePause * revealSpeed
            )
            .fromTo(
              words,
              { opacity: 0, y: 14 },
              {
                opacity: 1,
                y: 0,
                duration: 0.16,
                stagger: { amount: 0.14 },
                ease: "power3.out",
              },
              "punchline"
            )
        }
        arrival.addLabel(
          "land",
          Math.max(arrival.duration(), (voice?.duration ?? 0) * revealSpeed) +
            readingHold * revealSpeed
        )
        if (reduced) {
          arrival
            .set(text, { opacity: 0 }, "land")
            .set(node, { opacity: 1 }, "land")
        } else {
          arrival
            .to(
              text,
              {
                scale: 0.52,
                y: () => {
                  const target = node
                    .querySelector(".joke-copy")
                    ?.getBoundingClientRect()
                  const source = text.getBoundingClientRect()
                  return target
                    ? target.top +
                        target.height / 2 -
                        source.top -
                        source.height / 2
                    : 0
                },
                opacity: 0,
                duration: 0.64,
                ease: "power2.inOut",
              },
              "land"
            )
            .fromTo(
              node,
              { opacity: 0, scale: 0.93 },
              {
                opacity: 1,
                scale: 1,
                duration: cardArrivalDuration,
                ease: "power2.out",
              },
              `land+=${cardArrivalOffset}`
            )
        }

        if (inspection && voice) {
          detachVoiceClock.current = runRevealInspection(
            inspection,
            arrival,
            revealSpeed,
            audio ?? null
          )
        } else if (voice) {
          void (playback ?? playVoice(0.74)).then((playing) => {
            if (timeline.current !== arrival) return
            if (!audio || !playing) {
              arrival.play()
              return
            }
            const syncAudio = () => {
              arrival.time(audio.currentTime * revealSpeed)
              if (audio.ended || audio.paused || audio.error) {
                detachVoiceClock.current?.()
                arrival.play()
              }
            }
            detachVoiceClock.current = () => {
              gsap.ticker.remove(syncAudio)
              detachVoiceClock.current = null
            }
            gsap.ticker.add(syncAudio)
            syncAudio()
          })
        }
      })
    })
  }

  function drawCard() {
    if (!canDraw || turnCard.current) return
    setStatus("")
    setShareLink("")
    if (visibleJoke) flushSync(() => setShowCardBack(true))
    const expectedJoke = sharedJoke ?? (canReplay ? developmentJoke : undefined)
    animateFlip(reveal, 1, expectedJoke && getJokeText(expectedJoke, catalog))
  }

  function toggleCard() {
    if (!revealedJoke) {
      drawCard()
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

  function skipFlip() {
    const turn = turnCard.current
    if (!turn) return
    stopFlip()
    void turn().finally(finishFlip)
  }

  function toggleMute() {
    const audio = audioRef.current
    if (!audio) return
    audio.muted = !audio.muted
    try {
      localStorage.setItem("kazivic:mute-voice", String(audio.muted))
    } catch {
      // The mute control works without browser storage.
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
      <SiteHeader
        current={collection ? "/shtek/" : sharedJoke ? undefined : "/"}
      >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={muted ? "Вклучи звук" : "Исклучи звук"}
          title={muted ? "Вклучи звук" : "Исклучи звук"}
          onClick={toggleMute}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </Button>
        <audio
          ref={audioRef}
          src={`${versionBase}/${jokeVoice.file}`}
          preload="auto"
          onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
        />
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
      </SiteHeader>

      <main id="main" className="shell">
        {!collection && (
          <section className="hero" aria-labelledby="hero-title">
            <div className="hero-content">
              <h1 id="hero-title">
                {sharedJoke ? "Ти пратија" : "Отвори"} <em>виц.</em>
              </h1>
              <p className="hero-description">
                {sharedJoke
                  ? "Отвори го пакетчето да видиш што ти пратиле."
                  : canReplay
                    ? "Отвори го пакетчето и види што ти се паднало."
                    : "Една карта на ден. Отвори го пакетчето и види што ти се паднало."}
              </p>
              {!sharedJoke && !canReplay && (
                <p className="next-card">
                  <Clock3 /> Нова карта на полноќ
                </p>
              )}
            </div>

            <div
              className="hero-stage"
              ref={stageRef}
              onPointerMove={tiltCard}
              onPointerLeave={resetTilt}
            >
              <span className="stage-grid" aria-hidden="true" />
              {motionJoke && (
                <div
                  className="motion-joke"
                  ref={motionText}
                  aria-hidden="true"
                >
                  <MotionJokeCopy joke={motionJoke} />
                </div>
              )}
              <div className="card-tilt" data-idle={!visibleJoke && !flipping}>
                <div className="deck">
                  <div className="card-motion" ref={flipRef}>
                    {visibleJoke ? (
                      <Card
                        className="card-face joke-card"
                        data-testid="revealed-card"
                        aria-hidden={flipping || undefined}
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
                        className="card-face pack-trigger"
                        ref={cardBack}
                        disabled={!canFlip}
                        aria-label={
                          revealedJoke
                            ? "Отвори ја картата повторно"
                            : "Отвори го пакетчето"
                        }
                        onClick={toggleCard}
                      >
                        <span className="pack-halo" aria-hidden="true" />
                        <span className="pack-shell" aria-hidden="true">
                          <span className="pack-reverse" />
                          <span className="pack-edge pack-edge-left" />
                          <span className="pack-edge pack-edge-right" />
                          <span className="pack-edge pack-edge-top" />
                          <span className="pack-edge pack-edge-bottom" />
                          <span className="card-back pack-surface">
                            <PackArtwork preload />
                            <span className="pack-seam" />
                          </span>
                        </span>
                        <span className="pack-fragments" aria-hidden="true">
                          {Array.from({ length: 4 }, (_, index) => (
                            <span key={index} className="card-back pack-piece">
                              <PackArtwork />
                            </span>
                          ))}
                        </span>
                        <span className="pack-burst-light" aria-hidden="true" />
                        {Array.from({ length: 14 }, (_, index) => (
                          <span
                            key={index}
                            className="pack-spark"
                            aria-hidden="true"
                          />
                        ))}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
            {(visibleJoke || flipping || (canReplay && revealedJoke)) && (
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
                {flipping && !inspectionJoke && (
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
