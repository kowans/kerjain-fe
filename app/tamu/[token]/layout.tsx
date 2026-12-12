import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Papan tamu | Kerjain",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function TamuLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}