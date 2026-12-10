import { createPreviewPreference } from "./preview-preference"

export const strokeEasings = [
  { id: "expo", label: "Ease In Out Expo" },
  { id: "circ", label: "Ease In Out Circ" },
] as const

type StrokeEasing = (typeof strokeEasings)[number]["id"]

export const { usePreference: useStrokeEasing, select: selectStrokeEasing, read: readStrokeEasing } =
  createPreviewPreference<StrokeEasing>("kazivic:stroke-easing", strokeEasings, "expo")
