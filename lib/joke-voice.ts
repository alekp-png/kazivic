import { developmentJoke, type Joke } from "./jokes"

export const jokeVoice = {
  file: "audio/recycle-bin-with-comic-laugh.mp3",
  // Seconds in the trimmed recording. The dash shares the first punchline cue.
  cues: [
    [0.98, "cascade"], // Баки,
    [1.72, "slide"], // што
    [2.08, "drop"], // праи
    [2.39, "expand"], // циган
    [2.72, "swing"], // кога
    [2.98, "spring"], // пали
    [3.28, "ripple"], // компјутер?
    [5.17, "draw"], // -
    [5.17, "bend"], // Буричка
    [5.81, "flick"], // у
    [5.87, "unfold"], // Recycle
    [6.48, "stamp"], // Bin.
  ],
  duration: 6.83,
} as const

export type JokeVoiceCue = (typeof jokeVoice.cues)[number]

export function getJokeVoice(joke?: Joke) {
  if (
    joke?.slug === developmentJoke.slug &&
    joke.lines.length === developmentJoke.lines.length &&
    joke.lines.every((line, index) => line === developmentJoke.lines[index])
  ) {
    return jokeVoice
  }
}
