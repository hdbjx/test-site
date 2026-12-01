import { PRICING, services, type VehicleId } from "@/data/services";

/** Quick-pick gift card amounts. Team HQ → Settings can change these. */
export const GIFT_CARD_PRESETS: number[] = [100, 150, 250, 400];

/** Gift card "packages": a detail priced for the recipient's vehicle. Each is just a dollar amount,
 *  sent to the backend exactly like a typed amount. Read at render so live pricing applies. */
export const GIFT_PACKAGE_SERVICES = ["maintenance", "premium", "factoryReset"] as const;
export type GiftPackageService = (typeof GIFT_PACKAGE_SERVICES)[number];
export function giftCardPackages(vehicle: VehicleId = "sedan"): { service: GiftPackageService; label: string; amount: number }[] {
  return GIFT_PACKAGE_SERVICES.map((service) => ({ service, label: services[service].name, amount: PRICING[vehicle][service].price }));
}

/** Holiday bonus: buy a gift card for someone else and get rewards back. Team HQ → Settings
 *  (company_settings 'gift_card_promo') controls it; off here so the site never promises a bonus
 *  the database isn't set up to pay. Dollars; dates are Eastern and inclusive. */
export type GiftCardPromo = { enabled: boolean; name: string; every: number; reward: number; startsOn: string; endsOn: string };
export const GIFT_CARD_PROMO: GiftCardPromo = { enabled: false, name: "Holiday bonus", every: 100, reward: 20, startsOn: "", endsOn: "" };

const easternToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

export function giftPromoLive(promo: GiftCardPromo = GIFT_CARD_PROMO): boolean {
  if (!promo.enabled || !(promo.every > 0) || !(promo.reward > 0)) return false;
  const today = easternToday();
  return (!promo.startsOn || today >= promo.startsOn) && (!promo.endsOn || today <= promo.endsOn);
}

/** Rewards earned on a gift of `amount` dollars (whole steps only: $250 → 2 × $20). */
export function giftPromoReward(amount: number, promo: GiftCardPromo = GIFT_CARD_PROMO): number {
  if (!giftPromoLive(promo) || !Number.isFinite(amount)) return 0;
  return Math.floor(amount / promo.every) * promo.reward;
}

/** "Dec 31" from "2026-12-31". */
export function giftPromoEnds(promo: GiftCardPromo = GIFT_CARD_PROMO): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(promo.endsOn)) return "";
  const [y, m, d] = promo.endsOn.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

/** Same rule the database uses: the recipient isn't the buyer. */
export function giftIsForSomeoneElse(buyerName: string, recipientName: string, buyerEmail = "", recipientEmail = ""): boolean {
  const n = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
  if (!n(recipientName) || n(recipientName) === n(buyerName)) return false;
  const be = buyerEmail.trim().toLowerCase();
  const re = recipientEmail.trim().toLowerCase();
  return !(be && re && be === re);
}
