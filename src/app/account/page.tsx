import Link from "next/link";
import { redirect } from "next/navigation";
import { LiveJobPortal } from "@/components/account/LiveJobPortal";
import { XmasLights } from "@/components/christmas/XmasLights"; // CHRISTMAS
import type { PortalJob } from "@/lib/client-portal";
import { ProfileForm } from "@/components/account/ProfileForm";
import { GiftCardClaim } from "@/components/account/GiftCardClaim";
import { giftPromoEnds, giftPromoLive, GIFT_CARD_PROMO } from "@/data/giftCards";
import { VehicleManager } from "@/components/account/VehicleManager";
import { getMyGiftCards, getMyJobs, getMyPortalJobs, getMyRewardBalance, getSession, type ClientGiftCard, type ClientJob } from "@/lib/supabase/account";
import { supabaseConfigured } from "@/lib/supabase/config";
import { pageMetadata } from "@/lib/seo";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { conditionReportJobIds } from "@/lib/condition-report";
import { ensureLiveCatalog } from "@/lib/live-catalog-server";

/** Past jobs store the service as a display name; match it back to a bookable service. */
function bookAgainHref(serviceName: string | null | undefined) {
  const name = (serviceName ?? "").toLowerCase();
  const service = name.includes("factory") ? "factoryReset" : name.includes("premium") ? "premium" : name.includes("maintenance") ? "maintenance" : null;
  return service ? `/book?service=${service}` : "/book";
}

export const metadata = pageMetadata({ title: "Your account | Every Detail", description: "Your vehicles, bookings, credit, and live detail status.", path: "/account", noindex: true });
export const dynamic = "force-dynamic";

