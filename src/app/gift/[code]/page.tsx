import Link from "next/link";
import { GiftCardFace } from "@/components/gift-cards/GiftCardFace";
import styles from "@/components/gift-cards/gift.module.css";
import { site } from "@/data/site";
import { pageMetadata } from "@/lib/seo";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Landing page for the QR sticker on printed gift cards: everydetail.co/gift/ED-XXXX-XXXX-XXXX.
 * Shows the live balance and books with the code filled in. Unsold (inactive) cards show $0
 * and a team-only activation link that opens Team HQ.
 */

export const dynamic = "force-dynamic";
export const metadata = pageMetadata({
  title: "Your gift card | Every Detail",
  description: "Check your Every Detail gift card balance and book a detail with it.",
  path: "/gift",
  noindex: true,
});

const CODE_RE = /^ED-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/;
const TEAM_URL = (process.env.NEXT_PUBLIC_TEAM_URL || "https://team.everydetail.co").replace(/\/$/, "");

type Card = { code: string; balance_cents: number; status: string; recipient_name: string | null; expires_at: string | null };

async function findCard(code: string): Promise<Card | null> {
  if (!CODE_RE.test(code)) return null;
  try {
    const { data } = await supabaseAdmin()
      .from("gift_cards")
      .select("code, balance_cents, status, recipient_name, expires_at")
      .eq("code", code)
      .maybeSingle();
    return (data as Card | null) ?? null;
  } catch {
    return null;
  }
}

const usd = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);

export default async function GiftCardBalancePage({ params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params;
  const code = decodeURIComponent(raw).trim().toUpperCase();
  const card = await findCard(code);

  const expired = !!card?.expires_at && new Date(card.expires_at).getTime() <= Date.now();
  const balance = card ? Number(card.balance_cents || 0) : 0;
  const state: "ready" | "used" | "inactive" | "missing" =
    !card || card.status === "void" || expired ? "missing"
    : card.status === "inactive" ? "inactive"
    : card.status === "active" && balance > 0 ? "ready"
    : "used";

  const copy = {
    ready: { top: `${usd(balance)} left`, bottom: "on your card.", lede: "Use it on any detail, add-on or upgrade. Book a time and the card is applied when you check out." },
    used: { top: "This card", bottom: "is all used up.", lede: "There’s no balance left on this one. You can still book a detail, or grab another card for someone else." },
    inactive: { top: "Not active", bottom: "just yet.", lede: "Gift cards go live when they’re sold. If this one was just handed to you, give it a minute, or text us and we’ll sort it out." },
    missing: { top: "We can’t find", bottom: "that card.", lede: "Double-check the code on the sticker. If it still won’t come up, text us a photo of the card." },
  }[state];

  return (
    <main className={styles.page}>
      <section className={styles.hero} data-header-tone="light" aria-labelledby="gift-balance-title">
        <div className={`${styles.shell} ${styles.heroGrid}`}>
          <div>
            <h1 id="gift-balance-title" className={styles.heroTitle}>
              <span>{copy.top}{" "}</span>
              <span>{copy.bottom}</span>
            </h1>
            <p className={styles.heroLede}>{copy.lede}</p>
            {card && state !== "missing" && <p className={styles.heroLede} style={{ marginTop: "1rem", fontFamily: "var(--font-mono, ui-monospace, monospace)", letterSpacing: "0.08em" }}>{card.code}</p>}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.8rem", marginTop: "2rem" }}>
              {state === "ready" && <Link className={styles.lightCta} href={`/book?gift=${encodeURIComponent(code)}`}>Book with this card</Link>}
              {(state === "ready" || state === "used") && <Link className={styles.lightLink} href={`/account?claim=${encodeURIComponent(code)}`}>Add to my account</Link>}
              {state === "used" && <Link className={styles.lightCta} href="/book">Book a detail</Link>}
              {(state === "inactive" || state === "missing") && <a className={styles.lightCta} href={site.phone.sms}>Text us</a>}
              {state !== "ready" && <Link className={styles.lightLink} href="/gift-cards">Gift cards</Link>}
            </div>
            {state === "inactive" && (
              <p className={styles.heroLede} style={{ marginTop: "2.4rem", fontSize: "0.85rem", opacity: 0.6 }}>
                Every Detail team: <a href={`${TEAM_URL}/gift-cards?activate=${encodeURIComponent(code)}`} style={{ color: "inherit", textDecoration: "underline" }}>activate this card</a>
              </p>
            )}
          </div>
          <div className={styles.heroCard} aria-hidden="true">
            <div className={styles.heroTilt}><GiftCardFace amount={state === "ready" ? Math.floor(balance / 100) : 0} to={card?.recipient_name ?? undefined} /></div>
          </div>
        </div>
      </section>
    </main>
  );
}
