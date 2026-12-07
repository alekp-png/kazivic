export const undiscoveredCardbacks = [
  { label: "Wink", artwork: "/card-smile.webp" },
  { label: "Laugh", artwork: "/card-faces/laugh.webp" },
  { label: "Side eye", artwork: "/card-faces/side-eye.webp" },
  { label: "Surprised", artwork: "/card-faces/surprised.webp" },
  { label: "Smirk", artwork: "/card-faces/smirk.webp" },
  { label: "Grumpy", artwork: "/card-faces/grumpy.webp" },
  { label: "Heart eyes", artwork: "/card-faces/heart-eyes.webp" },
  { label: "Dizzy", artwork: "/card-faces/dizzy.webp" },
  { label: "Goofy", artwork: "/card-faces/goofy.webp" },
  { label: "Nervous", artwork: "/card-faces/nervous.webp" },
] as const

export function getUndiscoveredCardback(index: number) {
  return undiscoveredCardbacks[index % undiscoveredCardbacks.length]
}
