import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HALT Journal",
  description: "A simple, loving pause to come back to yourself. Daily check-ins for your 90-day journey.",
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