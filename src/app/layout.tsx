import type { Metadata, Viewport } from "next";
import "./globals.css";
import { barlow, londrina } from "./fonts";
import "@/styles/fx.css";
import "@/styles/journal.css";
import "@/styles/account.css";
import { Analytics } from "@/components/Analytics";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { GoogleReviewStatsProvider } from "@/components/GoogleReviewStats";
import { JsonLd } from "@/components/JsonLd";
import { VehicleProvider } from "@/components/vehicle/VehicleContext";
import { VehicleGlobalUI } from "@/components/vehicle/VehicleGlobalUI";
import { JourneyProvider } from "@/components/journey/JourneyContext";
import { JourneyGlobalUI } from "@/components/journey/JourneyGlobalUI";
import { site } from "@/data/site";
import { localBusinessSchema } from "@/lib/seo";
import { CatalogSync } from "@/components/CatalogSync";
import { ensureLiveCatalog } from "@/lib/live-catalog-server";
import { AnnouncementBar } from "@/components/announcement/AnnouncementBar";
import { giftPromoEnds, giftPromoLive, GIFT_CARD_PROMO } from "@/data/giftCards";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { MotionLayer } from "@/components/motion/MotionLayer";
import { SnowCaps } from "@/components/christmas/SnowCaps"; // CHRISTMAS
import { Snowfall } from "@/components/christmas/Snowfall"; // CHRISTMAS

// Prices come from the live catalog (Team HQ); pages refresh at most once a minute.
export const revalidate = 60;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "Mobile Car Detailing in Decatur, GA | Every Detail", template: "%s | Every Detail" },
  description: site.description,
  applicationName: site.name,
  formatDetection: { telephone: false },
  verification: process.env.NEXT_PUBLIC_GSC_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION } : undefined,
  icons: { icon: "/brand/every-detail-logo.png", apple: "/brand/every-detail-logo.png" },
};

export const viewport: Viewport = {
  themeColor: "#f3f1ec",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const catalog = await ensureLiveCatalog();
  // Hide the notice after its end date (Eastern time).
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  const manual = site.announcement && (!site.announcement.endsOn || site.announcement.endsOn >= today) ? site.announcement : null;
  // No notice written in Team HQ: show the holiday gift card deal while it's live.
  const ends = giftPromoEnds();
  const dealNotice = !manual && giftPromoLive()
    ? { text: `Holiday deal: give $${GIFT_CARD_PROMO.every} in gift cards, get $${GIFT_CARD_PROMO.reward} back${ends ? ` through ${ends}` : ""}.`, linkText: "Gift cards", linkUrl: "/gift-cards" }
    : null;
  const notice = manual ?? dealNotice;
  // suppressHydrationWarning: the homepage intro script sets data-hero-intro on <html> before hydration.
  return (
    <html lang="en" className={`${barlow.variable} ${londrina.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh">
        <CatalogSync data={catalog} />
        <a href="#main" className="site-skip-link">Skip to content</a>
        <GoogleReviewStatsProvider>
        <VehicleProvider>
        <JourneyProvider>
        <VehicleGlobalUI />
        <JourneyGlobalUI />
        <Header />
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <Footer />
        {notice ? <AnnouncementBar text={notice.text} linkText={notice.linkText} linkUrl={notice.linkUrl} hideOn={dealNotice ? "/gift-cards" : undefined} /> : null}
        <ChatWidget />
        <MotionLayer />
        <SnowCaps /> {/* CHRISTMAS */}
        <Snowfall /> {/* CHRISTMAS */}
        <JsonLd data={localBusinessSchema()} />
        <Analytics />
        </JourneyProvider>
        </VehicleProvider>
        </GoogleReviewStatsProvider>
      </body>
    </html>
  );
}
