import { catalogEntryToJoke, getEnabledCatalogEntries, readCatalog, refreshProjectCatalog, type CatalogEntry } from "./joke-catalog"

type Opening = { day: string; slug: string }
export type Game = {
  openings: Opening[]
  ratings: Record<string, number>
  favorites: string[]
}
export type Draft = { text: string; category: string }

export const repeatDraws = process.env.NEXT_PUBLIC_KAZIVIC_PREVIEW === "true"

const storageKey = "kazivic:game:v2"
const draftKey = "kazivic:draft:v2"
const listeners = new Set<() => void>()
const skopje = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Skopje",
  dateStyle: "short",
})
const emptyGame: Game = { openings: [], ratings: {}, favorites: [] }
let transient: Game | undefined
let previousEncoding: string | null | undefined
let snapshot = emptyGame

export function skopjeDay(date = new Date()) {
  return skopje.format(date)
}

export function readGame(): Game {
  if (transient) return transient
  try {
    const encoded = localStorage.getItem(storageKey)
    if (encoded !== previousEncoding) {
      previousEncoding = encoded
      snapshot = emptyGame
      if (encoded) {
        const parsed = JSON.parse(encoded) as Game | null
        if (parsed && Array.isArray(parsed.openings) && parsed.ratings) {
          snapshot = {
            ...parsed,
            favorites: Array.isArray(parsed.favorites)
              ? [...new Set(parsed.favorites.filter((slug) => typeof slug === "string"))]
              : [],
          }
        }
      }
    }
  } catch {
    // Use the most recent valid snapshot when browser storage is unavailable.
  }
  return snapshot
}

export function readServerGame() {
  return emptyGame
}

export function subscribeGame(listener: () => void) {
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

function writeGame(game: Game) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(game))
  } catch {
    transient = game
  }
  listeners.forEach((listener) => listener())
}

async function changeGame(update: (game: Game) => Game) {
  const save = () => {
    const previous = readGame()
    const next = update(previous)
    if (next !== previous) writeGame(next)
  }
  if (navigator.locks) {
    await navigator.locks.request(storageKey, save)
  } else {
    save()
  }
}

export function randomCatalogJoke(entries: CatalogEntry[], excludedSlugs: readonly string[] = []) {
  const available = getEnabledCatalogEntries(entries, readCatalog()).filter(({ id }) => !excludedSlugs.includes(id))
  const selected = available[Math.floor(Math.random() * available.length)]
  if (!selected) throw new Error("No jokes are available in the deck.")
  return catalogEntryToJoke(selected)
}

export async function openDailyCard(entries: CatalogEntry[], selectedSlug: string, previewGroupCount = 0) {
  await refreshProjectCatalog()
  return changeGame((game) => {
    const day = skopjeDay()
    const today = game.openings.filter((opening) => opening.day === day)
    if (today.length >= 3 && !repeatDraws) throw new Error("Today's cards have already been opened.")
    const currentGroup = repeatDraws ? (previewGroupCount ? today.slice(-previewGroupCount) : []) : today
    if (currentGroup.some((opening) => opening.slug === selectedSlug)) throw new Error("This joke has already been opened in this set.")
    const entry = getEnabledCatalogEntries(entries, readCatalog()).find(({ id }) => id === selectedSlug)
    if (!entry) throw new Error("The selected joke is no longer available.")
    return { ...game, openings: [...game.openings, { day, slug: entry.id }] }
  })
}

export function setFavorite(slug: string, favorite: boolean) {
  return changeGame((game) => {
    if (game.favorites.includes(slug) === favorite) return game
    return {
      ...game,
      favorites: favorite
        ? [slug, ...game.favorites]
        : game.favorites.filter((saved) => saved !== slug),
    }
  })
}

export function rateJoke(slug: string, stars: number) {
  return changeGame((game) => {
    if (!game.openings.some((opening) => opening.slug === slug)) return game
    return { ...game, ratings: { ...game.ratings, [slug]: stars } }
  })
}

export function readDraft(): Draft | null {
  try {
    const stored = localStorage.getItem(draftKey)
    return stored ? (JSON.parse(stored) as Draft) : null
  } catch {
    return null
  }
}

export function saveDraft(draft: Draft) {
  try {
    localStorage.setItem(draftKey, JSON.stringify(draft))
    return true
  } catch {
    return false
  }
}
