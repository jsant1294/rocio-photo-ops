import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rocio Photo Ops AI",
  description: "AI-native photography operating system for modern studios",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
