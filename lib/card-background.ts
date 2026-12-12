import { createPreviewPreference } from "./preview-preference"

export const cardBackgrounds = [
  { id: "v1", label: "Original grid" },
  { id: "v2", label: "Cursor grid" },
  { id: "v3", label: "Dot pattern" },
] as const

export const { usePreference: useCardBackground, select: selectCardBackground } =
  createPreviewPreference("vidivic:card-background", cardBackgrounds, "v1")
