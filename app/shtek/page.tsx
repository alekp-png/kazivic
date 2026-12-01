import type { Metadata } from "next"
import { JokeSite } from "@/components/joke-site"

export const metadata: Metadata = { title: "Штек · Кажи виц" }

export default function CollectionPage() {
  return <JokeSite collection />
}
