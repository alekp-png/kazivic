import { jokes } from "./jokes";

export type Opening = { day: string; id: string };
export type LocalGame = { openings: Opening[]; ratings: Record<string, number> };

export const emptyGame: LocalGame = { openings: [], ratings: {} };
export const gameKey = "kazivic:game";
const skopjeDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Skopje" });

export function getDay() {
  return skopjeDay.format(new Date());
}

export function readGame(): LocalGame | null {
  try {
    const saved = localStorage.getItem(gameKey);
    if (!saved) return emptyGame;
    const parsed = JSON.parse(saved) as Partial<LocalGame> | null;
    if (!parsed || !Array.isArray(parsed.openings) || !parsed.ratings) return emptyGame;
    return parsed as LocalGame;
  } catch {
    return null;
  }
}

export function writeGame(game: LocalGame) {
  try {
    localStorage.setItem(gameKey, JSON.stringify(game));
  } catch {
    // Keep the current session usable on browsers that block storage.
  }
}

export function drawJoke() {
  return jokes[Math.floor(Math.random() * jokes.length)];
}
