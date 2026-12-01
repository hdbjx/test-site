"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { siteVehicleLabel, useVehicle } from "@/components/vehicle/VehicleContext";
import { useJourney } from "@/components/journey/JourneyContext";
import { RhythmSlider } from "@/components/detailplus/RhythmSlider";
import { quoteDetailPlus, detailPlusTaskPrice, staticDetailPlusCatalog, type DetailPlusCatalog } from "@/lib/detailPlusPricing";
import { detailPlusBases, detailPlusInsideExtras, detailPlusOutsideExtras, type DetailPlusBaseId } from "@/data/detailplus";
import { vehicles, type VehicleId } from "@/data/services";
import { usd } from "@/lib/format";
import { site } from "@/data/site";
import { track } from "@/lib/analytics";
import { submitLead } from "@/lib/submit";
import { FormError, formToObject, Honeypot, Success, TextArea, TextField } from "./parts";
import { TurnstileField } from "./TurnstileField";
import "@/styles/detailplus.css";

const SHORT: Record<string, string> = { weekly: "Weekly", biweekly: "2 wks", "3weeks": "3 wks", monthly: "4 wks", "6weeks": "6 wks", "2months": "2 mo", quarterly: "3 mo" };
const fitsBase = (base: DetailPlusBaseId, id: string) =>
  base === "outside" ? !detailPlusInsideExtras.includes(id) : base === "inside" ? !detailPlusOutsideExtras.includes(id) : true;
const cleanNote = (note: string) => note.replace(/\s*Extra: confirm price\.?/i, "");

/**
 * Detail+ plan builder: a Maintenance base (inside and out, outside only or inside only),
 * optional extras, and a frequency slider. Prices come from the live catalog; the lead
 * route re-quotes on the server, so what the customer sees is what gets saved.
 */
