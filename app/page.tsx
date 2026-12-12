import type { Metadata } from "next"
import { JokeSite } from "@/components/joke-site"
import { catalogEntries } from "@/lib/catalog-entries"

export const metadata: Metadata =
  process.env.NEXT_PUBLIC_KAZIVIC_VERSION === "draft"
    ? { other: { "oai-annotation-editor-default-mode": "advanced" } }
    : {}

export default function Home() {
  return <JokeSite entries={catalogEntries} />
}
