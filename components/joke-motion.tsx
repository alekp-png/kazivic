import type gsap from "gsap"
import type { CardTilt } from "@/lib/card-tilt"
import { getJokeVoice, type JokeVoiceCue } from "@/lib/joke-voice"
import type { Joke } from "@/lib/jokes"

export const revealSpeed = 0.6
const captionLeadSeconds = 0.025

export function animateCardWindup(
  windup: gsap.core.Timeline,
  node: HTMLElement
) {
  windup.timeScale(revealSpeed)
  windup.to(node, {
    y: 8,
    scale: 0.96,
    rotateZ: -4,
    duration: 0.12,
    ease: "power2.inOut",
  })
  windup.to(node, {
    keyframes: [
      { x: -9, rotateZ: -7 },
      { x: 9, rotateZ: 7 },
      { x: -7, rotateZ: -5 },
      { x: 5, rotateZ: 3 },
      { x: 0, rotateZ: 0 },
    ],
    duration: 0.18,
  })
}

const packOpeningSpeed = 1.7
export function animateViewportBurst(
  timeline: gsap.core.Timeline,
  pack: HTMLElement,
  swellDuration: number,
  swellStart: number,
  innerCard?: {
    host: HTMLElement
    tilt?: CardTilt
    tiltSettle?: { hold: number; duration: number }
    swellMultiplier?: number
  }
) {
  const shell = pack.querySelector(".pack-shell")
  const pieces = pack.querySelectorAll<HTMLElement>(".pack-piece")
  if (!shell || !pieces.length) return

  const bounds = pack.getBoundingClientRect()
  const centerX = bounds.left + bounds.width / 2
  const centerY = bounds.top + bounds.height / 2
  const clearance = Math.hypot(bounds.width, bounds.height)
  const tilt = innerCard?.tilt
  // Map viewport directions into the tilted pack's local coordinates.
  const inverseTilt = tilt && new DOMMatrix()
    .rotateSelf(0, 0, tilt.z)
    .rotateSelf(0, tilt.y, 0)
    .rotateSelf(tilt.x, 0, 0)
    .invertSelf()
  const exitMargin = inverseTilt ? clearance * 1.25 : clearance
  const directions = [-145, -35, 145, 35, -90]
  const surface = pack.querySelector(".pack-surface")
  const pressureFilter = pack.querySelector(".pack-inflation-filter filter")
  const displacement = pressureFilter?.querySelector("feDisplacementMap")
  const pressurePop = Boolean(surface && displacement)
  const swellMultiplier = innerCard?.swellMultiplier ?? 1
  const inflatedWidth = pressurePop ? 1 + 0.26 * swellMultiplier : 1.16
  const inflatedHeight = pressurePop ? 1 + 0.19 * swellMultiplier : 1.13

  if (surface && displacement && pressureFilter) {
    const filter = `url("#${pressureFilter.id}")`
    const glow = pack.querySelector(".pack-rarity-glow")
    if (glow) timeline.set(glow, { "--pack-glow-displacement": filter }, swellStart)
    timeline
      .set(surface, { filter }, swellStart)
      .to(displacement, {
        attr: { scale: 0.44 * swellMultiplier },
        duration: swellDuration,
        ease: "power2.in",
      }, swellStart)
  } else {
    timeline.to(shell, {
      "--pack-width": inflatedWidth,
      "--pack-height": inflatedHeight,
      "--pack-inflation": 2.6,
      duration: 0.34,
      ease: "power2.in",
    })
  }

  timeline
    .addLabel("viewport-burst")
    .set(shell, { visibility: "hidden" }, "viewport-burst")
    .set(pieces, {
      opacity: 1,
      scaleX: inflatedWidth,
      scaleY: inflatedHeight,
    }, "viewport-burst")

  pieces.forEach((piece, index) => {
    const angle = directions[index] * Math.PI / 180
    const sign = index % 2 === 0 ? 1 : -1
    const xDirection = Math.cos(angle)
    const yDirection = Math.sin(angle)
    const xEdge = xDirection > 0 ? window.innerWidth - centerX : centerX
    const yEdge = yDirection > 0 ? window.innerHeight - centerY : centerY
    const distance = Math.min(
      (xEdge + exitMargin) / Math.abs(xDirection),
      (yEdge + exitMargin) / Math.abs(yDirection)
    )
    if (pressurePop) {
      // Match the stretched edges at release before each shard starts rotating around its own center.
      const [originX, originY] = getComputedStyle(piece).transformOrigin
        .split(" ")
        .map((value) => Number.parseFloat(value))
      timeline.set(piece, {
        x: (originX - piece.offsetWidth / 2) * (inflatedWidth - 1),
        y: (originY - piece.offsetHeight / 2) * (inflatedHeight - 1),
      }, "viewport-burst")
    }
    const destination = {
      x: xDirection * distance,
      y: yDirection * distance,
      z: sign * (92 + index * 16),
    }
    const { x, y, z } = inverseTilt?.transformPoint(destination) ?? destination
    timeline.to(piece, {
      x,
      y,
      z,
      rotationX: sign * (220 + index * 35),
      rotationY: -sign * (260 + index * 42),
      rotationZ: sign * (175 + index * 31),
      scale: 1.36,
      duration: pressurePop ? 1.2 : 1,
      ease: pressurePop ? "power1.out" : "sine.inOut",
    }, "viewport-burst")
  })

  if (innerCard && displacement && pressureFilter) {
    const { host } = innerCard
    const settleDuration = 0.4
    timeline
      .set(host, { "--pack-face-filter": `url("#${pressureFilter.id}")` }, swellStart)
      .to(displacement, {
        attr: { scale: 0 },
        duration: settleDuration,
        ease: "power2.out",
      }, "viewport-burst")
      .set(host, { "--pack-face-filter": "none" }, `viewport-burst+=${settleDuration}`)
    if (tilt) {
      timeline
        .set(host, {
          "--pack-face-rotation": `rotateZ(${tilt.z}deg) rotateY(${tilt.y}deg) rotateX(${tilt.x}deg)`,
        }, "viewport-burst")
        .to(host, {
          "--pack-face-rotation": "rotateZ(0deg) rotateY(0deg) rotateX(0deg)",
          duration: innerCard.tiltSettle?.duration ?? settleDuration,
          ease: "power2.out",
        }, `viewport-burst+=${innerCard.tiltSettle?.hold ?? 0}`)
    }
  }
}

