import { createPreviewPreference } from "./preview-preference"

export const cardDesigns = [
  { id: "v1", label: "Original" },
  { id: "v2", label: "Double Frame" },
  { id: "v3", label: "Centered" },
  { id: "v4", label: "Punchline Focus" },
  { id: "v5", label: "Split Panel" },
] as const

type CardDesign = (typeof cardDesigns)[number]["id"]

export const { usePreference: useCardDesign, select: selectCardDesign } =
  createPreviewPreference<CardDesign>("kazivic:card-design", cardDesigns, "v1")
