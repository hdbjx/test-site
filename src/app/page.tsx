import Link from "next/link";
import { giftPromoEnds, giftPromoLive, GIFT_CARD_PROMO } from "@/data/giftCards";
import { HomeArtMotion } from "@/components/HomeArtMotion";
import { HeroPlateIntro } from "@/components/HeroPlateIntro";
import { heroIntroPrepScript } from "@/lib/hero-intro";
import { XmasOrnaments } from "@/components/christmas/XmasOrnaments"; // CHRISTMAS
import { XmasLights } from "@/components/christmas/XmasLights"; // CHRISTMAS
import { XMAS_TAPE } from "@/components/christmas/tape"; // CHRISTMAS
import { HomeBookingFlow } from "@/components/HomeBookingFlow";
import { CurvedTape } from "@/components/CurvedTape";
import { AnimatedReviewCount, LiveReviewCount, LiveReviewRating } from "@/components/GoogleReviewStats";
import { MobileBookBar } from "@/components/MobileBookBar";
import { Photo } from "@/components/Photo";
import { FlutedGlassPhoto } from "@/components/FlutedGlassPhoto";
import { CareRail } from "@/components/home/CareRail";
import { TrackedLink } from "@/components/TrackedLink";
import { PersonalizedHeroTitle } from "@/components/PersonalizedHeroTitle";
import { HeroVehicleField } from "@/components/vehicle/HeroVehicleField";
import { site } from "@/data/site";
import { reviews } from "@/data/reviews";
import { paintServices } from "@/data/paint";
import { detailPlusMinimum } from "@/data/detailplus";
import { startingPrice } from "@/data/services";
import { usd } from "@/lib/format";
import { pageMetadata } from "@/lib/seo";
import { ensureLiveCatalog } from "@/lib/live-catalog-server";


// Async so the starting price follows the live catalog (Team HQ).
export async function generateMetadata() {
  await ensureLiveCatalog();
  return pageMetadata({
    title: "Mobile Car Detailing in Decatur & Atlanta | Every Detail",
    description: `Mobile car detailing in Decatur and nearby Atlanta. Our electric rigs bring their own power and water. Details from ${usd(startingPrice("maintenance"))}, priced online.`,
    path: "/",
    image: "og-default",
  });
}

const proofReviews = [
  {
    quote: "They went out of their way to accommodate my schedule, and my car was pristine when they finished.",
    author: reviews[0]?.author ?? "Google Review",
  },
  {
    quote: "He and his team arrived right on time and were very professional.",
    author: reviews[1]?.author ?? "Google Review",
  },
  {
    quote: "My 11 year-old car looks brand new.",
    author: reviews[2]?.author ?? "Google Review",
  },
];

