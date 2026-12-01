"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import styles from "./gift.module.css";
import { giftCardPackages, giftPromoEnds, giftPromoLive, giftPromoReward, GIFT_CARD_PROMO, type GiftPackageService } from "@/data/giftCards";
import { LiveReviewCount, LiveReviewRating } from "@/components/GoogleReviewStats";
import { GiftCardFace } from "./GiftCardFace";

gsap.registerPlugin(SplitText);

type Pick = GiftPackageService | "custom";
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Hero for /gift-cards. Picking an amount updates the card; "Buy" carries the pick into the
 * builder below via the "ed:gift-amount" event. While the holiday bonus is live it leads.
 */
export function GiftCardIntro() {
  const promoLive = giftPromoLive();
  const ends = giftPromoEnds();
  const packages = giftCardPackages();
  const [pick, setPick] = useState<Pick>("premium");
  const picked = packages.find((p) => p.service === pick);
  const amount = picked?.amount ?? GIFT_CARD_PROMO.every;
  const reward = picked ? giftPromoReward(picked.amount) : 0;
  const rootRef = useRef<HTMLDivElement>(null);
  const firstPick = useRef(true);

  // Entrance: headline letters rise, the card drops in and settles, then the rest follows.
  // Content is in the HTML from the start; a CSS failsafe shows it if this never runs.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reveal = () => root.classList.add(styles.isIn);
    const title = root.querySelector<HTMLElement>("h1");
    if (!title || reduced()) { reveal(); return; }
    let split: SplitText | null = null;
    let float: gsap.core.Tween | null = null;
    const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
    let cancelled = false;
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    (fonts?.ready ?? Promise.resolve()).then(() => {
      if (cancelled) return;
      split = new SplitText(title, { type: "chars", mask: "chars" });
      const cards = root.querySelectorAll<HTMLElement>("[data-hero-card]");
      reveal();
      tl.fromTo(split.chars, { yPercent: 115 }, { yPercent: 0, duration: 0.95, stagger: 0.035 }, 0.1)
        .fromTo(cards, { y: 90, rotate: 14, scale: 0.86, autoAlpha: 0 }, { y: 0, rotate: 0, scale: 1, autoAlpha: 1, duration: 1.15, ease: "back.out(1.5)" }, 0.35)
        .fromTo(root.querySelectorAll("[data-hero-more]"), { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.08 }, 0.75)
        .add(() => {
          float = gsap.to(cards, { y: -7, rotate: 1.2, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1 });
        });
    });
    return () => { cancelled = true; tl.kill(); float?.kill(); split?.revert(); };
  }, []);

  // Picking an amount gives the card a little bump so the change is felt.
  useEffect(() => {
    if (firstPick.current) { firstPick.current = false; return; }
    if (reduced()) return;
    const faces = rootRef.current?.querySelectorAll<HTMLElement>("[data-hero-card] > * > *");
    if (faces?.length) gsap.fromTo(faces, { scale: 0.94, rotate: -3 }, { scale: 1, rotate: 0, duration: 0.6, ease: "back.out(2.6)", overwrite: "auto" });
  }, [pick]);

  const buy = () => {
    window.dispatchEvent(new CustomEvent("ed:gift-amount", { detail: pick }));
    document.getElementById("gift-builder")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className={styles.hero} data-header-tone="light" aria-labelledby="gc-hero-title">
      <div ref={rootRef} className={`${styles.shell} ${styles.heroGrid} ${styles.heroIntro}`}>
        <div>
          <p className={styles.heroKicker}>Holiday gift cards</p>
          {promoLive ? (
            <h1 id="gc-hero-title" className={`${styles.heroTitle} ${styles.heroTitleDeal}`}>
              <span>Give ${GIFT_CARD_PROMO.every}.{" "}</span>
              <span>Get <em>${GIFT_CARD_PROMO.reward} back.</em></span>
            </h1>
          ) : (
            <h1 id="gc-hero-title" className={styles.heroTitle}>
              <span>Give a{" "}</span>
              <span>cleaner car.</span>
            </h1>
          )}
          <div className={styles.heroCardMobile} data-hero-card aria-hidden="true">
            <div className={styles.heroTilt}><GiftCardFace amount={amount} /></div>
          </div>
          <p className={styles.heroLede} data-hero-more>
            Good for any detail, add-on or upgrade, and it never expires.
            {promoLive
              ? <> For every ${GIFT_CARD_PROMO.every} you give someone else, ${GIFT_CARD_PROMO.reward} goes into your own rewards{ends ? ` through ${ends}` : ""}.</>
              : <> We email it to you or straight to them.</>}
          </p>

          <div className={styles.quick} data-hero-more role="radiogroup" aria-label="Gift card amount">
            {packages.map((pkg) => (
              <button key={pkg.service} type="button" role="radio" aria-checked={pick === pkg.service} onClick={() => setPick(pkg.service)}>
                <span>{pkg.label}</span>${pkg.amount}
              </button>
            ))}
            <button type="button" role="radio" aria-checked={pick === "custom"} onClick={() => setPick("custom")}>Any amount</button>
          </div>

          <div className={styles.heroBuyRow} data-hero-more>
            <button type="button" className={styles.heroBuy} onClick={buy}>
              {picked ? `Buy a $${picked.amount} gift card` : "Buy a gift card"} <span aria-hidden="true">→</span>
            </button>
            {promoLive && reward > 0 && <p className={styles.heroBuyBonus}><b>+${reward}</b> back to you</p>}
          </div>

          <p className={styles.heroProof} data-hero-more>
            <span aria-hidden="true">★</span> <LiveReviewRating /> on Google · <LiveReviewCount /> reviews · Never expires
          </p>
        </div>
        <div className={styles.heroCard} data-hero-card aria-hidden="true">
          <div className={styles.heroTilt}><GiftCardFace amount={amount} /></div>
        </div>
      </div>
    </section>
  );
}
