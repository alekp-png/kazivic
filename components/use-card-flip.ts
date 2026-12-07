"use client"

import gsap from "gsap"
import { useCallback, useEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import {
  animateCaptionWord,
  animateCardWindup,
  animatePackBurst,
  revealSpeed,
} from "@/components/joke-motion"
import type { CardAnimation } from "@/lib/card-animation"
import { getJokeVoice } from "@/lib/joke-voice"
import type { Joke } from "@/lib/jokes"

const setupWordDuration = 0.2 + 0.2 * revealSpeed
const punchlinePause = 0.5
const readingHold = 3
const cardArrivalOffset = 0.16
const cardArrivalDuration = 0.52
const stashBackHold = 0.2

type Turn = () => Joke | undefined | Promise<Joke | undefined>
type PendingTurn = () => Promise<Joke | undefined>
type StashFlight = { target: HTMLAnchorElement; onArrive: () => void }

export function useCardFlip(enabled: boolean, selection: CardAnimation) {
  const [flipping, setFlipping] = useState(false)
  const [stashing, setStashing] = useState(false)
  const [activeAnimation, setActiveAnimation] = useState<CardAnimation | null>(
    null
  )
  const [motionJoke, setMotionJoke] = useState<Joke>()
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
  const stashFlight = useRef<StashFlight | undefined>(undefined)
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
      gsap.set(flipRef.current, { clearProps: "transform,opacity" })
    if (effects.current)
      gsap.set(effects.current.children, { clearProps: "transform,opacity" })
    resetPack()
  }

  function resetPack() {
    const pack = cardBack.current
    if (!pack?.classList.contains("pack-trigger")) return
    gsap.set(pack, { clearProps: "transform" })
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

  function finishFlip() {
    stopFlip()
    turnCard.current = null
    const stash = stashFlight.current
    stashFlight.current = undefined
    setFlipping(false)
    setStashing(false)
    setActiveAnimation(null)
    setMotionJoke(undefined)
    stash?.onArrive()
    window.requestAnimationFrame(() =>
      (stash?.target ?? cardBack.current ?? jokeStart.current)?.focus({
        preventScroll: true,
      })
    )
  }

  function flyToStash(node: HTMLDivElement, target: HTMLAnchorElement) {
    const card = node.getBoundingClientRect()
    const tab = target.getBoundingClientRect()
    const flight = gsap.timeline({ onComplete: finishFlip })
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
    expectedJoke?: Joke,
    stash?: StashFlight
  ) {
    const node = flipRef.current
    if (!canFlip || !node || turnCard.current) return false

    let task: Promise<Joke | undefined> | undefined
    const turnOnce = () => (task ??= Promise.resolve().then(turn))
    turnCard.current = turnOnce
    stashFlight.current = stash
    setFlipping(true)
    setStashing(Boolean(stash))
    setActiveAnimation(selection)

    if (direction === 1 && selection !== "v1") {
      animateCinematic(node, turnOnce, selection, expectedJoke)
      return true
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void turnOnce().finally(finishFlip)
      return true
    }

    const opening = direction === 1
    const flipHeight = opening ? -44 : 0
    const aura = effects.current?.querySelector(".reveal-aura")
    const ring = effects.current?.querySelector(".reveal-ring")
    const particles = effects.current?.querySelectorAll(".reveal-spark")
    const windup = gsap.timeline()
    timeline.current = windup

    if (opening) {
      windup.to(node, {
        y: 22,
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
            { x: -18, rotateZ: -12 },
            { x: 18, rotateZ: 12 },
            { x: -14, rotateZ: -9 },
            { x: 9, rotateZ: 6 },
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
      y: flipHeight,
      duration: opening ? 0.23 : 0.22,
      ease: "power3.in",
      onComplete: () => {
        void turnOnce().finally(() => {
          if (turnCard.current !== turnOnce || !timeline.current) return
          const arrival = gsap.timeline({
            onComplete: stash ? undefined : finishFlip,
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
          if (stash) {
            arrival.call(() => flyToStash(node, stash.target), [], `+=${stashBackHold}`)
          }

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
    return true
  }

  function animateCinematic(
    node: HTMLDivElement,
    turnOnce: PendingTurn,
    animation: Exclude<CardAnimation, "v1">,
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
      void turnOnce().finally(finishFlip)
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

  function skipFlip() {
    const turn = turnCard.current
    if (!turn) return
    stopFlip()
    void turn().finally(finishFlip)
  }

  return {
    animation,
    bindAudio,
    motionJoke,
    motionText,
    flipRef,
    effects,
    jokeStart,
    cardBack,
    flipping,
    stashing,
    canFlip,
    animateFlip,
    skipFlip,
  }
}