export function animatePackBurst(
  timeline: gsap.core.Timeline,
  pack: HTMLElement
) {
  const shell = pack.querySelector(".pack-shell")
  const pieces = Array.from(pack.querySelectorAll(".pack-piece"))
  const light = pack.querySelector(".pack-burst-light")
  const halo = pack.querySelector(".pack-halo")
  const seam = pack.querySelector(".pack-seam")
  const sparks = Array.from(pack.querySelectorAll(".pack-spark"))
  if (!shell || !light || !halo || !seam) return

  const trajectories = [
    {
      xPercent: -69,
      y: -96,
      z: 125,
      rotationX: -68,
      rotationY: -76,
      rotation: -47,
    },
    {
      xPercent: 63,
      y: -104,
      z: 58,
      rotationX: 77,
      rotationY: 59,
      rotation: 54,
    },
    {
      xPercent: -53,
      y: 80,
      z: -125,
      rotationX: 66,
      rotationY: 36,
      rotation: 33,
    },
    {
      xPercent: 65,
      y: 84,
      z: 94,
      rotationX: -49,
      rotationY: 88,
      rotation: -60,
    },
  ]

  timeline
    .timeScale(packOpeningSpeed)
    .to(pack, { y: 6, scale: 0.94, duration: 0.18, ease: "power2.in" })
    .fromTo(
      halo,
      { scale: 0.75 },
      { scale: 1.1, opacity: 0.75, duration: 0.46 },
      0.1
    )
    .to(
      pack,
      {
        y: -24,
        z: 28,
        rotationX: 17,
        rotationY: -36,
        rotation: -11,
        scale: 1.03,
        duration: 0.53,
        ease: "power3.out",
      },
      0.18
    )
    .to(halo, { opacity: 0.2, duration: 0.65 }, 0.56)
    .addLabel("charge", 1.34)
    .to(
      shell,
      { "--pack-inflation": 1.85, duration: 0.85, ease: "power2.inOut" },
      "charge"
    )
    .fromTo(
      seam,
      { opacity: 0, scaleY: 0.16 },
      {
        opacity: 0.95,
        scaleY: 1,
        duration: 1.14,
        ease: "power2.in",
      },
      "charge"
    )
    .to(
      pack,
      {
        y: -30,
        z: 48,
        rotationX: -12,
        rotationY: 24,
        rotation: -7,
        scale: 1.07,
        duration: 1.08,
        ease: "sine.inOut",
      },
      "charge"
    )
    .to(
      light,
      { scale: 1.15, opacity: 0.57, duration: 0.38, ease: "power2.in" },
      "charge+=1.06"
    )
    .fromTo(
      light,
      { scale: 0.62 },
      { scale: 1.04, opacity: 0.34, duration: 0.78, ease: "power2.in" },
      "charge+=0.16"
    )
    .to(
      pack,
      {
        keyframes: [
          { x: -3, rotationY: 19, rotation: -10, duration: 0.07 },
          { x: 5, rotationY: 29, rotation: -5, duration: 0.06 },
          { x: -6, rotationY: 20, rotation: -12, duration: 0.05 },
          { x: 0, rotationY: 23, rotation: -8, duration: 0.04 },
        ],
        ease: "none",
      },
      "charge+=1.43"
    )
    .to(
      shell,
      {
        "--pack-width": 1.09,
        "--pack-height": 1.04,
        "--pack-inflation": 3.2,
        duration: 0.65,
        ease: "power3.in",
      },
      "charge+=1.01"
    )
    .to(
      seam,
      { opacity: 1, scaleX: 2.2, duration: 0.2, ease: "power3.in" },
      "charge+=1.46"
    )
    .addLabel("burst", "charge+=1.66")
    .set(shell, { visibility: "hidden" }, "burst")
    .set([seam, halo], { opacity: 0 }, "burst")
    .set(pieces, { opacity: 1, scaleX: 1.09, scaleY: 1.04, z: 20 }, "burst")
    .to(
      light,
      { scale: 1.4, opacity: 1, duration: 0.09, ease: "power3.out" },
      "burst"
    )
    .to(
      light,
      { scale: 1.8, opacity: 0, duration: 0.54, ease: "power2.out" },
      "burst+=0.09"
    )
    .to(pieces, { opacity: 0, duration: 0.42 }, "burst+=0.24")
    .set(sparks, { opacity: 1 }, "burst")
    .to(
      sparks,
      {
        x: (index) => Math.cos(index * 2.4) * (100 + (index % 4) * 44),
        y: (index) => Math.sin(index * 2.4) * (85 + (index % 3) * 34),
        z: (index) => 30 + (index % 5) * 34,
        rotate: (index) => index * 47,
        scale: 0.2,
        opacity: 0,
        duration: 0.62,
        stagger: { amount: 0.1 },
        ease: "power2.out",
      },
      "burst"
    )

  pieces.forEach((piece, index) => {
    timeline.to(
      piece,
      {
        ...trajectories[index],
        scale: 0.72,
        duration: 0.66,
        ease: "power2.out",
      },
      "burst"
    )
  })
}

