import type { Metadata } from "next";
import { Suspense } from "react";
import { MobileNav } from "@/components/mobile-nav";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { WhatsappFloat } from "@/components/whatsapp-float";
import "./globals.css";

export const instant = false;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "DREAM AFRICAN STORE",
    template: "%s · DREAM AFRICAN STORE",
  },
  description: "Clothes, shoes, and wigs — contemporary pieces for the United States.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="flex min-h-full flex-col bg-surface font-sans text-ink antialiased">
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <Suspense fallback={<header className="h-[6.75rem] border-b border-line bg-white" />}>
          <SiteHeader />
        </Suspense>
        <div id="content" className="flex-1 pb-20 lg:pb-0">
          {children}
        </div>
        <Suspense fallback={<footer className="h-40 border-t border-line" />}>
          <SiteFooter />
        </Suspense>
        <MobileNav />
        <Suspense fallback={null}>
          <WhatsappFloat />
        </Suspense>
      </body>
    </html>
  );
}
