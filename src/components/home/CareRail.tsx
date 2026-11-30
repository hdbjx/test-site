"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Photo } from "@/components/Photo";
import "./care-rail.css";

export type CareCard = {
  href: string;
  photo: string;
  title: [string, string];
  body: string;
  price?: { from: string; unit?: string };
  priceNote?: string;
  link: string;
};

/**
 * Home "What else we do" rail.
 * Desktop: the section pins while vertical scroll slides the cards sideways. Cards rest flat; scroll
 * speed leans them and a damped spring settles them back, each card a beat behind the last.
 * Phones: a native swipe row with the same speed-linked nudge. Reduced motion: plain swipe row.
 */
export function CareRail({ cards }: { cards: CareCard[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const wide = window.matchMedia("(min-width: 900px) and (pointer: fine)");
    const items = Array.from(track.querySelectorAll<HTMLElement>(".cr-card"));
    const photos = items.map((el) => el.querySelector<HTMLElement>(".cr-photo"));

    let raf = 0;
    let visible = false;
    let overflow = 0;
    let x = 0;
    let lastPos = 0;
    let vel = 0;
    let pinned = false;
    const tilt = items.map(() => ({ a: 0, v: 0 }));
    const shift = items.map(() => ({ a: 0, v: 0 }));

    const measure = () => {
      pinned = wide.matches && !reduce.matches;
      section.classList.toggle("is-pinned", pinned);
      if (pinned) {
        const shell = section.querySelector<HTMLElement>(".cr-head");
        const right = shell ? window.innerWidth - shell.getBoundingClientRect().right : 48;
        overflow = Math.max(0, track.scrollWidth - (window.innerWidth - track.getBoundingClientRect().left - x) + right);
        section.style.height = `${window.innerHeight + overflow}px`;
      } else {
        section.style.height = "";
        track.style.transform = "";
        x = 0;
      }
    };

    const frame = () => {
      raf = 0;
      if (!visible) return;
      let pos: number;
      if (pinned) {
        const rect = section.getBoundingClientRect();
        const travel = section.offsetHeight - window.innerHeight;
        const progress = travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : 0;
        x += (-progress * overflow - x) * 0.22;
        track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
        pos = x;
      } else {
        pos = -track.scrollLeft;
      }
      const delta = pos - lastPos;
      lastPos = pos;
      vel += (delta - vel) * 0.25;
      if (!reduce.matches) {
        // Cards rest flat. Scroll speed leans them; a damped spring brings them back with a little
        // overshoot, and each card is a touch softer than the one before so they settle in a wave.
        const v = Math.max(-36, Math.min(36, vel));
        items.forEach((el, i) => {
          const k = 0.11 - i * 0.012;
          const t = tilt[i];
          t.v = (t.v + (v * 0.32 - t.a) * k) * 0.78;
          t.a += t.v;
          const m = shift[i];
          m.v = (m.v + (Math.abs(v) * 0.35 * (i % 2 ? 1 : 0.6) - m.a) * k) * 0.78;
          m.a += m.v;
          const lift = pinned && i % 2 ? 44 : 0; // staggered rhythm on desktop
          el.style.transform = `translate3d(0,${(m.a + lift).toFixed(2)}px,0) rotateY(${t.a.toFixed(2)}deg) rotateZ(${(t.a * 0.12).toFixed(3)}deg)`;
          const ph = photos[i];
          if (ph) ph.style.transform = `translate3d(${(t.a * -1.4).toFixed(2)}px,0,0) scale(1.08)`;
        });
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };
    // Sideways trackpad swipes / shift+wheel move the rail the same way vertical scroll does.
    const onWheel = (e: WheelEvent) => {
      if (!pinned) return;
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
      if (!sideways) return;
      const rect = section.getBoundingClientRect();
      const travel = section.offsetHeight - window.innerHeight;
      const atStart = rect.top >= -1 && sideways < 0;
      const atEnd = -rect.top >= travel - 1 && sideways > 0;
      if (rect.top > 1 || -rect.top > travel + 1 || atStart || atEnd) return;
      e.preventDefault();
      window.scrollBy({ top: sideways, behavior: "instant" as ScrollBehavior });
    };
    section.addEventListener("wheel", onWheel, { passive: false });
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; start(); }, { rootMargin: "200px 0px" });
    io.observe(section);
    measure();
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    reduce.addEventListener?.("change", onResize);
    wide.addEventListener?.("change", onResize);
    return () => {
      io.disconnect();
      section.removeEventListener("wheel", onWheel);
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      reduce.removeEventListener?.("change", onResize);
      wide.removeEventListener?.("change", onResize);
    };
  }, []);

  return (
    <section ref={sectionRef} className="cr" data-header-tone="light" data-v29-scene="beyond" aria-labelledby="cr-title">
      <div className="cr-pin">
        <div className="cr-head">
          <h2 id="cr-title">WHAT ELSE{" "}<br /><em>WE DO.</em></h2>
          <p>Paint correction and ceramic for the finish, Detail+ to keep it clean, and gift cards for everyone else.</p>
        </div>
        <div className="cr-viewport">
          <div ref={trackRef} className="cr-track">
            {cards.map((c, i) => (
              <Link key={c.href} href={c.href} className="cr-card" data-header-tone="light">
                <div className="cr-photo"><Photo id={c.photo} sizes="(max-width: 900px) 82vw, 34vw" fill /></div>
                <span className="cr-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <div className="cr-copy">
                  <h3>{c.title[0]}{c.title[1] && <>{" "}<br />{c.title[1]}</>}</h3>
                  <p>{c.body}</p>
                  <div className="cr-foot">
                    {c.price ? (
                      <span className="cr-price"><small>from</small>{c.price.from}{c.price.unit && <small>{c.price.unit}</small>}</span>
                    ) : (
                      <span className="cr-price-note">{c.priceNote}</span>
                    )}
                    <strong>{c.link} <span aria-hidden="true">→</span></strong>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
