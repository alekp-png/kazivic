import { createPreviewPreference } from "./preview-preference"

export const cardRarities = [
  ["common", "Common", "#9BA4AB"],
  ["rare", "Rare", "#69C0AB"],
  ["epic", "Epic", "#9C84CC"],
  ["legendary", "Legendary", "#CCA866"],
] as const

export const commonRarityColor = cardRarities[0][2]
export type CardRarity = (typeof cardRarities)[number][0]

export function getRarityColor(rarity: CardRarity | undefined) {
  return cardRarities.find(([id]) => id === rarity)?.[2] ?? commonRarityColor
}

export const cardFaceStyles = [
  { id: "neutral", label: "Original" },
  { id: "colored", label: "Rarity Stroke" },
  { id: "quote", label: "Quote Mark" },
] as const

export const { usePreference: useCardFaceStyle, select: selectCardFaceStyle } =
  createPreviewPreference(
    "kazivic:card-face-style-v2",
    cardFaceStyles,
    "quote",
    { currentOnly: false }
  )
