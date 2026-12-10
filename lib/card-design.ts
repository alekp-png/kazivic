import { createPreviewPreference } from "./preview-preference"

export const cardDesigns = [
  { id: "v1", label: "Original" },
] as const

type CardDesign = (typeof cardDesigns)[number]["id"]

export const { usePreference: useCardDesign, select: selectCardDesign } =
  createPreviewPreference<CardDesign>("kazivic:card-design", cardDesigns, "v1")
