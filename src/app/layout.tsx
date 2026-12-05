import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import localFont from "next/font/local";
import { Montserrat } from "next/font/google";
import { publicConfig } from "@/config/env";
import { FEST } from "@/data/fest";
import { MobileHeader } from "@/components/MobileHeader";
import { SideMenu } from "@/components/SideMenu";
import { VisibilityProvider } from "@/lib/VisibilityProvider";
import { AuthProvider } from "@/lib/auth/AuthProvider";
import { BottomTabBar } from "@/components/BottomTabBar";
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
  themeColor: "#212629",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${anton.variable} ${montserrat.variable} h-full antialiased`}>
      <body className="bg-charcoal text-paper flex min-h-full flex-col">
        <AuthProvider>
          <VisibilityProvider>
            <a
              href="#main"
              className="bg-paper text-ink sr-only z-50 px-4 py-2 font-bold focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
            >
              Skip to content
            </a>
            <Suspense fallback={null}>
              <SideMenu />
            </Suspense>
            <div className="flex min-h-full flex-1 flex-col md:pl-[248px]">
              <Suspense fallback={null}>
                <MobileHeader />
              </Suspense>
              <main
                id="main"
                className="mx-auto w-full max-w-3xl flex-1 px-5 pt-2 pb-28 md:px-8 md:pt-10 md:pb-12"
              >
                {children}
              </main>
            </div>
            <Suspense fallback={null}>
              <BottomTabBar />
            </Suspense>
          </VisibilityProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