export function DetailPlusForm({ catalog = staticDetailPlusCatalog }: { catalog?: DetailPlusCatalog }) {
  const { tasks, rhythms, minimum } = catalog;
  const known = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);
  const { vehicle: siteVehicle, hydrated: siteVehicleHydrated, openPicker } = useVehicle();
  const { setServiceIntent } = useJourney();
  const [freq, setFreq] = useState<string>(rhythms.some((r) => r.id === "monthly") ? "monthly" : rhythms[0]?.id ?? "monthly");
  const [baseId, setBaseId] = useState<DetailPlusBaseId>("full");
  const [extras, setExtras] = useState<string[]>([]);
  const [vehicle, setVehicle] = useState<VehicleId>("sedan");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const [invalid, setInvalid] = useState<string[]>([]);
  const started = useRef(false);
  const [barOn, setBarOn] = useState(false);

  // Phone price bar: shows while you're building, steps aside at the contact step.
  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const vh = window.innerHeight;
      const plan = document.querySelector(".dpx-plan")?.getBoundingClientRect();
      const contact = document.getElementById("dp-contact")?.getBoundingClientRect();
      const inPlan = !!plan && plan.top < vh * 0.7 && plan.bottom > vh * 0.3;
      const atContact = !!contact && contact.top < vh * 0.9 && contact.bottom > 0;
      setBarOn(inPlan && !atContact);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(check); };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => {
    if (siteVehicleHydrated && siteVehicle) setVehicle(siteVehicle.vehicle as VehicleId);
  }, [siteVehicleHydrated, siteVehicle]);

  const base = detailPlusBases.find((b) => b.id === baseId) ?? detailPlusBases[0];
  const baseTasks = base.tasks.filter((id) => known.has(id));
  const baseIds = new Set<string>(detailPlusBases.flatMap((b) => b.tasks));
  const addons = tasks.filter((t) => !baseIds.has(t.id) && fitsBase(baseId, t.id));
  const taskIds = [...baseTasks, ...extras.filter((id) => known.has(id))];
  const cadence = rhythms.find((r) => r.id === freq) ?? rhythms[0];
  const quote = useMemo(() => quoteDetailPlus(vehicle, freq, taskIds, catalog), [vehicle, freq, taskIds.join(","), catalog]); // eslint-disable-line react-hooks/exhaustive-deps
  const baseTotal = baseTasks.reduce((n, id) => n + detailPlusTaskPrice(id, vehicle, catalog), 0);
  // Every price on the page is shown at the chosen frequency's rate, so the numbers you
  // read always add up to (about) the per-visit price in the summary and bottom bar.
  const rate = (amount: number) => Math.round(amount * (1 - (cadence?.discount ?? 0)));
  // The base uses the same $5 rounding and minimum as the real quote, so with no extras it
  // matches the bottom bar exactly.
  const baseShown = Math.max(minimum, Math.round((baseTotal * (1 - (cadence?.discount ?? 0))) / 5) * 5);
  const vehicleTypeLabel = vehicles.find((v) => v.id === vehicle)?.label ?? "";
  const displayVehicle = siteVehicle ? siteVehicleLabel(siteVehicle) : vehicleTypeLabel;
  const taskLabels = tasks.filter((t) => taskIds.includes(t.id)).map((t) => t.label);
  const extraCount = extras.length;
  const summary = `${cadence.label} · ${base.name}${extraCount ? ` + ${extraCount} extra${extraCount === 1 ? "" : "s"}` : ""} · ${displayVehicle.toLowerCase()}`;
  const stops = rhythms.map((r) => ({ id: r.id, short: SHORT[r.id] ?? r.short, label: r.label, discount: r.discount }));
  const marks = Array.from({ length: 13 }, (_, i) => i === 0 || i % cadence.weeks === 0);

  const touch = () => {
    if (started.current) return;
    started.current = true;
    setServiceIntent("detailplus");
    track("detailplus_start");
  };
  const pickBase = (id: DetailPlusBaseId) => {
    setBaseId(id);
    setExtras((cur) => cur.filter((x) => fitsBase(id, x)));
    touch();
  };
  const toggle = (id: string) => {
    setExtras((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
    touch();
  };
  const toContact = () => {
    document.getElementById("dp-contact")?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => document.querySelector<HTMLInputElement>('#dp-contact input[name="name"]')?.focus({ preventScroll: true }), 500);
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = formToObject(form);
    const missing = ["name", "phone"].filter((key) => !data[key]?.trim());
    if (!quote) {
      setError("Pick at least one thing to have cleaned.");
      return;
    }
    if (missing.length) {
      setInvalid(missing);
      setError("Add your name and phone so we can set up your plan.");
      form.querySelector<HTMLElement>(`[name="${missing[0]}"]`)?.focus();
      return;
    }
    setStatus("sending");
    setError(null);
    const res = await submitLead({ type: "detailplus", ...data });
    if (res.ok) {
      setStatus("sent");
      track("detailplus_submit", { frequency: cadence.label, tasks: taskIds.length, vehicle, perVisit: quote.perVisit });
    } else {
      setStatus("idle");
      setError(res.error);
      setInvalid(res.missing ?? []);
    }
  }

  if (status === "sent") {
    return (
      <div className="dpx-success">
        <Success title="You're on the list">
          <p>Your plan: {summary}.</p>
          {quote && <p>Your price: {usd(quote.perVisit)} a visit, flat.</p>}
          <p>We&rsquo;ll confirm the details and reach out to set your first visit.</p>
          <p>Questions? <a className="link" href={site.phone.href}>{site.phone.display}</a></p>
        </Success>
      </div>
    );
  }

  const bad = (key: string) => invalid.includes(key);
  const priceLine = quote ? usd(quote.perVisit) : "—";

  return (
    <form noValidate onSubmit={onSubmit} onChange={touch} className="dpx-form">
      <Honeypot />
      <TurnstileField action="lead" />
      <input type="hidden" name="frequency" value={cadence.label} />
      <input type="hidden" name="frequencyId" value={freq} />
      <input type="hidden" name="coverage" value={taskLabels.join(", ")} />
      <input type="hidden" name="taskIds" value={taskIds.join(",")} />
      <input type="hidden" name="vehicleId" value={vehicle} />
      <input type="hidden" name="quotedPerVisit" value={quote ? String(quote.perVisit) : ""} />
      <input type="hidden" name="vehicle" value={displayVehicle} />

      <div className="dpx-plan">
        <div className="dpx-main">
          <fieldset className="dpx-block">
            <legend className="dpx-step"><b>1</b> Your car</legend>
            {siteVehicle ? (
              // A car saved on the site already sets the size: show it instead of asking again.
              <div className="dpx-car">
                <div><strong>{siteVehicleLabel(siteVehicle)}</strong><span>Priced as a {vehicleTypeLabel.toLowerCase()}</span></div>
                <button type="button" className="dpx-link" onClick={openPicker}>Change car</button>
              </div>
            ) : (
              <>
                <div className="dpx-chips" role="radiogroup" aria-label="Vehicle size">
                  {vehicles.map((v) => (
                    <button key={v.id} type="button" role="radio" aria-checked={v.id === vehicle} className={v.id === vehicle ? "on" : ""} onClick={() => { setVehicle(v.id); touch(); }}>{v.label}</button>
                  ))}
                </div>
                <p className="dpx-fine">Not sure? <button type="button" className="dpx-link" onClick={openPicker}>Search your exact car</button></p>
              </>
            )}
          </fieldset>

          <div className="dpx-block">
            <p className="dpx-step" id="dpx-freq"><b>2</b> How often</p>
            <RhythmSlider stops={stops} value={freq} onChange={(id) => { setFreq(id); touch(); }} />
            <div className="dpx-cycle" aria-label={`${cadence.label}: visits across the next 13 weeks`}>
              {marks.map((on, i) => <span key={i} className={on ? "on" : ""}>{i + 1}</span>)}
            </div>
            <p className="dpx-fine">Weeks we come over the next 13 weeks.</p>
          </div>

          <fieldset className="dpx-block">
            <legend className="dpx-step"><b>3</b> What we do every visit</legend>
            <div className="dpx-seg" role="radiogroup" aria-label="What we clean">
              {detailPlusBases.map((b) => (
                <button key={b.id} type="button" role="radio" aria-checked={b.id === baseId} className={b.id === baseId ? "on" : ""} onClick={() => pickBase(b.id)}>{b.label}</button>
              ))}
            </div>
            <div className="dpx-included">
              <div className="dpx-included-head">
                <strong>{base.name}</strong>
                <span>{baseShown < baseTotal && <s>{usd(baseTotal)}</s>}{usd(baseShown)}</span>
              </div>
              <p>{baseTasks.map((id) => tasks.find((t) => t.id === id)?.label).filter(Boolean).join(" · ")}</p>
            </div>
            <p className="dpx-sub">Add anything else, every visit{cadence.discount > 0 ? ` (${Math.round(cadence.discount * 100)}% off included)` : ""}</p>
            <div className="dpx-list">
              {addons.map((t) => {
                const on = extras.includes(t.id);
                return (
                  <button key={t.id} type="button" role="checkbox" aria-checked={on} className={`dpx-row ${on ? "on" : ""}`} onClick={() => toggle(t.id)}>
                    <i aria-hidden="true" />
                    <span><strong>{t.label}</strong><small>{cleanNote(t.note)}</small></span>
                    <b>+{usd(rate(detailPlusTaskPrice(t.id, vehicle, catalog)))}</b>
                  </button>
                );
              })}
            </div>
          </fieldset>

        </div>

        <aside className="dpx-order" aria-live="polite" aria-label="Your Detail+ plan">
          <p className="dpx-order-title">Your plan</p>
          <div className="dpx-line"><span>{base.name}</span><b>{usd(baseTotal)}</b></div>
          {extras.filter((id) => known.has(id)).map((id) => (
            <div key={id} className="dpx-line"><span>{tasks.find((t) => t.id === id)?.label}</span><b>+{usd(detailPlusTaskPrice(id, vehicle, catalog))}</b></div>
          ))}
          <div className="dpx-line dpx-muted"><span>{cadence.label}</span><span>−{quote?.discountPct ?? 0}%</span></div>
          <div className="dpx-total"><span>Per visit</span><b>{priceLine}</b></div>
          {quote?.minimumApplied && <p className="dpx-fine dpx-min">Visits have a {usd(minimum)} minimum to cover the trip and setup.</p>}
          <button type="button" className="dpx-btn dpx-btn-go" onClick={toContact}>Continue</button>
          <p className="dpx-fine">No contract. Nothing is charged until the visit.</p>
        </aside>
      </div>

      <div className="dpx-contact" id="dp-contact">
        <div className="dpx-contact-copy">
          <p className="dpx-step"><b>4</b> Start your plan</p>
          <p className="dpx-contact-price">{priceLine}<small> a visit</small></p>
          <p>{summary}</p>
          <p className="dpx-fine">Tell us who to send it to. We&rsquo;ll confirm the plan and set up your first visit. Nothing is charged until the visit.</p>
        </div>
        <div className="dpx-contact-fields">
          <TextField label="Name" name="name" autoComplete="name" error={bad("name")} />
          <TextField label="Phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" error={bad("phone")} errorText="Enter a 10-digit phone number." />
          <TextField label="Email" name="email" type="email" autoComplete="email" optional error={bad("email")} errorText="Check your email address." />
          <TextArea label="Anything else?" name="notes" optional hint="More than one car, a preferred day, anything about the car." />
          <FormError message={error} />
          <button type="submit" disabled={status === "sending"} className="dpx-btn dpx-btn-go dpx-submit">
            {status === "sending" ? "Sending…" : "Start my Detail+ plan"}
          </button>
        </div>
      </div>

      <div className={`dpx-bar ${barOn ? "" : "is-hidden"}`} aria-hidden={!barOn}>
        <div><strong>{priceLine} a visit</strong><span>{cadence.label}{extraCount ? ` · ${extraCount} extra${extraCount === 1 ? "" : "s"}` : ""}</span></div>
        <button type="button" onClick={toContact} tabIndex={barOn ? 0 : -1}>Continue</button>
      </div>
    </form>
  );
}
