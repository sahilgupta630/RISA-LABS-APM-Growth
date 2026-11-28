import type { Metadata } from "next";
import "./globals.css";

// Fonts load at runtime from Google Fonts (not next/font, which downloads at build time and fails offline).
// Offline, the stacks in globals.css fall back to system fonts, so nothing breaks.

export const metadata: Metadata = {
  title: "Sponsor Growth Center",
  description: "Command center for festival sponsorship: funnel analytics, pipeline, tasks and an AI growth copilot.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" />
      </head>
      <body className="font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
