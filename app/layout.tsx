import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/onest";
import "@fontsource-variable/manrope";
import "./globals.css";

export const metadata: Metadata = {
  title: "Кажи виц",
  description: "Еден виц на ден. Отвори ја картата и види што ти се падна.",
};

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="mk"><body>{children}</body></html>;
}
