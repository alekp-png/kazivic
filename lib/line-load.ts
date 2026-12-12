import { createPreviewPreference } from "./preview-preference"

export const lineLoads = [
  { id: "v1", label: "Inner border" },
  { id: "v2", label: "Outer outline" },
  { id: "v3", label: "Outer outline with fade" },
  { id: "v4", label: "Emoji color fill" },
] as const

export const { usePreference: useLineLoad, select: selectLineLoad, read: readLineLoad } =
  createPreviewPreference("vidivic:line-load", lineLoads, "v1")
