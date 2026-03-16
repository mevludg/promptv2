import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Prompt Console – AI Prompt Optimizer",
  description:
    "Refined prompt console for modern image and video tools. Turn rough ideas into production-ready prompts with short and negative variants, style controls, and export-ready output.",
  openGraph: {
    title: "Prompt Console – AI Prompt Optimizer",
    description:
      "Turn rough ideas into production-ready prompts for Gemini, Midjourney, Kling, and Higgsfield with length control, style modifiers, reference-aware guidance, and export-ready variants.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
