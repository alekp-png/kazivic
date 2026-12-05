import gsap from "gsap"

const speedOptions = [
  { label: "0.25×", value: "0.25" },
  { label: "0.5×", value: "0.5" },
  { label: "0.75×", value: "0.75" },
  { label: "1×", value: "1" },
]

type AdjustControl =
  | {
      type: "range"
      label: string
      callback: string
      min: number
      max: number
      step: number
      currentValue: number
    }
  | { type: "toggle"; label: string; callback: string; currentValue: boolean }
  | {
      type: "select"
      label: string
      callback: string
      options: typeof speedOptions
      currentValue: string
    }

type AdjustEvent = {
  callback: string
  value: unknown
  action: "preview" | "preview-original" | "reset"
}

type AnnotationDocument = Document & {
  oai?: {
    annotation?: {
      registerControls(options: {
        targets: HTMLElement[]
        controlsHeading: string
        controlsMode: "replace"
        controls: AdjustControl[]
      }): { dispose(): void }
      request?(
        target: HTMLElement,
        options: { mode: "advanced" }
      ): { accepted: boolean }
    }
  }
}

export type RevealAdjustment =
  | { kind: "seek"; seconds: number }
  | { kind: "play"; playing: boolean }
  | { kind: "speed"; rate: number }
  | { kind: "reset" }

export function registerRevealAdjust(
  stage: HTMLElement,
  card: HTMLElement,
  duration: number,
  change: (adjustment: RevealAdjustment) => void
) {
  const annotation = (document as AnnotationDocument).oai?.annotation
  if (typeof annotation?.registerControls !== "function") return

  let registration
  try {
    registration = annotation.registerControls({
      targets: [stage, card],
      controlsMode: "replace",
      controlsHeading: "Joke animation",
      controls: [
        {
          type: "range",
          label: "Timeline (seconds)",
          callback: "kazivic-timeline",
          min: 0,
          max: duration,
          step: 0.01,
          currentValue: 0,
        },
        {
          type: "toggle",
          label: "Play animation",
          callback: "kazivic-play",
          currentValue: false,
        },
        {
          type: "select",
          label: "Playback speed",
          callback: "kazivic-speed",
          options: speedOptions,
          currentValue: "0.5",
        },
      ],
    })
  } catch {
    return
  }

  function onChange(event: Event) {
    const detail = (event as CustomEvent<AdjustEvent>).detail
    if (
      typeof detail?.callback !== "string" ||
      !detail.callback.startsWith("kazivic-")
    )
      return
    if (detail.action !== "preview") {
      change({ kind: "reset" })
    } else if (
      detail.callback === "kazivic-timeline" &&
      typeof detail.value === "number" &&
      Number.isFinite(detail.value)
    ) {
      change({
        kind: "seek",
        seconds: Math.max(0, Math.min(duration, detail.value)),
      })
    } else if (
      detail.callback === "kazivic-play" &&
      typeof detail.value === "boolean"
    ) {
      change({ kind: "play", playing: detail.value })
    } else if (
      detail.callback === "kazivic-speed" &&
      speedOptions.some(({ value }) => value === detail.value)
    ) {
      change({ kind: "speed", rate: Number(detail.value) })
    }
  }

  function openFromShortcut(event: KeyboardEvent) {
    if (
      event.defaultPrevented ||
      event.repeat ||
      event.code !== "KeyJ" ||
      !event.altKey ||
      !event.shiftKey ||
      event.ctrlKey ||
      event.metaKey ||
      (event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          event.target.closest("input, textarea, select")))
    ) {
      return
    }
    try {
      if (annotation?.request?.(card, { mode: "advanced" }).accepted) {
        event.preventDefault()
      }
    } catch {
      // The browser's annotation selection still works if a request is blocked.
    }
  }

  stage.setAttribute("oai-annotation-container", "")
  card.setAttribute("oai-annotatable", "Joke animation")
  stage.addEventListener("oaiannotationcontrolchange", onChange)
  document.addEventListener("keydown", openFromShortcut)
  return () => {
    document.removeEventListener("keydown", openFromShortcut)
    stage.removeEventListener("oaiannotationcontrolchange", onChange)
    card.removeAttribute("oai-annotatable")
    stage.removeAttribute("oai-annotation-container")
    registration.dispose()
  }
}

export type RevealInspection = {
  time: number
  playing: boolean
  rate: number
  seekPending: boolean
  apply?: () => void
}

export function runRevealInspection(
  state: RevealInspection,
  sequence: gsap.core.Timeline,
  timelineSpeed: number,
  audio: HTMLAudioElement | null
) {
  const end = sequence.duration() / timelineSpeed
  let audioUnavailable = false
  let attempt = 0

  const render = () => sequence.time(state.time * timelineSpeed, true)

  function tick(_time: number, delta: number) {
    if (!state.playing) return
    if (
      audio &&
      !audioUnavailable &&
      !audio.error &&
      (audio.seeking || !Number.isFinite(audio.duration))
    )
      return
    if (
      audio &&
      !audioUnavailable &&
      !audio.error &&
      !audio.ended &&
      state.time < audio.duration
    ) {
      state.time = audio.currentTime
    } else {
      state.time += (delta / 1000) * state.rate
    }
    state.time = Math.min(state.time, end)
    render()
    if (state.time >= end) {
      state.playing = false
      audio?.pause()
    }
  }

  state.apply = () => {
    const previousAttempt = ++attempt
    state.time = Math.min(state.time, end)
    if (audio) {
      audio.playbackRate = state.rate
      if (
        state.seekPending &&
        (!Number.isFinite(audio.duration) || state.time < audio.duration)
      ) {
        audio.currentTime = state.time
      }
      if (
        state.playing &&
        !audioUnavailable &&
        (!Number.isFinite(audio.duration) || state.time < audio.duration)
      ) {
        void audio.play().catch(() => {
          if (attempt === previousAttempt) audioUnavailable = true
        })
      } else {
        audio.pause()
      }
    }
    state.seekPending = false
    render()
  }

  state.apply()
  gsap.ticker.add(tick)
  return () => {
    attempt++
    state.apply = undefined
    gsap.ticker.remove(tick)
  }
}
