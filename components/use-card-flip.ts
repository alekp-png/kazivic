"use client"

import gsap from "gsap"
import { useCallback, useEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import {
  animateCaptionWord,
  animateCardWindup,
  animatePackBurst,
  animateViewportBurst,
  revealSpeed,
} from "@/components/joke-motion"
import { usesPressurePop, usesRarityBurst, type CardAnimation } from "@/lib/card-animation"
import { readCardTilt } from "@/lib/card-tilt"
import { readStrokeEasing } from "@/lib/stroke-easing"
import { getJokeVoice } from "@/lib/joke-voice"
import { readLineLoad } from "@/lib/line-load"
import { readSwellingEase } from "@/lib/swelling-ease"
import type { Joke } from "@/lib/jokes"

const setupWordDuration = 0.2 + 0.2 * revealSpeed
const punchlinePause = 0.5
const readingHold = 3
const cardArrivalOffset = 0.16
const cardArrivalDuration = 0.52
const archiveHold = 0.2
const burstRevealLead = 0.5

function matchPackOutline(outline: SVGSVGElement, innerStroke: SVGSVGElement) {
  const surface = outline.parentElement?.querySelector(".pack-surface")
  if (!surface) return
  const width = outline.clientWidth
  const height = outline.clientHeight
  const radius = Number.parseFloat(getComputedStyle(surface).borderTopLeftRadius)
  const strokeWidth = innerStroke.clientWidth * 0.004
  const [leftPath, rightPath] = outline.querySelectorAll("path")
  outline.setAttribute("stroke-width", String(strokeWidth))

  for (const [path, edge, corner, sweep] of [
    [leftPath, 0.5, radius, 1],
    [rightPath, width - 0.5, width - radius, 0],
  ] as const) {
    const arcRadius = radius - 0.5
    path.setAttribute("d", [
      `M${width / 2} ${height - 0.5} H${corner}`,
      `A${arcRadius} ${arcRadius} 0 0 ${sweep} ${edge} ${height - radius}`,
      `V${radius} A${arcRadius} ${arcRadius} 0 0 ${sweep} ${corner} 0.5`,
      `H${width / 2}`,
    ].join(" "))
  }
}

type Turn = () => Joke | undefined | Promise<Joke | undefined>
type PendingTurn = () => Promise<Joke | undefined>

export function useCardFlip(enabled: boolean, selection: CardAnimation) {
  const [flipping, setFlipping] = useState(false)
  const [flyingToArchive, setFlyingToArchive] = useState(false)
  const [activeAnimation, setActiveAnimation] = useState<CardAnimation | null>(
    null
  )
  const [motionJoke, setMotionJoke] = useState<Joke>()
  const [packReveal, setPackReveal] = useState<{ preview?: Joke } | null>(null)
  const animation = activeAnimation ?? selection
  const motionText = useRef<HTMLDivElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const detachVoiceClock = useRef<(() => void) | null>(null)
  const bindAudio = useCallback((audio: HTMLAudioElement | null) => {
    if (!audio) audioRef.current?.pause()
    audioRef.current = audio
  }, [])
  const flipRef = useRef<HTMLDivElement>(null)
  const effects = useRef<HTMLDivElement>(null)
  const jokeStart = useRef<HTMLParagraphElement>(null)
  const cardBack = useRef<HTMLButtonElement>(null)
  const timeline = useRef<gsap.core.Timeline | null>(null)
  const turnCard = useRef<PendingTurn | null>(null)
  const canFlip = enabled && !flipping

  useEffect(
    () => () => {
      detachVoiceClock.current?.()
      timeline.current?.kill()
      timeline.current = null
      turnCard.current = null
    },
    []
  )

  function stopFlip() {
    detachVoiceClock.current?.()
    audioRef.current?.pause()
    timeline.current?.kill()
    timeline.current = null
    if (flipRef.current)
      gsap.set(flipRef.current, {
        clearProps: "transform,opacity,--pack-face-visibility,--pack-face-filter,--pack-face-rotation",
      })
    if (effects.current)
      gsap.set(effects.current.children, { clearProps: "transform,opacity" })
    resetPack()
  }

  function resetPack() {
    const pack = cardBack.current
    if (!pack?.classList.contains("pack-trigger")) return
    gsap.set(pack, { clearProps: "transform" })
    const lineLoadElements = pack.querySelectorAll(".pack-inner-stroke, .pack-outline-stroke, .pack-ornament-accent")
    if (lineLoadElements.length) gsap.set(lineLoadElements, { clearProps: "opacity,filter" })
    pack.querySelector<HTMLElement>(".pack-artwork-tint")?.style.removeProperty("clip-path")
    pack.querySelectorAll(":is(.pack-inner-stroke, .pack-outline-stroke) path")
      .forEach((path) => path.setAttribute("stroke-dashoffset", "1"))
    const displacement = pack.querySelector(".pack-inflation-filter feDisplacementMap")
    if (displacement) {
      displacement.setAttribute("scale", "0")
      pack.querySelector<HTMLElement>(".pack-surface")?.style.removeProperty("filter")
    }
    gsap.set(
      pack.querySelectorAll(
        ".pack-shell, .pack-piece, .pack-burst-light, .pack-halo, .pack-seam, .pack-spark"
      ),
      {
        clearProps:
          "transform,opacity,visibility,--pack-inflation,--pack-width,--pack-height",
      }
    )
  }

  function finishFlip(focusTarget?: HTMLElement) {
    stopFlip()
    turnCard.current = null
    setFlipping(false)
    setFlyingToArchive(false)
    setActiveAnimation(null)
    setMotionJoke(undefined)
    setPackReveal(null)
    window.requestAnimationFrame(() =>
      (focusTarget ?? cardBack.current ?? jokeStart.current)?.focus({
        preventScroll: true,
      })
    )
  }

  function sendToArchive(target: HTMLAnchorElement, onArrive: () => void) {
    const node = flipRef.current
    if (!canFlip || !node || timeline.current) return

    const complete = () => flushSync(() => {
      onArrive()
      finishFlip(target)
    })
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      complete()
      return
    }

    setFlipping(true)
    setFlyingToArchive(true)
    const card = node.getBoundingClientRect()
    const tab = target.getBoundingClientRect()
    const flight = gsap.timeline({ delay: archiveHold, onComplete: complete })
    timeline.current = flight
    flight.to(node, {
      x: tab.left + (tab.width - card.width) / 2 - card.left,
      y: tab.top + (tab.height - card.height) / 2 - card.top,
      scale: 0.075,
      rotateZ: -8,
      duration: 0.8,
      ease: "power2.inOut",
    })
    flight.to(node, { opacity: 0, duration: 0.12 }, "-=0.12")
  }

  function animateFlip(
    turn: Turn,
    direction = 1,
    expectedJoke?: Joke
  ) {
    const node = flipRef.current
    if (!canFlip || !node || turnCard.current) return false

    let task: Promise<Joke | undefined> | undefined
    const turnOnce = () => (task ??= Promise.resolve().then(turn))
    turnCard.current = turnOnce
    setFlipping(true)
    setActiveAnimation(selection)

    if (direction === 1 && (selection === "v2" || selection === "v3")) {
      animateCinematic(node, turnOnce, selection, expectedJoke)
      return true
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void turnOnce().finally(() => finishFlip())
      return true
    }

    const opening = direction === 1
    const rarityBurst = usesRarityBurst(selection)
    const rarityPack = opening && rarityBurst ? cardBack.current : null
    const pressurePop = usesPressurePop(selection)
    const flipHeight = opening ? -44 : 0
    const aura = effects.current?.querySelector(".reveal-aura")
    const ring = effects.current?.querySelector(".reveal-ring")
    const particles = effects.current?.querySelectorAll(".reveal-spark")
    const windup = gsap.timeline()
    timeline.current = windup

    if (opening) {
      const traceDuration = selection === "tilted-pop" ? 0.49 : pressurePop ? 0.7 : 0.52
      const innerStroke = rarityPack?.querySelector<SVGSVGElement>(".pack-inner-stroke")
      const lineLoad = readLineLoad()
      const outline = lineLoad === "v2" || lineLoad === "v3" ? rarityPack?.querySelector<SVGSVGElement>(".pack-outline-stroke") : null
      if (rarityPack && innerStroke) {
        if (outline) matchPackOutline(outline, innerStroke)
        const stroke = outline ?? innerStroke
        const ornamentStep = selection === "tilted-pop" ? 0.07 : 0.1
        const traceStart = ornamentStep * 2
        windup.set(rarityPack.querySelectorAll('.pack-ornament-accent[data-ornament-part="star"]'), { opacity: 1 }, 0)
        windup.set(rarityPack.querySelectorAll('.pack-ornament-accent:not([data-ornament-part="star"])'), { opacity: 1 }, ornamentStep)
        const ease = pressurePop
          ? (progress: number) => gsap.parseEase(`${readStrokeEasing()}.inOut`)(progress)
          : "sine.inOut"
        if (lineLoad === "v4") {
          windup.to(rarityPack.querySelectorAll(".pack-artwork-tint"), {
            clipPath: "inset(0% 0 0 0)",
            duration: traceDuration,
            ease,
          }, traceStart)
        } else {
          windup.set(stroke, { opacity: 1 }, traceStart)
          windup.to(stroke.querySelectorAll("path"), {
            attr: { "stroke-dashoffset": 0 },
            duration: traceDuration,
            ease,
          }, traceStart)
        }
        if (lineLoad === "v3") {
          windup.to(stroke, {
            opacity: 0,
            duration: selection === "tilted-pop" ? 0.14 : 0.2,
            ease: "none",
          }, traceStart + traceDuration)
        }
      }
      if (!pressurePop) {
        const shakeStart = windup.duration()
        windup.to(node, {
          y: 22,
          scale: 0.96,
          rotateZ: -4,
          duration: 0.22,
          ease: "power2.inOut",
        })
        if (aura && !rarityBurst)
          windup.fromTo(
            aura,
            { opacity: 0, scale: 0.65 },
            { opacity: 0.36, scale: 1, duration: 0.42 },
            shakeStart
          )
        windup.to(
          node,
          {
            keyframes: [
              { x: -18, rotateZ: -12 },
              { x: 18, rotateZ: 12 },
              { x: -14, rotateZ: -9 },
              { x: 9, rotateZ: 6 },
              { x: 0, rotateZ: 0 },
            ],
            duration: 0.24,
          },
          shakeStart + 0.22
        )
      }
      if (rarityPack) {
        const tiltedPop = selection === "tilted-pop"
        const duringSwell = selection === "v7"
        const quickPop = selection === "v5" || selection === "v8"
        const swellStart = windup.duration()
        const swellDuration = tiltedPop ? 0.8 * 0.7 : duringSwell ? 0.9 : selection === "v8" ? 0.8 : quickPop ? 0.7 : 0.5
        if (tiltedPop) windup.timeScale(0.7)
        const tilt = tiltedPop || duringSwell ? readCardTilt() : undefined
        animateViewportBurst(
          windup,
          rarityPack,
          swellDuration,
          swellStart,
          pressurePop ? {
            host: node,
            tilt,
            swellMultiplier: tiltedPop ? 1.21 : quickPop ? 1.2 : undefined,
            swellEase: quickPop ? readSwellingEase() : undefined,
            tiltSettle: duringSwell ? { hold: 0.1, duration: 0.6 } : undefined,
          } : undefined
        )
        if (selection === "v8") {
          const trembleDuration = 0.3
          windup.to(rarityPack, {
            keyframes: {
              x: [0, -2.535, 3.38, -4.225, 4.225, 0],
              rotateZ: [0, -1.64775, 2.30685, -2.96595, 2.96595, 0],
              easeEach: "sine.inOut",
            },
            duration: trembleDuration,
          }, `viewport-burst-=${trembleDuration}`)
        }
        if (tilt) {
          const tiltStart = duringSwell ? swellStart - 0.2 : swellStart
          windup.to(rarityPack, {
            rotateX: tilt.x,
            rotateY: tilt.y,
            rotateZ: tilt.z,
            duration: swellDuration,
            ease: "sine.inOut",
          }, tiltStart)
        }
        if (pressurePop) {
          setPackReveal({ preview: expectedJoke })
          windup.set(node, { "--pack-face-visibility": "visible" }, "viewport-burst")
          windup.call(() => { void turnOnce() }, [], "viewport-burst")
          windup.call(() => {
            void turnOnce().finally(() => {
              if (timeline.current === windup) flushSync(() => finishFlip())
            })
          })
          return true
        }
      }
    }

    windup.to(node, {
      rotateY: 90 * direction,
      scale: 0.9,
      y: flipHeight,
      duration: opening ? 0.23 : 0.22,
      ease: "power3.in",
      onComplete: () => {
        void turnOnce().finally(() => {
          if (turnCard.current !== turnOnce || !timeline.current) return
          if (rarityPack) windup.kill()
          const arrival = gsap.timeline({
            onComplete: finishFlip,
          }).fromTo(
            node,
            { rotateY: -90 * direction, y: flipHeight, scale: 0.9 },
            {
              rotateY: 0,
              y: 0,
              scale: 1,
              duration: opening ? 0.68 : 0.34,
              ease: "back.out(1.9)",
            }
          )
          timeline.current = arrival

          if (!opening || rarityBurst) return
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
    }, rarityPack ? `-=${burstRevealLead}` : undefined)
    return true
  }

  function animateCinematic(
    node: HTMLDivElement,
    turnOnce: PendingTurn,
    animation: Extract<CardAnimation, "v2" | "v3">,
    expectedJoke?: Joke
  ) {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    const pack = cardBack.current
    const burstPack = animation === "v3" && !reduced && pack?.classList.contains("pack-trigger")
      ? pack
      : null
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
    const playback = burstPack ? undefined : playVoice(0)

    if (reduced && !audio) {
      void turnOnce().finally(() => finishFlip())
      return
    }

    const windup = gsap.timeline()
    timeline.current = windup

    if (burstPack) {
      animatePackBurst(windup, burstPack)
    } else {
      if (!reduced) animateCardWindup(windup, node)
      windup.to(node, {
        rotateY: 90,
        scale: 0.9,
        y: -12,
        duration: reduced ? 0 : 0.14,
        ease: "power3.in",
      })
    }
    windup.call(() => {
      void turnOnce().then((joke) => {
        if (turnCard.current !== turnOnce || !timeline.current) return
        const voice = getJokeVoice(joke)
        const arrival = gsap.timeline({
          paused: Boolean(voice),
          onComplete: finishFlip,
        })
        timeline.current = arrival

        if (!voice) audio?.pause()

        if (!joke) {
          resetPack()
          arrival.fromTo(
            node,
            { rotateY: -90, scale: 0.9 },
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

        if (voice) {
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

  return {
    animation,
    bindAudio,
    motionJoke,
    packReveal,
    motionText,
    flipRef,
    effects,
    jokeStart,
    cardBack,
    flipping,
    flyingToArchive,
    sendToArchive,
    canFlip,
    animateFlip,
  }
}
