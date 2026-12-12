import { useSyncExternalStore } from "react"
import { previewStorageKey, savedPreviewPreferences } from "./saved-preview"

export const tiltAxes = ["x", "y", "z"] as const
export const tiltLimit = 45
type TiltAxis = (typeof tiltAxes)[number]
export type CardTilt = Record<TiltAxis, number>

const storageKey = previewStorageKey("kazivic:card-tilt")
const defaultTilt: CardTilt = { x: 5, y: 5, z: 0 }
const defaultSnapshot = savedPreviewPreferences?.["kazivic:card-tilt"] ?? JSON.stringify(defaultTilt)
const listeners = new Set<() => void>()
let sessionSnapshot: string | undefined

function getSnapshot() {
  if (savedPreviewPreferences) return defaultSnapshot
  if (sessionSnapshot !== undefined) return sessionSnapshot
  try {
    return window.localStorage.getItem(storageKey) ?? defaultSnapshot
  } catch {
    return defaultSnapshot
  }
}

function parseTilt(snapshot: string): typeof defaultTilt {
  try {
    const stored = JSON.parse(snapshot) as Partial<typeof defaultTilt> | null
    const angle = (axis: TiltAxis) => {
      const value = stored?.[axis]
      return typeof value === "number" && Number.isFinite(value)
        ? Math.max(-tiltLimit, Math.min(tiltLimit, Math.round(value)))
        : defaultTilt[axis]
    }
    return { x: angle("x"), y: angle("y"), z: angle("z") }
  } catch {
    return defaultTilt
  }
}

function subscribe(listener: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === storageKey || event.key === null) listener()
  }
  listeners.add(listener)
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

export function readCardTilt() {
  return parseTilt(getSnapshot())
}

export function useCardTilt() {
  return parseTilt(useSyncExternalStore(subscribe, getSnapshot, () => defaultSnapshot))
}

export function setCardTilt(axis: TiltAxis, value: number) {
  const snapshot = JSON.stringify({ ...readCardTilt(), [axis]: value })
  try {
    window.localStorage.setItem(storageKey, snapshot)
    sessionSnapshot = undefined
  } catch {
    sessionSnapshot = snapshot
  }
  listeners.forEach((listener) => listener())
}
