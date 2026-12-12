export const undiscoveredCardbacks = [
  { label: "Goofy", artwork: "/cardbacks/goofy.webp" },
  { label: "Heart eyes", artwork: "/cardbacks/heart-eyes.webp" },
  { label: "Laugh", artwork: "/cardbacks/laugh.webp" },
  { label: "Wink", artwork: "/cardbacks/wink.webp" },
  { label: "Surprised", artwork: "/cardbacks/surprised.webp" },
  { label: "Dizzy", artwork: "/cardbacks/dizzy.webp" },
] as const

export function getUndiscoveredCardback(index: number) {
  return undiscoveredCardbacks[index % undiscoveredCardbacks.length]
}