export function MotionJokeCopy({ joke }: { joke: Joke }) {
  const punchline = joke.lines.at(-1) ?? ""
  const voiced = Boolean(getJokeVoice(joke))
  const words = (line: string) =>
    (line.match(voiced ? /\s+|\S+/g : /Recycle Bin\.|\s+|\S+/g) ?? []).map(
      (word, index) =>
        /^\s+$/.test(word) ? (
          word
        ) : (
          <span className="motion-word" key={index}>
            {voiced
              ? Array.from(word, (glyph, glyphIndex) => (
                  <span className="motion-glyph" key={glyphIndex}>
                    {glyph}
                  </span>
                ))
              : word}
          </span>
        )
    )
  const compact = joke.lines.join(" ").length > 110

  return (
    <div className="motion-copy" data-compact={compact} data-voiced={voiced}>
      <div className="motion-setup">
        {joke.lines.slice(0, -1).map((line, index) => (
          <p key={index}>{words(line)}</p>
        ))}
      </div>
      <p className="motion-punch">{words(punchline)}</p>
    </div>
  )
}

export type CaptionMotion =
  | JokeVoiceCue[1]
  | "snap"
  | "tilt"
  | "unfold-left"
  | "swing-mirrored"
  | "accordion"
  | "accordion-left"
  | "accordion-right"
  | "accordion-vertical"
  | "accordion-vertical-mirrored"
  | "accordion-double"
  | "accordion-creep"
  | "pendulum"
  | "slingshot"
  | "double-bounce"

