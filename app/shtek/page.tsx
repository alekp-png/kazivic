import type { Metadata } from "next"
import { FavoriteJokes } from "@/components/favorite-jokes"
import { catalogEntries } from "@/lib/catalog-entries"

export const metadata: Metadata = { title: "Омилени · Кажи виц" }

export default function FavoritesPage() {
  return <FavoriteJokes entries={catalogEntries} />
}
