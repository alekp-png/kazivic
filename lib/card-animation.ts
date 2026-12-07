import { createPreviewPreference } from "./preview-preference"

export const cardAnimations = [
  { id: "v1", label: "Classic Flip" },
  { id: "v2", label: "Voiced Reveal" },
  { id: "v3", label: "3D Pack Burst" },
] as const

export type CardAnimation = (typeof cardAnimations)[number]["id"]

export const { usePreference: useCardAnimation, select: selectCardAnimation } =
  createPreviewPreference<CardAnimation>(
    "kazivic:card-animation",
    cardAnimations,
    "v1"
  )
