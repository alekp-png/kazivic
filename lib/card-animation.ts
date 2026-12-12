import { createPreviewPreference } from "./preview-preference"

export const cardAnimations = [
  { id: "v1", label: "Classic Flip" },
  { id: "v2", label: "Voiced Reveal" },
  { id: "v3", label: "3D Pack Burst" },
  { id: "v4", label: "Rarity Burst" },
  { id: "v5", label: "Quick Pop", aliases: ["v6"] },
  { id: "tilted-pop", version: "v6", label: "Tilted Pop" },
  { id: "v7", label: "Swell Tilt" },
  { id: "v8", label: "Tremble Pop" },
] as const

export type CardAnimation = (typeof cardAnimations)[number]["id"]

export function usesPressurePop(animation: CardAnimation) {
  return animation === "v5" || animation === "tilted-pop" || animation === "v7" || animation === "v8"
}

export function usesRarityBurst(animation: CardAnimation) {
  return animation === "v4" || usesPressurePop(animation)
}

export function usesPackArtwork(animation: CardAnimation) {
  return animation === "v3" || usesRarityBurst(animation)
}

export const { usePreference: useCardAnimation, select: selectCardAnimation } =
  createPreviewPreference<CardAnimation>(
    "kazivic:card-animation",
    cardAnimations,
    "v4"
  )
