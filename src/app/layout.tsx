import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Personal Gemini Journal",
  description: "A secure, AI-powered journaling application",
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
