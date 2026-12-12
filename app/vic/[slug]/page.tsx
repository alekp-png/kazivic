import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { JokeSite } from "@/components/joke-site"
import { catalogEntries } from "@/lib/catalog-entries"
import { catalogEntryToJoke } from "@/lib/joke-catalog"

const shareableEntries = catalogEntries.filter((entry) => !entry.deleted && entry.tag !== "Disabled")

export const metadata: Metadata = {
  title: "Ти пратија виц · Кажи виц",
  description: "Ти пратија виц. Ај отвори го.",
  openGraph: {
    title: "Ти пратија виц",
    description: "Ај отвори го.",
  },
}

export function generateStaticParams() {
  return shareableEntries.map(({ id }) => ({ slug: id }))
}

export default async function SharePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const entry = shareableEntries.find((item) => item.id === slug)
  if (!entry) notFound()
  return <JokeSite sharedJoke={catalogEntryToJoke(entry)} entries={catalogEntries} />
}
