import { createPreviewPreference } from "./preview-preference"

export const swellingEases = [
  { id: "power2.out", label: "Cubic Out" },
  { id: "power2.in", label: "Cubic In" },
  { id: "power1.in", label: "Quad In" },
  { id: "sine.out", label: "Sine Out" },
] as const

export const { usePreference: useSwellingEase, select: selectSwellingEase, read: readSwellingEase } =
  createPreviewPreference("vidivic:swelling-ease", swellingEases, "power2.out")