const restingCaption = {
  xPercent: 0,
  yPercent: 0,
  scaleX: 1,
  scaleY: 1,
  skewX: 0,
  rotate: 0,
}

type CaptionPhase = { duration: number; ease: string } & gsap.TweenVars

type CaptionPreset = { from: gsap.TweenVars; origin?: string } & (
  { duration: number; ease: string } | { phases: CaptionPhase[] }
)

function pivotSwing(direction: 1 | -1) {
  return {
    from: { rotate: 42 * direction, xPercent: 19 * direction, scale: 0.74 },
    duration: 0.32,
    ease: "back.out(4.2)",
    origin: direction === 1 ? "95% 90%" : "5% 90%",
  }
}

function sideUnfold(direction: 1 | -1) {
  return {
    from: {
      xPercent: 33 * direction,
      scaleX: 0.045,
      scaleY: 1.42,
      skewX: 29 * direction,
    },
    duration: 0.41,
    ease: "back.out(2.9)",
    origin: direction === 1 ? "100% 80%" : "0% 80%",
  }
}

function edgeAccordion(edge: "left" | "right"): CaptionPreset {
  const direction = edge === "left" ? 1 : -1

  return {
    from: { scaleX: 0.12, scaleY: 1.28, skewX: -18 * direction },
    origin: edge === "left" ? "0% 75%" : "100% 75%",
    phases: [
      {
        scaleX: 1.44,
        scaleY: 0.81,
        skewX: 10 * direction,
        duration: 0.2,
        ease: "power3.out",
      },
      {
        scaleX: 0.76,
        scaleY: 1.13,
        skewX: -6 * direction,
        duration: 0.18,
        ease: "sine.inOut",
      },
      { ...restingCaption, duration: 0.24, ease: "back.out(2)" },
    ],
  }
}

function verticalAccordion(edge: "top" | "bottom"): CaptionPreset {
  const direction = edge === "bottom" ? 1 : -1

  return {
    from: { scaleX: 1.22, scaleY: 0.15, yPercent: 8 * direction },
    origin: edge === "bottom" ? "50% 100%" : "50% 0%",
    phases: [
      {
        scaleX: 0.76,
        scaleY: 1.48,
        yPercent: -8 * direction,
        duration: 0.22,
        ease: "power3.out",
      },
      {
        scaleX: 1.13,
        scaleY: 0.75,
        yPercent: 4 * direction,
        duration: 0.18,
        ease: "sine.inOut",
      },
      { ...restingCaption, duration: 0.26, ease: "back.out(2.1)" },
    ],
  }
}

const captionMotion: Record<
  Exclude<CaptionMotion, "cascade">,
  CaptionPreset
