import { categories, jokes, type Joke } from "./jokes"

export type JokeText = { text: string; tag: Joke["category"] }
export type CatalogEntry = JokeText & { id: string }
type CatalogChange = JokeText & { deleted?: boolean }

const catalogKey = "kazivic:catalog:v1"
const empty: Readonly<Record<string, CatalogChange>> = {}
let encoded: string | null | undefined
let catalog = empty
const listeners = new Set<() => void>()

export function readCatalog(): Readonly<Record<string, CatalogChange>> {
  try {
    const current = localStorage.getItem(catalogKey)
    if (current !== encoded) {
      encoded = current
      const parsed: unknown = current ? JSON.parse(current) : null
      catalog =
        parsed && typeof parsed === "object" && !Array.isArray(parsed)
          ? Object.fromEntries(
              Object.entries(parsed).filter(
                ([, entry]) =>
                  entry &&
                  typeof entry.text === "string" &&
                  categories.includes(entry.tag)
              )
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

export function subscribeCatalog(listener: () => void) {
  listeners.add(listener)
  function onStorage(event: StorageEvent) {
    if (event.key === catalogKey || event.key === null) listener()
  }
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

export async function saveCatalogEntry(
  id: string,
  entry: JokeText,
  deleted?: boolean
) {
  const next = { text: entry.text.trim(), tag: entry.tag }
  if (!next.text || !categories.includes(next.tag)) return false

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
  edits: Readonly<Record<string, CatalogChange>>
): Joke {
  const saved = edits[joke.slug]
  if (!saved) return joke
  return {
    ...joke,
    category: saved.tag,
    lines: saved.text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
  }
}

export function parseJokeCollection(markdown: string): CatalogEntry[] {
  return markdown
    .split(/^## /m)
    .slice(1)
    .flatMap((section) => {
      const newline = section.indexOf("\n")
      const isJoke = section.slice(0, newline).trim() === "Вицеви"
      return [
        ...section
          .slice(newline + 1)
          .matchAll(/^(\d+)\. (.+(?:\r?\n[ \t]+\S[^\r\n]*)*)/gm),
      ].map(([, number, body]) => {
        const lines = body.split(/\r?\n/).map((line) => line.trim())
        const seed = jokes.find((joke) => {
          const firstLine = joke.lines[0]
          return lines[0] === firstLine || lines[0].startsWith(firstLine + " ")
        })
        return {
          id: seed?.slug ?? `md-${isJoke ? "joke" : "bit"}-${number}`,
          text: lines.join("\n"),
          tag: seed?.category ?? (isJoke ? "Класика" : "Фора"),
        }
      })
    })
}
