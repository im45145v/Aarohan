import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import localFont from "next/font/local";
import { Montserrat } from "next/font/google";
import { publicConfig } from "@/config/env";
import { FEST } from "@/data/fest";
import { MobileHeader } from "@/components/MobileHeader";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { VisibilityProvider } from "@/lib/VisibilityProvider";
import { AuthProvider } from "@/lib/auth/AuthProvider";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { BottomTabBar } from "@/components/BottomTabBar";
import { ScrollRoot } from "@/components/ScrollRoot";
import "lenis/dist/lenis.css";
import "./globals.css";

// Anton is self-hosted from the brand kit (SIL OFL, see src/fonts/OFL.txt).
const anton = localFont({
  src: "../fonts/Anton-Regular.ttf",
  weight: "400",
  variable: "--font-anton",
  display: "swap",
});

// Montserrat Regular 400 and Bold 700 only, per the brand guidelines.
const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(publicConfig.siteUrl),
  title: { default: `${FEST.name} · Inter-IIM Sports Fest`, template: `%s · ${FEST.name}` },
  description: `${FEST.name}, the inter-IIM sports fest hosted by ${FEST.host} at ${FEST.venue}, 25–27 December 2026. ${FEST.tagline}`,
  applicationName: FEST.name,
  appleWebApp: { capable: true, title: FEST.name, statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F2F0E8" },
    { media: "(prefers-color-scheme: dark)", color: "#121517" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the inline script below may set data-theme before React hydrates.
    <html
      lang="en-IN"
      className={`${anton.variable} ${montserrat.variable} js h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <AuthProvider>
          <VisibilityProvider>
            <ScrollRoot />
            <a
              href="#main"
              className="bg-fg text-bg sr-only z-50 px-4 py-2 font-bold focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
            >
              Skip to content
            </a>
            <Suspense fallback={null}>
              <MobileHeader />
              <SiteNav />
            </Suspense>
            {children}
            <SiteFooter />
            <Suspense fallback={null}>
              <BottomTabBar />
            </Suspense>
          </VisibilityProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
