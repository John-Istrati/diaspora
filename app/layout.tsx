import type { Metadata } from "next";
import Script from "next/script";
import { Manrope, Playfair_Display } from "next/font/google";
import "./globals.css";
import { AppToaster } from "@/components/ui/toaster";
import { Navbar } from "@/components/layout/navbar";
import { ChunkReloadGuard } from "@/components/layout/chunk-reload-guard";
import { RunningNewsFeed } from "@/components/news/running-news-feed";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";

export const metadata: Metadata = {
  title: "Diaspora Hub",
  description: "Forum geo-based pentru diaspora românească"
};

const bodyFont = Manrope({
  subsets: ["latin"],
  variable: "--font-body"
});

const headingFont = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-heading",
  weight: ["600", "700"]
});

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ro">
      <body className={`${bodyFont.variable} ${headingFont.variable} text-ink`}>
        {process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID ? (
          <Script
            id="adsense-script"
            async
            strategy="afterInteractive"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID}`}
            crossOrigin="anonymous"
          />
        ) : null}
        <ChunkReloadGuard />
        <PageViewTracker />
        <Navbar />
        <RunningNewsFeed />
        <main className="mx-auto w-full max-w-7xl px-4 py-7 md:px-6">{children}</main>
        <AppToaster />
      </body>
    </html>
  );
}
