"use client"

import { useLayoutEffect, useRef, useSyncExternalStore, type PointerEvent } from "react"
import { MotionJokeCopy } from "@/components/joke-motion"
import { JokeCardFace } from "@/components/joke-card-face"
import { PackArtwork, PackBurstArtwork } from "@/components/pack-artwork"
import type { useCardFlip } from "@/components/use-card-flip"
import { usesPackArtwork, usesPressurePop, usesRarityBurst } from "@/lib/card-animation"
import { jokeVoice } from "@/lib/joke-voice"
import { readCatalog, readServerCatalog, subscribeCatalog } from "@/lib/joke-catalog"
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

export function CardStage({
  flip,
  joke,
  onToggle,
  artwork,
  preload,
  trackViewport = false,
  archived = false,
  loading = false,
  openLabel,
  closeLabel,
  remainingBehind = 0,
  nextArtwork,
}: {
  flip: ReturnType<typeof useCardFlip>
  joke: Joke | undefined
  onToggle: () => void
  artwork?: string
  preload?: boolean
  trackViewport?: boolean
  archived?: boolean
  loading?: boolean
  openLabel: string
  closeLabel?: string
  remainingBehind?: number
  nextArtwork?: string
}) {
  const {
    animation,
    bindAudio,
    motionJoke,
    packReveal,
    motionText,
    canFlip,
    flipping,
    flyingToArchive,
    flipRef,
    effects,
    jokeStart,
    cardBack,
  } = flip
  const stageRef = useRef<HTMLDivElement>(null)
  const catalog = useSyncExternalStore(subscribeCatalog, readCatalog, readServerCatalog)
  const idle = !joke && !flipping && !archived
  const showPack = usesPackArtwork(animation) && !flyingToArchive
  const rarityBurst = usesRarityBurst(animation)
  const faceJoke = joke ?? packReveal?.preview

  useLayoutEffect(() => {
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
          1.2 * viewportOffset(
            mouseX,
            bounds.left + bounds.width / 2,
            window.innerWidth
          ),
          1.2 * viewportOffset(
            mouseY,
            bounds.top + bounds.height / 2,
            window.innerHeight
          )
        )
      })
    }

    window.addEventListener("pointermove", track, { passive: true })
    const initialTilt = getComputedStyle(stage)
    for (const axis of ["--tilt-x", "--tilt-y"]) {
      const value = initialTilt.getPropertyValue(axis)
      if (value) stage.style.setProperty(axis, value)
    }
    window.dispatchEvent(new Event("vidivic:tilt-ready"))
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
      data-flying-to-archive={flyingToArchive || undefined}
      data-archived={archived || undefined}
      data-card-loading={loading || undefined}
      onPointerMove={trackViewport ? undefined : tilt}
      onPointerLeave={trackViewport ? undefined : resetTilt}
    >
      <span className="stage-grid" aria-hidden="true" />
      {animation !== "v1" && (
        <audio ref={bindAudio} src={`/${jokeVoice.file}`} preload="auto" />
      )}
      {motionJoke && catalog[motionJoke.slug]?.tag !== "Disabled" && !catalog[motionJoke.slug]?.deleted && (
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
      <div className="card-tilt" data-idle={idle} data-stack-tucked={(Boolean(joke) && !flyingToArchive) || undefined}>
        {remainingBehind > 1 && <span className="stack-card stack-card-left" aria-hidden="true" />}
        {remainingBehind > 0 && <span className="stack-card stack-card-right" aria-hidden="true" />}
        {flyingToArchive && nextArtwork && (
          <div className="card-back card-face next-card-back" aria-hidden="true">
            <PackArtwork artwork={nextArtwork} preload />
          </div>
        )}
        <div className="deck">
          <div className="card-motion" ref={flipRef} data-pack-reveal={Boolean(packReveal) || undefined}>
            {faceJoke && (
              <JokeCardFace
                joke={faceJoke}
                actionLabel={closeLabel}
                onAction={onToggle}
                disabled={!canFlip}
                hidden={flipping}
                focusRef={jokeStart}
                testId="revealed-card"
              />
            )}
            {(!joke || packReveal) && (
              <button
                type="button"
                className={`card-face ${showPack ? "pack-trigger" : "card-back"}`}
                data-rarity-burst={(showPack && rarityBurst) || undefined}
                ref={cardBack}
                disabled={!canFlip}
                aria-label={openLabel}
                onClick={onToggle}
              >
                {showPack ? (
                  <PackBurstArtwork
                    artwork={artwork}
                    preload={preload}
                    rarityBurst={rarityBurst}
                    pressurePop={usesPressurePop(animation)}
                  />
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
