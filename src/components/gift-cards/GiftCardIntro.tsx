"use client";

import { useState } from "react";
import styles from "./gift.module.css";
import { giftCardPackages, giftPromoEnds, giftPromoLive, giftPromoReward, GIFT_CARD_PROMO, type GiftPackageService } from "@/data/giftCards";
import { LiveReviewCount, LiveReviewRating } from "@/components/GoogleReviewStats";
import { GiftCardFace } from "./GiftCardFace";

type Pick = GiftPackageService | "custom";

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

  const buy = () => {
    window.dispatchEvent(new CustomEvent("ed:gift-amount", { detail: pick }));
    document.getElementById("gift-builder")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section className={styles.hero} data-header-tone="light" aria-labelledby="gc-hero-title">
      <div className={`${styles.shell} ${styles.heroGrid}`}>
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
          <p className={styles.heroLede}>
            Good for any detail, add-on or upgrade, and it never expires.
            {promoLive
              ? <> For every ${GIFT_CARD_PROMO.every} you give someone else, ${GIFT_CARD_PROMO.reward} goes into your own rewards{ends ? ` through ${ends}` : ""}.</>
              : <> We email it to you or straight to them.</>}
          </p>

          <div className={styles.quick} role="radiogroup" aria-label="Gift card amount">
            {packages.map((pkg) => (
              <button key={pkg.service} type="button" role="radio" aria-checked={pick === pkg.service} onClick={() => setPick(pkg.service)}>
                <span>{pkg.label}</span>${pkg.amount}
              </button>
            ))}
            <button type="button" role="radio" aria-checked={pick === "custom"} onClick={() => setPick("custom")}>Any amount</button>
          </div>

          <div className={styles.heroBuyRow}>
            <button type="button" className={styles.heroBuy} onClick={buy}>
              {picked ? `Buy a $${picked.amount} gift card` : "Buy a gift card"} <span aria-hidden="true">→</span>
            </button>
            {promoLive && reward > 0 && <p className={styles.heroBuyBonus}><b>+${reward}</b> back to you</p>}
          </div>

          <p className={styles.heroProof}>
            <span aria-hidden="true">★</span> <LiveReviewRating /> on Google · <LiveReviewCount /> reviews · Never expires
          </p>
        </div>
        <div className={styles.heroCard} aria-hidden="true">
          <GiftCardFace amount={amount} />
        </div>
      </div>
    </section>
  );
}
