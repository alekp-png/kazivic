import { useSyncExternalStore } from "react"

const isCurrentPreview = !process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE

export function createPreviewPreference<T extends string>(
  storageKey: string,
  options: readonly { id: T; aliases?: readonly string[] }[],
  defaultValue: T,
  { currentOnly = true }: { currentOnly?: boolean } = {}
) {
  const available = !currentOnly || isCurrentPreview
  const listeners = new Set<() => void>()
  let sessionValue: T | undefined

  function read() {
    if (!available) return defaultValue
    if (sessionValue) return sessionValue
    try {
      const saved = window.localStorage.getItem(storageKey)
      if (saved === null) return defaultValue
      return options.find(({ id, aliases }) => id === saved || aliases?.includes(saved))?.id ?? defaultValue
    } catch {
      return defaultValue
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
    return useSyncExternalStore(subscribe, read, () => defaultValue)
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
