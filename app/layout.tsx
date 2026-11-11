import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import localFont from "next/font/local";
import { AppProviders } from "@/components/providers/app-providers";
import "./globals.css";

const syne = localFont({
  src: "./fonts/syne-latin.woff2",
  variable: "--font-syne",
  weight: "500 800",
  display: "swap",
});

export const metadata: Metadata = {
  title: "pakpush",
  description:
    "Create professional product images with AI, prepare social content, and publish across your channels.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable} ${syne.variable} h-full overflow-hidden antialiased`}
    >
      <body
        suppressHydrationWarning
        className="flex h-full flex-col overflow-hidden font-sans"
      >
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
