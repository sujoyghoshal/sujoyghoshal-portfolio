import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk, Geist_Mono } from "next/font/google";
import "./globals.css";
import { MotionProviders } from "@/components/motion/providers";
import { themeScript } from "@/components/site/theme-toggle";
import { getSettings } from "@/lib/settings";
import { env } from "@/lib/env";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const { seo, general } = await getSettings();
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: seo.title, template: `%s · ${general.brandName}` },
    description: seo.description,
    keywords: seo.keywords.split(",").map((k) => k.trim()),
    authors: [{ name: general.brandName, url: env.siteUrl }],
    creator: general.brandName,
    alternates: { canonical: "/" },
    openGraph: { type: "website", siteName: general.brandName, title: seo.title, description: seo.description, url: env.siteUrl, locale: "en_IN" },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description },
    robots: { index: true, follow: true },
    icons: { icon: "/icon.svg", apple: "/apple-icon" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#050505" },
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${grotesk.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[10001] focus:rounded-full focus:bg-fg focus:px-4 focus:py-2 focus:text-bg">
          Skip to content
        </a>
        <MotionProviders>{children}</MotionProviders>
      </body>
    </html>
  );
}
