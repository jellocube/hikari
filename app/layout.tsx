import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hikari — Japanese Learning Game",
  description:
    "A calm, playful Japanese vocabulary game for phrases, grammar, kana, radicals, food, culture, and more.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
