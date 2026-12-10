import type { Metadata } from "next"
import { FavoriteJokes } from "@/components/favorite-jokes"

export const metadata: Metadata = { title: "Омилени · Кажи виц" }

export default function FavoritesPage() {
  return <FavoriteJokes />
}