export default async function Home() {
  await ensureLiveCatalog();
  const paintFrom = Math.min(...paintServices.map((service) => service.startingAt));
  const ceramicFrom = paintServices.find((service) => service.id === "ceramic2yr")?.startingAt ?? 895;
  return (
    <>
      <HomeArtMotion />
      <MobileBookBar />

      <section className="v29-hero" data-header-tone="brand" data-v29-scene="hero" aria-labelledby="v29-hero-title">
        <div className="v29-hero-photo" data-v29-depth><Photo id="hero" sizes="100vw" fill priority quality={55} /></div>
        <div className="v29-hero-shade" aria-hidden="true" />
        <div className="v30-hero-focus" aria-hidden="true" />
        <XmasOrnaments /> {/* CHRISTMAS */}
        {/* Before the h1 in the HTML, so it runs before the eyebrow is painted (desktop intro only). */}
        <script dangerouslySetInnerHTML={{ __html: heroIntroPrepScript }} />
        <HeroPlateIntro />
        <div className="v29-shell v29-hero-inner">
          <PersonalizedHeroTitle />
          <HeroVehicleField />
          {/* Proof: one condensed line. Rating links down to the reviews. */}
          <p className="home-hero-proof">
            <a href="#home-reviews" className="home-hero-proof-rating">
              <span className="home-hero-proof-stars" aria-hidden="true">★★★★★</span>
              <b><LiveReviewRating /></b>
              <span>· <b><LiveReviewCount /></b> Google reviews</span>
            </a>
            <span className="home-hero-proof-sep" aria-hidden="true" />
            <span>{site.award.title}</span>
            <span className="home-hero-proof-sep" aria-hidden="true" />
            <span>Trusted by Emory University &amp; Cliff Valley School</span>
          </p>
        </div>
        <div className="v29-sweep" aria-hidden="true" />
      </section>

      {/* CHRISTMAS — when removing, restore: <CurvedTape text="WE BRING THE DETAIL SHOP TO YOUR DRIVEWAY • REAL CREW • POWER + WATER INCLUDED • WE COME TO YOU • " label="Every Detail promise" /> */}
      <CurvedTape {...XMAS_TAPE} /> {/* CHRISTMAS */}

      <section className="v29-choice fx-pixel-out" data-header-tone="ink" id="pricing" data-v29-scene="choice" aria-labelledby="v29-choice-title">
        <div className="v29-shell">
          <div className="v29-choice-intro v38-choice-intro">
            <h2 id="v29-choice-title"><span>THREE WAYS{"\u00a0"}</span><span>TO GET IT CLEAN.</span></h2>
          </div>
          <div className="v29-booking" data-v29-services><HomeBookingFlow /></div>
        </div>
      </section>

      <section className="v29-work" data-header-tone="light" data-v29-work data-v29-scene="work" aria-labelledby="v29-work-title">
        <div className="v29-work-sticky">
          <div className="v29-work-heading v29-shell">
            <h2 id="v29-work-title"><span>RECENT JOBS{" "}</span><span>AROUND DECATUR.</span></h2>
          </div>
          <div className="v29-work-track" data-v29-work-track>
            <figure className="v29-shot v29-shot-a" data-v29-tilt><Photo id="work-mateo-0670" sizes="70vw" fill /></figure>
            <figure className="v29-shot v29-shot-b" data-v29-tilt><Photo id="two-tech-interior-detail" sizes="46vw" fill /></figure>
            <figure className="v29-shot v29-shot-c" data-v29-tilt><Photo id="work-finished-0771" sizes="64vw" fill /></figure>
            <figure className="v29-shot v29-shot-d" data-v29-tilt><Photo id="hq-mobile-rig-fleet" sizes="52vw" fill /></figure>
            <div className="v29-work-end">
              <p>EVERY PHOTO</p><p>HERE IS</p><strong>OUR WORK.</strong>
              <Link href="/our-work">See the full archive ↗</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="v37-story" data-header-tone="light" data-v29-story data-v29-scene="story" aria-labelledby="v37-story-title">
        <XmasLights /> {/* CHRISTMAS */}
        <div className="v29-shell v37-story-inner">
          <h2 id="v37-story-title" className="v37-story-title">
            <span>A STUDENT CREW{" "}</span>
            <span>THAT SHOWS UP ON TIME.</span>
          </h2>

          <div className="v37-story-collage v41-story-collage" aria-label="Student-built Every Detail photo collage">
            <span className="v37-story-photo v37-story-photo-a" data-v29-fly="a" data-v41-drag><Photo id="about-team" sizes="(max-width: 900px) 86vw, 34vw" fill /></span>
            <span className="v37-story-photo v37-story-photo-b" data-v29-fly="b" data-v41-drag><Photo id="hq-branded-van-side" sizes="(max-width: 900px) 70vw, 26vw" fill /></span>
            <span className="v37-story-photo v37-story-photo-c" data-v29-fly="c" data-v41-drag><Photo id="team-tablet" sizes="(max-width: 900px) 52vw, 18vw" fill /></span>
          </div>

        </div>
      </section>

      <section className="v38-proof" id="home-reviews" data-header-tone="light" data-v36-proof data-v29-scene="proof" aria-label="Customer reviews">
        <div className="v38-proof-sticky">
          <div className="v38-proof-stage">
            <div className="v41-proof-rail" data-v41-proof-rail>
              <div className="v38-proof-count v41-proof-count">
                <strong><AnimatedReviewCount /></strong>
                <span>five-star reviews on Google</span>
              </div>

              <div className="v38-proof-reviews v41-proof-reviews" aria-label="Customer review highlights">
                {proofReviews.map((review, index) => (
                  <article key={review.author} className={`v38-proof-review v38-proof-review-${index + 1} v41-proof-review`}>
                    <p>“{review.quote}”</p>
                    <footer>{review.author}</footer>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <CareRail
        cards={[
          { href: "/paint-correction", photo: "hq-black-suv-finished", title: ["PAINT", "CORRECTION"], body: "Swirls and light scratches polished out, then protected.", price: { from: usd(paintFrom) }, link: "See options" },
          { href: "/ceramic", photo: "hq-white-ioniq-front", title: ["CERAMIC", "COATING"], body: "A 2-year coating over corrected paint. Water beads off and dirt rinses away easier.", price: { from: usd(ceramicFrom) }, link: "See options" },
          { href: "/detailplus", photo: "hq-technician-window-detail", title: ["DETAIL+", ""], body: "Recurring details on a schedule you pick, weekly up to every three months.", price: { from: usd(detailPlusMinimum), unit: "a visit" }, link: "See plans" },
          { href: "/gift-cards", photo: "crew-shirt-van", title: ["GIFT", "CARDS"], body: giftPromoLive() ? `Give $${GIFT_CARD_PROMO.every} in gift cards, get $${GIFT_CARD_PROMO.reward} back for yourself${giftPromoEnds() ? ` through ${giftPromoEnds()}` : ""}.` : "Pick an amount or a detail for their car. We email it to you or straight to them.", priceNote: "Any amount", link: "Buy one" },
        ]}
      />

      <section className="v29-close" data-header-tone="light" data-v29-scene="close" aria-labelledby="v29-close-title">
        <div className="v29-close-photo"><FlutedGlassPhoto id="hq-van-through-flowers" ratio={1600 / 2400} /></div>
        <div className="v29-close-shade" />
        <div className="v29-shell v29-close-inner">
          <h2 id="v29-close-title">LIFE’S GOOD{" "}<br /><span>IN A CLEAN CAR.</span></h2>
          <TrackedLink href="/book" event="book_click" params={{ location: "home_v29_close" }} className="v29-close-cta" data-v29-magnetic>Book a detail <span>↗</span></TrackedLink>
        </div>
      </section>
    </>
  );
}
