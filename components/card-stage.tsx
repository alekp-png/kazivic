"use client"

import { Quote, RotateCcw, Sparkle } from "lucide-react"
import { useEffect, useRef, type PointerEvent, type Ref } from "react"
import { MotionJokeCopy } from "@/components/joke-motion"
import { CollectedCardArtwork, PackArtwork, PackBurstArtwork } from "@/components/pack-artwork"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import type { useCardFlip } from "@/components/use-card-flip"
import { useCardDesign } from "@/lib/card-design"
import { jokeVoice } from "@/lib/joke-voice"
import type { Joke } from "@/lib/jokes"

const sparks = Array.from({ length: 30 }, (_, index) => index)

function setTilt(stage: HTMLElement, horizontal: number, vertical: number) {
  stage.style.setProperty("--tilt-y", `${horizontal * 7}deg`)
  stage.style.setProperty("--tilt-x", `${vertical * -6}deg`)
}

function clearTilt(stage: HTMLElement) {
  stage.style.removeProperty("--tilt-x")
  stage.style.removeProperty("--tilt-y")
}

function viewportOffset(position: number, center: number, extent: number) {
  const anchor = center > 0 && center < extent ? center : extent / 2
  const offset = position - anchor
  return Math.max(
    -1,
    Math.min(1, offset / (offset < 0 ? anchor : extent - anchor))
  )
}

function JokeCopy({
  joke,
  focusRef,
  withOrnaments,
}: {
  joke: Joke
  focusRef?: Ref<HTMLParagraphElement>
  withOrnaments: boolean
}) {
  return (
    <>
      {withOrnaments && (
        <div className="joke-tags">
          <Badge variant="secondary">{joke.category}</Badge>
          {joke.warning && joke.warning !== joke.category && (
            <Badge variant="destructive">{joke.warning}</Badge>
          )}
        </div>
      )}
      <div className="joke-copy">
        {withOrnaments && <Quote className="joke-quote" aria-hidden="true" />}
        {joke.lines.map((line, index) => (
          <p
            key={index}
            ref={index === 0 ? focusRef : undefined}
            tabIndex={focusRef && index === 0 ? -1 : undefined}
          >
            {line}
          </p>
        ))}
      </div>
    </>
  )
}

export function CardStage({
  flip,
  joke,
  collectible,
  onToggle,
  artwork,
  preload,
  trackViewport = false,
  stashed = false,
  openLabel,
  closeLabel,
}: {
  flip: ReturnType<typeof useCardFlip>
  joke: Joke | undefined
  collectible?: Joke["collectible"]
  onToggle: () => void
  artwork?: string
  preload?: boolean
  trackViewport?: boolean
  stashed?: boolean
  openLabel: string
  closeLabel?: string
}) {
  const design = useCardDesign()
  const {
    animation,
    bindAudio,
    motionJoke,
    motionText,
    canFlip,
    flipping,
    stashing,
    flipRef,
    effects,
    jokeStart,
    cardBack,
  } = flip
  const stageRef = useRef<HTMLDivElement>(null)
  const idle = !joke && !flipping && !stashed
  const hasFigmaTextFace = design === "v1" && Boolean(joke?.collectible)
  const discoveredBack = stashing ? collectible : undefined
  const showPack = animation === "v3" && !stashing

  useEffect(() => {
    const stage = stageRef.current
    if (!trackViewport || !idle || !stage) return

    let frame = 0
    let mouseX = 0
    let mouseY = 0

    function reset() {
      window.cancelAnimationFrame(frame)
      frame = 0
      if (stage) clearTilt(stage)
    }

    function track(event: globalThis.PointerEvent) {
      if (!stage || event.pointerType !== "mouse") return
      mouseX = event.clientX
      mouseY = event.clientY
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        const bounds = stage.getBoundingClientRect()
        setTilt(
          stage,
          viewportOffset(
            mouseX,
            bounds.left + bounds.width / 2,
            window.innerWidth
          ),
          viewportOffset(
            mouseY,
            bounds.top + bounds.height / 2,
            window.innerHeight
          )
        )
      })
    }

    window.addEventListener("pointermove", track, { passive: true })
    window.addEventListener("blur", reset)
    document.documentElement.addEventListener("pointerleave", reset)
    return () => {
      window.removeEventListener("pointermove", track)
      window.removeEventListener("blur", reset)
      document.documentElement.removeEventListener("pointerleave", reset)
      reset()
    }
  }, [idle, trackViewport])

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (!idle || event.pointerType !== "mouse") return
    const stage = event.currentTarget
    const bounds = stage.getBoundingClientRect()
    setTilt(
      stage,
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      ((event.clientY - bounds.top) / bounds.height) * 2 - 1
    )
  }

  function resetTilt(event: PointerEvent<HTMLDivElement>) {
    clearTilt(event.currentTarget)
  }

  return (
    <div
      className="hero-stage"
      ref={stageRef}
      data-home-card={trackViewport || undefined}
      data-stashing={stashing || undefined}
      data-stashed={stashed || undefined}
      onPointerMove={trackViewport ? undefined : tilt}
      onPointerLeave={trackViewport ? undefined : resetTilt}
    >
      <span className="stage-grid" aria-hidden="true" />
      {animation !== "v1" && (
        <audio ref={bindAudio} src={`/${jokeVoice.file}`} preload="auto" />
      )}
      {motionJoke && (
        <div className="motion-joke" ref={motionText} aria-hidden="true">
          <MotionJokeCopy joke={motionJoke} />
        </div>
      )}
      <div className="reveal-effects" ref={effects} aria-hidden="true">
        <span className="reveal-aura" />
        <span className="reveal-ring" />
        {sparks.map((index) => (
          <span className="reveal-spark" key={index} />
        ))}
      </div>
      <div className="card-tilt" data-idle={idle}>
        <div className="deck">
          <div className="card-motion" ref={flipRef}>
            {joke ? (
              <Card
                className="card-face joke-card"
                data-card-design={design}
                data-collectible-text-face={hasFigmaTextFace || undefined}
                data-testid="revealed-card"
                aria-hidden={flipping || undefined}
              >
                {closeLabel && (
                  <button
                    type="button"
                    className="card-close"
                    aria-label={closeLabel}
                    disabled={!canFlip}
                    onClick={onToggle}
                  >
                    {!hasFigmaTextFace && <RotateCcw aria-hidden="true" />}
                  </button>
                )}
                {!hasFigmaTextFace && (
                  <Sparkle className="joke-ornament" aria-hidden="true" />
                )}
                <CardContent>
                  <JokeCopy
                    joke={joke}
                    focusRef={jokeStart}
                    withOrnaments={!hasFigmaTextFace}
                  />
                </CardContent>
              </Card>
            ) : (
              <button
                type="button"
                className={`card-face ${showPack ? "pack-trigger" : "card-back"}${discoveredBack ? " collected-card-back" : ""}`}
                ref={cardBack}
                disabled={!canFlip}
                aria-label={openLabel}
                onClick={onToggle}
              >
                {discoveredBack ? (
                  <CollectedCardArtwork collectible={discoveredBack} />
                ) : showPack ? (
                  <PackBurstArtwork artwork={artwork} preload={preload} />
                ) : (
                  <PackArtwork artwork={artwork} preload={preload} />
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
