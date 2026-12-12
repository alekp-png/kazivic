import { categories, jokes, type Joke } from "./jokes"

export const catalogTags = ["Виц", "Фора", "Disabled"] as const
export type JokeText = { text: string; tag: (typeof catalogTags)[number] }
type CatalogChange = JokeText & { deleted?: boolean }
export type CatalogEntry = CatalogChange & { id: string }

export const usesProjectCatalog = process.env.NODE_ENV === "development" && !process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE

const catalogKey = "kazivic:catalog:v1"
const empty: Readonly<Record<string, CatalogChange>> = {}
let encoded: string | null | undefined
let catalog = empty
const listeners = new Set<() => void>()
let projectRequest: Promise<void> | undefined
let projectRevision = 0

function applyProjectCatalog(entries: CatalogEntry[]) {
  const next = JSON.stringify(entries)
  if (next === encoded) return
  encoded = next
  catalog = Object.fromEntries(entries.map(({ id, ...entry }) => [id, entry]))
  listeners.forEach((listener) => listener())
}

export async function refreshProjectCatalog() {
  if (!usesProjectCatalog) return
  if (projectRequest) return projectRequest
  const revision = projectRevision
  projectRequest = (async () => {
    const response = await fetch("/api/catalog/", { cache: "no-store" })
    if (!response.ok) throw new Error("Could not load the project catalog.")
    const entries: CatalogEntry[] = await response.json()
    if (revision === projectRevision) applyProjectCatalog(entries)
  })().finally(() => { projectRequest = undefined })
  return projectRequest
}

export function readCatalog(): Readonly<Record<string, CatalogChange>> {
  if (usesProjectCatalog) return catalog
  try {
    const current = localStorage.getItem(catalogKey)
    if (current !== encoded) {
      encoded = current
      const parsed: unknown = current ? JSON.parse(current) : null
      catalog =
        parsed && typeof parsed === "object" && !Array.isArray(parsed)
          ? Object.fromEntries(
              Object.entries(parsed).flatMap(([id, entry]) => {
                if (!entry || typeof entry.text !== "string") return []
                const validTag = catalogTags.find((tag) => tag === entry.tag)
                if (!validTag && !categories.includes(entry.tag)) return []
                return [[id, { ...entry, tag: validTag ?? "Виц" }]]
              })
            )
          : empty
    }
  } catch {
    // Keep the most recent valid snapshot if storage is unavailable.
  }
  return catalog
}

export function readServerCatalog() {
  return empty
}

export function getCatalogEntries(entries: CatalogEntry[], edits: Readonly<Record<string, CatalogChange>>) {
  const baseIds = new Set(entries.map(({ id }) => id))
  return [
    ...entries.map((entry) => ({ ...entry, ...edits[entry.id] })),
    ...Object.entries(edits)
      .filter(([id]) => id.startsWith("local-") && !baseIds.has(id))
      .map(([id, entry]) => ({ id, ...entry })),
  ].filter(({ deleted }) => !deleted)
}

export function getEnabledCatalogEntries(entries: CatalogEntry[], edits: Readonly<Record<string, CatalogChange>>) {
  return getCatalogEntries(entries, edits).filter(({ tag }) => tag !== "Disabled")
}

export function catalogEntryToJoke(entry: CatalogEntry): Joke {
  const original = jokes.find((joke) => joke.slug === entry.id)
  return {
    ...original,
    slug: entry.id,
    category: original?.category ?? "Фора",
    lines: entry.text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
  }
}

export function subscribeCatalog(listener: () => void) {
  if (usesProjectCatalog && listeners.size === 0) {
    window.addEventListener("focus", refreshOnFocus)
    refreshOnFocus()
  }
  listeners.add(listener)
  function onStorage(event: StorageEvent) {
    if (event.key === catalogKey || event.key === null) listener()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    if (usesProjectCatalog && listeners.size === 0) window.removeEventListener("focus", refreshOnFocus)
    window.removeEventListener("storage", onStorage)
  }
}

function refreshOnFocus() {
  void refreshProjectCatalog().catch(() => {})
}

export async function saveCatalogEntry(
  id: string,
  entry: JokeText,
  deleted?: boolean
) {
  const next = { text: entry.text.trim(), tag: entry.tag }
  if (!next.text || !catalogTags.includes(next.tag)) return false

  if (usesProjectCatalog) {
    try {
      const response = await fetch("/api/catalog/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...next, deleted }),
      })
      if (!response.ok) return false
      const entries: CatalogEntry[] = await response.json()
      projectRevision += 1
      applyProjectCatalog(entries)
      return true
    } catch {
      return false
    }
  }

  function save() {
    const previous = readCatalog()
    const change =
      deleted === undefined ? next : { ...(previous[id] ?? next), deleted }
    localStorage.setItem(
      catalogKey,
      JSON.stringify({ ...previous, [id]: change })
    )
    listeners.forEach((listener) => listener())
  }

  try {
    if (navigator.locks) await navigator.locks.request(catalogKey, save)
    else save()
    return true
  } catch {
    return false
  }
}

export function getJokeText(
  joke: Joke,
  edits: Readonly<Record<string, CatalogChange>>,
  entries: readonly CatalogEntry[] = []
): Joke {
  const saved = edits[joke.slug] ?? entries.find((entry) => entry.id === joke.slug)
  if (!saved) return joke
  return {
    ...joke,
    category: saved.tag === "Фора" ? "Фора" : joke.category,
    lines: saved.text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
  }
}
