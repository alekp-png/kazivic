import { useSyncExternalStore } from "react"
import { hasPreviewControls, previewStorageKey, savedPreviewPreferences } from "./saved-preview"


export function createPreviewPreference<T extends string>(
  storageKey: string,
  options: readonly { id: T; aliases?: readonly string[] }[],
  defaultValue: T,
  { currentOnly = true }: { currentOnly?: boolean } = {}
) {
  const available = (!currentOnly || hasPreviewControls) && !savedPreviewPreferences
  const initialValue = options.find(({ id }) => id === savedPreviewPreferences?.[storageKey])?.id ?? defaultValue
  storageKey = previewStorageKey(storageKey)
  const listeners = new Set<() => void>()
  let sessionValue: T | undefined

  function read() {
    if (!available) return initialValue
    if (sessionValue) return sessionValue
    try {
      const saved = window.localStorage.getItem(storageKey)
      if (saved === null) return initialValue
      return options.find(({ id, aliases }) => id === saved || aliases?.includes(saved))?.id ?? initialValue
    } catch {
      return initialValue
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

  function usePreference() {
    return useSyncExternalStore(subscribe, read, () => initialValue)
  }

  function select(value: T) {
    if (!available) return
    try {
      window.localStorage.setItem(storageKey, value)
      sessionValue = undefined
    } catch {
      sessionValue = value
    }
    listeners.forEach((listener) => listener())
  }

  return { usePreference, select, read }
}
