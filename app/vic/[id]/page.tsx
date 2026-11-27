import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JokeSite } from "../../joke-site";
import { jokes } from "../../jokes";

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return jokes.map(({ id }) => ({ id }));
}

export function generateMetadata(): Metadata {
  return {
    title: "Ти пратија виц | Кажи виц",
    description: "Ти пратија виц. Ај отвори го.",
    openGraph: {
      title: "Ти пратија виц",
      description: "Ај отвори го.",
    },
  };
}

export default async function SharedJoke({ params }: Props) {
  const { id } = await params;
  const joke = jokes.find((entry) => entry.id === id);
  if (!joke) notFound();
  return <JokeSite sharedJoke={joke} />;
}
