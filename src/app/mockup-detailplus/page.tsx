/* THROWAWAY MOCKUP — not for commit to main. */
"use client";

import { useMemo, useState } from "react";
import { RhythmSlider } from "@/components/detailplus/RhythmSlider";
import { detailPlusTaskPrice, quoteDetailPlus, staticDetailPlusCatalog as cat } from "@/lib/detailPlusPricing";
import { vehicles, type VehicleId } from "@/data/services";
import { usd } from "@/lib/format";
import "./mock.css";

const BASES = [
  { id: "full", label: "Inside and out", tasks: ["wash", "wheels", "windows", "vacuum", "dash", "mats"] },
  { id: "outside", label: "Outside only", tasks: ["wash", "wheels", "windows"] },
  { id: "inside", label: "Inside only", tasks: ["vacuum", "dash", "mats", "windows"] },
] as const;
const ADDONS = ["sealant", "seats", "interior", "petHair", "trunk", "jambs", "extract", "clay", "crevices"];
const OUTSIDE_ONLY = new Set(["sealant", "jambs", "clay"]);
const INSIDE_ONLY = new Set(["seats", "interior", "petHair", "trunk", "extract", "crevices"]);
const SHORT: Record<string, string> = { weekly: "Weekly", biweekly: "2 wks", "3weeks": "3 wks", monthly: "4 wks", "6weeks": "6 wks", "2months": "2 mo", quarterly: "3 mo" };