> = {
  slide: {
    from: { xPercent: -52, skewX: -28, scaleX: 1.34 },
    duration: 0.24,
    ease: "back.out(4.3)",
  },
  drop: {
    from: { yPercent: -72, scaleX: 0.59, scaleY: 1.67 },
    duration: 0.27,
    ease: "back.out(4.1)",
  },
  expand: {
    from: { scaleX: 0.17, scaleY: 1.36 },
    duration: 0.3,
    ease: "back.out(3.1)",
    origin: "0% 90%",
  },
  swing: pivotSwing(1),
  "swing-mirrored": pivotSwing(-1),
  spring: {
    from: { yPercent: 65, scaleX: 1.5, scaleY: 0.22 },
    duration: 0.32,
    ease: "back.out(4.8)",
  },
  ripple: {
    from: { yPercent: 19, scaleX: 0.91 },
    duration: 0.29,
    ease: "power3.out",
  },
  draw: {
    from: { scaleX: 0.04 },
    duration: 0.22,
    ease: "back.out(2.6)",
    origin: "0% 50%",
  },
  bend: {
    from: { yPercent: 41, scaleX: 0.65, scaleY: 0.29, skewX: -34 },
    duration: 0.36,
    ease: "back.out(2.9)",
  },
  flick: {
    from: { yPercent: -65, rotate: -49, scale: 0.43 },
    duration: 0.23,
    ease: "back.out(2.8)",
    origin: "5% 95%",
  },
  unfold: sideUnfold(1),
  "unfold-left": sideUnfold(-1),
  stamp: {
    from: { scaleX: 0.77, scaleY: 1.96, yPercent: -34, rotate: -18 },
    duration: 0.28,
    ease: "back.out(3.9)",
    origin: "50% 45%",
  },
  snap: {
    from: { xPercent: 26, yPercent: 20, scaleX: 1.28, scaleY: 0.68 },
    duration: 0.28,
    ease: "back.out(3.4)",
    origin: "0% 95%",
  },
  tilt: {
    from: { xPercent: -13, rotate: -26, scaleX: 0.63, scaleY: 1.25 },
    duration: 0.32,
    ease: "back.out(2.8)",
    origin: "50% 100%",
  },
  accordion: {
    from: { scaleX: 0.17, scaleY: 1.32, skewX: -16 },
    origin: "50% 85%",
    phases: [
      {
        scaleX: 1.42,
        scaleY: 0.78,
        skewX: 8,
        duration: 0.19,
        ease: "power3.out",
      },
      {
        scaleX: 0.82,
        scaleY: 1.1,
        skewX: -4,
        duration: 0.16,
        ease: "sine.inOut",
      },
      { ...restingCaption, duration: 0.21, ease: "back.out(2.4)" },
    ],
  },
  "accordion-left": edgeAccordion("left"),
  "accordion-right": edgeAccordion("right"),
  "accordion-vertical": verticalAccordion("bottom"),
  "accordion-vertical-mirrored": verticalAccordion("top"),
  "accordion-double": {
    from: { scaleX: 0.16, scaleY: 1.31 },
    origin: "50% 80%",
    phases: [
      { scaleX: 1.47, scaleY: 0.78, duration: 0.17, ease: "power3.out" },
      { scaleX: 0.58, scaleY: 1.22, duration: 0.15, ease: "sine.inOut" },
      { scaleX: 1.24, scaleY: 0.87, duration: 0.16, ease: "sine.inOut" },
      { scaleX: 0.89, scaleY: 1.06, duration: 0.13, ease: "sine.inOut" },
      { ...restingCaption, duration: 0.15, ease: "power2.out" },
    ],
  },
  "accordion-creep": {
    from: { scaleX: 0.35, scaleY: 1.13, skewX: -10 },
    origin: "50% 85%",
    phases: [
      {
        scaleX: 0.72,
        scaleY: 1.05,
        skewX: -5,
        duration: 0.29,
        ease: "sine.inOut",
      },
      {
        scaleX: 1.38,
        scaleY: 0.83,
        skewX: 7,
        duration: 0.12,
        ease: "power3.out",
      },
      {
        scaleX: 0.86,
        scaleY: 1.06,
        skewX: -3,
        duration: 0.15,
        ease: "sine.inOut",
      },
      { ...restingCaption, duration: 0.22, ease: "back.out(1.6)" },
    ],
  },
  pendulum: {
    from: {
      rotate: -48,
      xPercent: -12,
      yPercent: -20,
      scaleX: 0.68,
      scaleY: 0.68,
    },
    origin: "50% 0%",
    phases: [
      {
        rotate: 24,
        xPercent: 5,
        yPercent: 0,
        scaleX: 1,
        scaleY: 1,
        duration: 0.24,
        ease: "sine.inOut",
      },
      { rotate: -9, xPercent: -2, duration: 0.18, ease: "sine.inOut" },
      { ...restingCaption, duration: 0.22, ease: "back.out(2.2)" },
    ],
  },
  slingshot: {
    from: {
      xPercent: -28,
      yPercent: 48,
      skewX: -22,
      scaleX: 0.64,
      scaleY: 0.58,
    },
    origin: "15% 85%",
    phases: [
      {
        xPercent: -34,
        yPercent: 54,
        scaleX: 0.52,
        scaleY: 0.46,
        duration: 0.1,
        ease: "power1.out",
      },
      {
        xPercent: 20,
        yPercent: -20,
        skewX: 20,
        scaleX: 1.28,
        scaleY: 1.13,
        duration: 0.14,
        ease: "power3.out",
      },
      { ...restingCaption, duration: 0.28, ease: "back.out(3.1)" },
    ],
  },
  "double-bounce": {
    from: { yPercent: -60, scaleX: 0.78, scaleY: 1.23 },
    origin: "50% 100%",
    phases: [
      {
        yPercent: 0,
        scaleX: 1.28,
        scaleY: 0.54,
        duration: 0.16,
        ease: "power2.in",
      },
      {
        yPercent: -33,
        scaleX: 0.89,
        scaleY: 1.15,
        duration: 0.15,
        ease: "power2.out",
      },
      {
        yPercent: 0,
        scaleX: 1.12,
        scaleY: 0.82,
        duration: 0.13,
        ease: "power2.in",
      },
      { ...restingCaption, duration: 0.16, ease: "back.out(2.3)" },
    ],
  },
}

