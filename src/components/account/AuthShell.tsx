import type { ReactNode } from "react";
import { Breadcrumbs } from "@/components/Breadcrumbs";

/** Split layout for sign-in / password screens: brand panel + form card. */
export function AuthShell({ crumbs, kicker, title, lede, children }: { crumbs: { name: string; path: string }[]; kicker: string; title: string; lede?: ReactNode; children: ReactNode }) {
  return (
    <div className="acct acct-auth">
      <section className="acct-auth-panel" data-header-tone="light">
        <div className="acct-auth-panel-inner">
          <Breadcrumbs items={crumbs} />
          <p className="acct-kicker">{kicker}</p>
          <h1>{title}</h1>
          {lede && <div className="acct-auth-lede">{lede}</div>}
          <ul className="acct-auth-perks">
            <li><b>01</b><span><strong>Your garage, saved</strong>Vehicles, sizes and notes, so booking takes a few taps.</span></li>
            <li><b>02</b><span><strong>Follow the job live</strong>See your crew on the way, then each stage through final inspection.</span></li>
            <li><b>03</b><span><strong>Credit in one place</strong>Rewards and gift card balances apply when you book.</span></li>
          </ul>
        </div>
      </section>
      <section className="acct-auth-form" data-header-tone="ink">
        <div className="acct-auth-card">{children}</div>
      </section>
    </div>
  );
}
