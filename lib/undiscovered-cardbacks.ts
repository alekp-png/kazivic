export const undiscoveredCardbacks = [
  { label: "Goofy", artwork: "/cardbacks/goofy.png" },
  { label: "Heart eyes", artwork: "/cardbacks/heart-eyes.png" },
  { label: "Laugh", artwork: "/cardbacks/laugh.png" },
  { label: "Wink", artwork: "/cardbacks/wink.png" },
  { label: "Surprised", artwork: "/cardbacks/surprised.png" },
  { label: "Dizzy", artwork: "/cardbacks/dizzy.png" },
] as const

export function getUndiscoveredCardback(index: number) {
  return undiscoveredCardbacks[index % undiscoveredCardbacks.length]
}
