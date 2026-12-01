"use client";

import styles from "./gift.module.css";
import { giftCardPackages, giftPromoEnds, giftPromoLive, GIFT_CARD_PROMO } from "@/data/giftCards";
import { GiftCardFace } from "./GiftCardFace";


/** Hero for /gift-cards. Quick amounts preselect the builder below via the "ed:gift-amount" event. */
export function GiftCardIntro() {
  const promoLive = giftPromoLive();
  const ends = giftPromoEnds();
  const scrollToBuilder = () => {
    document.getElementById("gift-builder")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const chooseAmount = (service: string) => {
    window.dispatchEvent(new CustomEvent("ed:gift-amount", { detail: service }));
    scrollToBuilder();
  };

  return (
    <section className={styles.hero} data-header-tone="light" aria-labelledby="gc-hero-title">
      <div className={`${styles.shell} ${styles.heroGrid}`}>
        <div>
          <p className={styles.kicker}>Every Detail / Gift cards</p>
          <h1 id="gc-hero-title" className={styles.heroTitle}>
            <span>Give a{" "}</span>
            <span>cleaner car.</span>
          </h1>
          <p className={styles.heroLede}>A real Every Detail gift card for any detail, add-on or upgrade. Pay by Venmo or Zelle and we activate it as soon as payment is confirmed.</p>
          {promoLive && (
            <div className={styles.deal}>
              <p>Give ${GIFT_CARD_PROMO.every}. <em>Get ${GIFT_CARD_PROMO.reward} back.</em></p>
              <small>For every ${GIFT_CARD_PROMO.every} in gift cards you buy for someone else, ${GIFT_CARD_PROMO.reward} goes into your rewards{ends ? `. Through ${ends}.` : "."}</small>
            </div>
          )}
          <p className={styles.quickLabel}>Gift a detail</p>
          <div className={styles.quick} role="group" aria-label="Gift card amounts">
            {giftCardPackages().map((pkg) => (
              <button key={pkg.service} type="button" onClick={() => chooseAmount(pkg.service)}><span>{pkg.label}</span><small>from</small>${pkg.amount}</button>
            ))}
            <button type="button" onClick={scrollToBuilder}>Any amount</button>
          </div>
          <dl className={styles.heroFacts}>
            <div><dt>Value</dt><dd>Never expires</dd></div>
            <div><dt>Works on</dt><dd>Any service</dd></div>
            <div><dt>Pay with</dt><dd>Venmo / Zelle</dd></div>
          </dl>
        </div>
        <div className={styles.heroCard} aria-hidden="true">
          <GiftCardFace amount={250} />
        </div>
      </div>
    </section>
  );
}