function captionStart(cue: number) {
  return Math.max(0, cue - captionLeadSeconds) * revealSpeed
}

export function animateCaptionWord(
  sequence: gsap.core.Timeline,
  word: Element,
  [cue, motion]: readonly [number, CaptionMotion],
  reduced: boolean
) {
  const at = captionStart(cue)
  sequence.set(word, { opacity: 1 }, at)
  if (reduced) return

  const glyphs = word.querySelectorAll(".motion-glyph")
  if (motion === "cascade") {
    sequence
      .set(glyphs, { opacity: 0, scaleX: 0.12, scaleY: 0.05, yPercent: 34 }, at)
      .to(
        glyphs,
        {
          opacity: 1,
          scaleX: 1,
          scaleY: 1,
          yPercent: 0,
          duration: 0.25 * revealSpeed,
          stagger: 0.035 * revealSpeed,
          ease: "back.out(3.5)",
        },
        at
      )
    return
  }

  const preset = captionMotion[motion]
  const { from, origin } = preset
  if (origin) sequence.set(word, { transformOrigin: origin }, at)
  if ("phases" in preset) {
    sequence.set(word, { ...restingCaption, ...from }, at)
    let phaseStart = at
    for (const { duration, ...vars } of preset.phases) {
      const scaledDuration = duration * revealSpeed
      sequence.to(word, { ...vars, duration: scaledDuration }, phaseStart)
      phaseStart += scaledDuration
    }
    return
  }

  sequence.fromTo(
    word,
    from,
    {
      ...restingCaption,
      duration: preset.duration * revealSpeed,
      ease: preset.ease,
      immediateRender: false,
    },
    at
  )

  if (motion === "ripple" || motion === "bend") {
    sequence
      .set(
        glyphs,
        motion === "ripple"
          ? { yPercent: (index) => (index % 2 ? -32 : 45), scaleY: 0.55 }
          : { skewY: (index) => (index % 2 ? 15 : -19) },
        at
      )
      .to(
        glyphs,
        {
          yPercent: 0,
          scaleY: 1,
          skewY: 0,
          duration: 0.18 * revealSpeed,
          stagger: 0.014 * revealSpeed,
          ease: "back.out(2.1)",
        },
        at
      )
  }
}