const TZ = "America/New_York";
const when = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", day: "numeric", year: "numeric" }).format(new Date(iso));

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ claim?: string }> }) {
  if (!supabaseConfigured) redirect("/book");
  await ensureLiveCatalog(); // holiday gift card deal line
  const session = await getSession();
  if (session.state === "signed-out") {
    // Came from a gift card's "Add to my account": come back here with the code after signing in.
    const { claim } = await searchParams;
    const code = (claim ?? "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 20);
    redirect(code ? `/account/sign-in?next=${encodeURIComponent(`/account?claim=${code}`)}` : "/account/sign-in");
  }

  if (session.state === "unconfirmed" || session.state === "staff") {
    return (
      <div className="acct acct-state">
        <section className="acct-state-card" data-header-tone="light">
          <p className="acct-kicker">Every Detail account</p>
          <h1>{session.state === "unconfirmed" ? "Check your email." : "Staff account."}</h1>
          <p>{session.state === "unconfirmed" ? `Confirm ${session.email} to finish setting up your customer account.` : `${session.email} is connected to the Every Detail team. Use the team app for work scheduling.`}</p>
          <form action="/auth/sign-out" method="post"><button className="acct-btn acct-btn-ghost">Sign out</button></form>
        </section>
      </div>
    );
  }

  const { account, garage, email } = session;
  let jobs: ClientJob[] = [];
  let portalJobs: PortalJob[] = [];
  let giftCards: ClientGiftCard[] = [];
  let rewards = { balance_cents: 0, lifetime_earned_cents: 0, lifetime_redeemed_cents: 0 };
  let portalLoadFailed = false;

  try {
    [jobs, portalJobs, giftCards, rewards] = await Promise.all([getMyJobs(), getMyPortalJobs(), getMyGiftCards(), getMyRewardBalance()]);
  } catch (error) {
    portalLoadFailed = true;
    console.error("Account data failed to load", error);
    try { [jobs, giftCards, rewards] = await Promise.all([getMyJobs(), getMyGiftCards(), getMyRewardBalance()]); }
    catch (jobsError) { console.error("Account history failed to load", jobsError); }
  }

  const now = Date.now();
  const past = jobs.filter((job) => job.status === "complete" || (job.status !== "cancelled" && Date.parse(job.scheduled_start) <= now)).slice(0, 8);
  let reportJobs = new Set<string>();
  try { reportJobs = await conditionReportJobIds(supabaseAdmin(), past.map((job) => job.id)); }
  catch (error) { console.error("Condition reports failed to load", error); }
  const first = account.full_name.split(" ")[0];
  const giftBalance = giftCards.reduce((sum, card) => sum + card.balance_cents, 0);
  const totalCredit = rewards.balance_cents + giftBalance;
  const activeCount = portalJobs.length;
  const completedCount = jobs.filter((job) => job.status === "complete").length;

  const credit = (cents: number) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;

  return (
    <div className="acct">
      <section className="acct-hero" data-header-tone="light">
        <div className="acct-shell">
          <div className="acct-hero-top">
            <div>
              <h1>Hi, {first}.</h1>
            </div>
            <div className="acct-hero-actions">
              <Link href="/book" className="acct-btn acct-btn-red">Book a detail <span aria-hidden="true">↗</span></Link>
              <form action="/auth/sign-out" method="post"><button className="acct-btn acct-btn-ghost-light">Sign out</button></form>
            </div>
          </div>
          <dl className="acct-stats">
            <div><dt>Active / upcoming</dt><dd>{activeCount}</dd></div>
            <div><dt>Saved vehicles</dt><dd>{garage.length}</dd></div>
            <div><dt>Available credit</dt><dd>{credit(totalCredit)}</dd></div>
            <div><dt>Details with us</dt><dd>{completedCount}</dd></div>
          </dl>
        </div>
      </section>

      <main className="acct-main" data-header-tone="ink">
        <XmasLights /> {/* CHRISTMAS */}
        <div className="acct-shell acct-grid">
          <div className="acct-col">
            <section className="acct-section">
              <LiveJobPortal initialJobs={portalJobs} initialLoadFailed={portalLoadFailed} />
            </section>

            <section className="acct-section">
              <div className="acct-section-head"><h2>Your vehicles</h2><span>{garage.length} saved</span></div>
              <VehicleManager garage={garage} />
            </section>

            {past.length > 0 && (
              <section className="acct-section">
                <div className="acct-section-head"><h2>Past details</h2></div>
                <ol className="acct-history">
                  {past.map((job) => {
                    const d = new Date(job.scheduled_start);
                    const day = new Intl.DateTimeFormat("en-US", { timeZone: TZ, day: "numeric" }).format(d);
                    const mon = new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short" }).format(d);
                    return (
                      <li key={job.id}>
                        <time dateTime={job.scheduled_start} title={when(job.scheduled_start)}><b>{day}</b><span>{mon}</span></time>
                        <div className="acct-history-copy"><strong>{job.service_name}</strong><span>{job.vehicle}{job.price ? ` · $${Number(job.price).toFixed(0)}` : ""}</span></div>
                        <div className="acct-history-links">
                          {reportJobs.has(job.id) && <a href={`/api/condition-report/${job.id}`} target="_blank" rel="noopener">Condition report <span aria-hidden="true">↗</span></a>}
                          <Link href={bookAgainHref(job.service_name)}>Book again <span aria-hidden="true">↗</span></Link>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            )}
          </div>

          <aside className="acct-side">
            <section className="acct-credit" aria-label="Available credit">
              <div className="acct-credit-top"><span>Every Detail credit</span><span className="acct-credit-chip" aria-hidden="true" /></div>
              <strong>{credit(totalCredit)}</strong>
              <dl>
                <div><dt>Rewards</dt><dd>${(rewards.balance_cents / 100).toFixed(2)}</dd></div>
                <div><dt>Gift cards</dt><dd>${(giftBalance / 100).toFixed(2)}</dd></div>
              </dl>
              {giftCards.length > 0 && <ul className="acct-credit-codes">{giftCards.map((card) => <li key={card.id}><code>{card.code}</code><span>{credit(card.balance_cents)} left</span></li>)}</ul>}
            </section>
            <div className="acct-credit-actions">
              {totalCredit > 0 && <Link href="/book" className="acct-btn acct-btn-ink">Use your {credit(totalCredit)} <span aria-hidden="true">↗</span></Link>}
              <GiftCardClaim />
              <Link href="/gift-cards" className="acct-btn acct-btn-ghost">Buy a gift card <span aria-hidden="true">↗</span></Link>
              {giftPromoLive() && <p className="acct-gift-deal">Every ${GIFT_CARD_PROMO.every} you give someone else puts ${GIFT_CARD_PROMO.reward} in your rewards{giftPromoEnds() ? `, through ${giftPromoEnds()}` : ""}.</p>}
            </div>

            <details className="acct-settings">
              <summary><span><small>Account details</small>{account.full_name}</span><b aria-hidden="true">+</b></summary>
              <div className="acct-settings-body"><ProfileForm account={account} email={email} /></div>
            </details>

            <p className="acct-email">Signed in as <strong>{email}</strong></p>
          </aside>
        </div>
      </main>
    </div>
  );
}