export default function Mock() {
  const [vehicle, setVehicle] = useState<VehicleId>("sedan");
  const [freq, setFreq] = useState("monthly");
  const [extras, setExtras] = useState<string[]>([]);
  const [baseId, setBaseId] = useState<(typeof BASES)[number]["id"]>("full");
  const base = BASES.find((b) => b.id === baseId)!;
  const BASE = base.tasks as readonly string[];
  const addons = ADDONS.filter((id) => (baseId === "outside" ? !INSIDE_ONLY.has(id) : baseId === "inside" ? !OUTSIDE_ONLY.has(id) : true));
  const pickBase = (id: (typeof BASES)[number]["id"]) => {
    setBaseId(id);
    setExtras((cur) => cur.filter((x) => (id === "outside" ? !INSIDE_ONLY.has(x) : id === "inside" ? !OUTSIDE_ONLY.has(x) : true)));
  };
  const tasks = [...BASE, ...extras];
  const quote = useMemo(() => quoteDetailPlus(vehicle, freq, tasks, cat), [vehicle, freq, tasks]);
  const rhythm = cat.rhythms.find((r) => r.id === freq)!;
  const baseTotal = BASE.reduce((n, id) => n + detailPlusTaskPrice(id, vehicle, cat), 0);
  const stops = cat.rhythms.map((r) => ({ id: r.id, short: SHORT[r.id] ?? r.short, label: r.label, discount: r.discount }));
  const toggle = (id: string) => setExtras((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const marks = Array.from({ length: 13 }, (_, i) => i === 0 || i % rhythm.weeks === 0);

  return (
    <div className="dpm">
      <header className="dpm-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="dpm-hero-photo" src="/images/two-tech-interior-detail.webp" alt="" />
        <div className="dpm-shell dpm-hero-copy">
          <h1>Detail+</h1>
          <p>Your regular Maintenance Detail on a schedule you pick. One flat price a visit, the same crew, no contract.</p>
          <div className="dpm-hero-row">
            <span className="dpm-from"><small>from</small>{usd(cat.minimum)}<small>a visit</small></span>
            <a href="#plan" className="dpm-btn">Build your plan</a>
          </div>
        </div>
      </header>

      <section className="dpm-shell dpm-how">
        {[["1", "Start with a Maintenance Detail", "Wash, wheels, windows, vacuum, dash and mats. Add anything else you want."], ["2", "Pick how often", "Every week up to every 3 months. The more often we come, the less each visit costs."], ["3", "We keep showing up", "Same crew, same price, a reminder before each visit. Pause or cancel whenever."]].map(([n, t, b]) => (
          <div key={n} className="dpm-how-row"><b>{n}</b><div><strong>{t}</strong><p>{b}</p></div></div>
        ))}
      </section>

      <section id="plan" className="dpm-shell dpm-plan">
        <div className="dpm-plan-main">
          <p className="dpm-step"><b>1</b> Your car</p>
          <div className="dpm-chips">
            {vehicles.map((v) => (
              <button key={v.id} type="button" className={v.id === vehicle ? "on" : ""} onClick={() => setVehicle(v.id)}>{v.label}</button>
            ))}
          </div>

          <p className="dpm-step"><b>2</b> What we do every visit</p>
          <div className="dpm-seg" role="radiogroup" aria-label="What we clean">
            {BASES.map((b) => (
              <button key={b.id} type="button" role="radio" aria-checked={b.id === baseId} className={b.id === baseId ? "on" : ""} onClick={() => pickBase(b.id)}>{b.label}</button>
            ))}
          </div>
          <div className="dpm-included">
            <div className="dpm-included-head"><strong>{baseId === "full" ? "Maintenance Detail" : `Maintenance, ${base.label.toLowerCase()}`}</strong><span>{usd(baseTotal)}</span></div>
            <p>{BASE.map((id) => cat.tasks.find((t) => t.id === id)?.label).join(" · ")}</p>
          </div>
          <p className="dpm-sub">Add anything else, every visit</p>
          <div className="dpm-list">
            {addons.map((id) => {
              const t = cat.tasks.find((x) => x.id === id)!;
              const on = extras.includes(id);
              return (
                <button key={id} type="button" className={`dpm-row ${on ? "on" : ""}`} onClick={() => toggle(id)} aria-pressed={on}>
                  <i aria-hidden="true" />
                  <span><strong>{t.label}</strong><small>{t.note.replace(/ Extra: confirm price\./, "")}</small></span>
                  <b>+{usd(detailPlusTaskPrice(id, vehicle, cat))}</b>
                </button>
              );
            })}
          </div>

          <p className="dpm-step"><b>3</b> How often</p>
          <RhythmSlider stops={stops} value={freq} onChange={setFreq} />
          <div className="dpm-cycle" aria-hidden="true">
            {marks.map((on, i) => <span key={i} className={on ? "on" : ""}>{i + 1}</span>)}
          </div>
          <p className="dpm-fine">Weeks we come over the next 13 weeks.</p>
        </div>

        <aside className="dpm-order">
          <p className="dpm-order-title">Your plan</p>
          <div className="dpm-line"><span>{baseId === "full" ? "Maintenance Detail" : `Maintenance, ${base.label.toLowerCase()}`}</span><b>{usd(baseTotal)}</b></div>
          {extras.map((id) => <div key={id} className="dpm-line"><span>{cat.tasks.find((t) => t.id === id)?.label}</span><b>+{usd(detailPlusTaskPrice(id, vehicle, cat))}</b></div>)}
          <div className="dpm-line dpm-muted"><span>{rhythm.label}</span><span>−{quote?.discountPct ?? 0}%</span></div>
          <div className="dpm-total"><span>Per visit</span><b>{quote ? usd(quote.perVisit) : "—"}</b></div>
          {quote?.minimumApplied && <p className="dpm-fine dpm-min">Visits have a {usd(cat.minimum)} minimum to cover the trip and setup.</p>}
          <button type="button" className="dpm-btn dpm-btn-wide">Continue</button>
          <p className="dpm-fine">No contract. Nothing is charged until the visit.</p>
        </aside>
      </section>

      <div className="dpm-bar">
        <div><strong>{quote ? usd(quote.perVisit) : "—"} a visit</strong><span>{rhythm.label}{extras.length ? ` · ${extras.length} extra${extras.length > 1 ? "s" : ""}` : ""}</span></div>
        <button type="button">Continue</button>
      </div>
    </div>
  );
}
