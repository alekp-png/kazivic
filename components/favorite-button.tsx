"use client"

import { Heart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { setFavorite } from "@/lib/daily-game"
import { getNavigationTarget } from "@/lib/navigation-target"

function animateFavorite(button: HTMLButtonElement) {
  const icon = button.querySelector("svg")
  const target = getNavigationTarget("favorites")
  if (!icon || !target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

  const start = icon.getBoundingClientRect()
  const destination = target.getBoundingClientRect()
  const heart = icon.cloneNode(true) as SVGElement
  heart.classList.add("favorite-flying-heart")
  heart.style.left = `${start.left - start.width * 0.25}px`
  heart.style.top = `${start.top - start.height * 0.25}px`
  heart.style.width = `${start.width * 1.5}px`
  heart.style.height = `${start.height * 1.5}px`
  document.body.appendChild(heart)
  const x = destination.left + destination.width / 2 - (start.left + start.width / 2)
  const y = destination.top + destination.height / 2 - (start.top + start.height / 2)
  const flight = heart.animate([
    { transform: "translate(0, 0) scale(1)", opacity: 1 },
    { transform: `translate(${x}px, ${y}px) scale(.6)`, opacity: 1, offset: .85 },
    { transform: `translate(${x}px, ${y}px) scale(.35)`, opacity: 0 },
  ], { duration: 800 / 0.7, easing: "cubic-bezier(.4, 0, .2, 1)" })
  void flight.finished.catch(() => {}).finally(() => heart.remove())
}

export function FavoriteButton({ slug, favorite, iconOnly = false }: { slug: string; favorite: boolean; iconOnly?: boolean }) {
  return (
    <Button
      type="button"
      size={iconOnly ? "default" : "sm"}
      variant={iconOnly ? "outline" : "ghost"}
      className="favorite-button"
      aria-label={iconOnly ? "Зачувај во Зачувани" : undefined}
      aria-pressed={favorite}
      onClick={(event) => {
        const button = event.currentTarget
        const icon = button.querySelector("svg")
        if (icon && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          icon.getAnimations().forEach((animation) => animation.cancel())
          const nextColor = favorite ? "var(--foreground)" : "var(--brand-accent)"
          const nextFill = favorite ? "none" : nextColor
          const pulse = icon.animate([
            { transform: "scale(1)", color: nextColor, fill: nextFill, easing: "cubic-bezier(.33, 1, .68, 1)" },
            { transform: "scale(1.55)", offset: .4, easing: "cubic-bezier(.34, 1.56, .64, 1)" },
            { transform: "scale(1)", color: nextColor, fill: nextFill },
          ], { duration: 640 })
          if (!favorite) {
            const ring = button.querySelector(".save-heart-ring")
            ring?.getAnimations().forEach((animation) => animation.cancel())
            ring?.animate([
              { transform: "scale(.5)", opacity: .85 },
              { transform: "scale(1.9)", opacity: 0 },
            ], { delay: 256, duration: 350, easing: "ease-out" })
            void pulse.finished.then(() => {
              if (button.isConnected && button.getAttribute("aria-pressed") === "true") animateFavorite(button)
            }).catch(() => {})
          }
        }
        void setFavorite(slug, !favorite)
      }}
    >
      <span className="save-heart" aria-hidden="true">
        <Heart />
        {iconOnly && <span className="save-heart-ring" />}
      </span>
      {iconOnly ? (favorite ? "Зачувано" : "Зачувај") : "Омилен виц"}
    </Button>
  )
}
