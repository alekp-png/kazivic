const version = process.env.NEXT_PUBLIC_KAZIVIC_VERSION
const basePath = process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE

export const savedPreviewPreferences: Readonly<Record<string, string>> | undefined =
  basePath && (version === "v7" || version === "v8") ? {
    "kazivic:card-animation": "v5",
    "kazivic:card-design": "v1",
    "kazivic:card-face-style-v2": "quote",
    "kazivic:card-tilt": '{"x":11,"y":45,"z":1}',
    "kazivic:stroke-easing": "circ",
    "vidivic:card-background": "v2",
    "vidivic:line-load": "v4",
    "vidivic:site-font": "commissioner",
    "vidivic:swelling-ease": "power2.in",
  } : undefined

export const hasPreviewControls = !basePath || Boolean(savedPreviewPreferences)

export function previewStorageKey(key: string) {
  return savedPreviewPreferences ? `${key}:${version}` : key
}
