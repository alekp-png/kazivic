"use client"

import { Heart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { setFavorite } from "@/lib/daily-game"

export function FavoriteButton({ slug, favorite, iconOnly = false }: { slug: string; favorite: boolean; iconOnly?: boolean }) {
  return (
    <Button
      type="button"
      size={iconOnly ? "default" : "sm"}
      variant={iconOnly ? "outline" : "ghost"}
      className="favorite-button"
      aria-label={iconOnly ? "Омилен виц" : undefined}
      aria-pressed={favorite}
      onClick={() => void setFavorite(slug, !favorite)}
    >
      <Heart aria-hidden="true" />
      {!iconOnly && "Омилен виц"}
    </Button>
  )
}
