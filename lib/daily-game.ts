import { readCatalog } from "./joke-catalog"
import { developmentJoke, jokes, marathonJoke } from "./jokes"

type Opening = { day: string; slug: string; stashNotice?: "new" | "seen" }
export type Game = {
  openings: Opening[]
  ratings: Record<string, number>
}
export type Draft = { text: string; category: string }

export const repeatDraws = process.env.NEXT_PUBLIC_KAZIVIC_PREVIEW === "true"
export const previewDeck = [marathonJoke, developmentJoke]

const storageKey = "kazivic:game:v2"
const draftKey = "kazivic:draft:v2"
const listeners = new Set<() => void>()
const skopje = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Skopje",
  dateStyle: "short",
})
const emptyGame: Game = { openings: [], ratings: {} }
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
        if (parsed && Array.isArray(parsed.openings) && parsed.ratings)
          snapshot = parsed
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

export function nextPreviewJoke(game: Game, day: string) {
  const latest = game.openings.findLast(
    (opening) => opening.day === day && previewDeck.some(({ slug }) => slug === opening.slug)
  )
  return latest?.slug === marathonJoke.slug ? developmentJoke : marathonJoke
}

export function openDailyCard() {
  return changeGame((game) => {
    const day = skopjeDay()
    const today = game.openings.filter((opening) => opening.day === day)
    if (today.length && !repeatDraws) return game
    if (repeatDraws) {
      const { slug } = nextPreviewJoke(game, day)
      return { ...game, openings: [...game.openings, { day, slug }] }
    }

    // Cycle through unseen cards first and avoid immediate repeats when the deck runs out.
    const seen = new Set(today.map((opening) => opening.slug))
    const last = today.at(-1)?.slug
    const catalog = readCatalog()
    const available = jokes.filter((joke) => !catalog[joke.slug]?.deleted)
    const unseen = available.filter((joke) => !seen.has(joke.slug))
    const pool = unseen.length
      ? unseen
      : available.filter((joke) => joke.slug !== last)
    const slate = pool[Math.floor(Math.random() * pool.length)] ?? available[0]
    if (!slate) throw new Error("No jokes are available in the deck.")
    return { ...game, openings: [...game.openings, { day, slug: slate.slug }] }
  })
}

export function readStashUnread() {
  return readGame().openings.filter((opening) => opening.stashNotice === "new").length
}

export function notifyStashArrival(index: number) {
  return changeGame((game) => {
    const opening = game.openings[index]
    if (!opening || opening.stashNotice === "new") return game
    const openings = game.openings.slice()
    openings[index] = { ...opening, stashNotice: "new" }
    return { ...game, openings }
  })
}

export function markStashSeen() {
  return changeGame((game) => {
    if (!game.openings.some((opening) => opening.stashNotice === "new")) return game
    return {
      ...game,
      openings: game.openings.map((opening) =>
        opening.stashNotice === "new" ? { ...opening, stashNotice: "seen" } : opening
      ),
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
