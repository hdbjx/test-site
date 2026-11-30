"use client";

import { useEffect } from "react";
import "@/styles/plate-intro.css";

/**
 * Homepage hero intro (desktop only, once per browser session):
 * a license plate drops in on a curve, pushes in to ~90% of the screen with a little handheld shake,
 * then morphs into the eyebrow tag above the slogan. Paths, tilts and timing vary slightly every play.
 *
 * SEO / safety:
 * - The eyebrow is real h1 text in the server HTML and is never removed or replaced; the plate is a
 *   decorative, aria-hidden, position:fixed overlay (no layout shift).
 * - Skipped on phones/tablets (≤900px), for reduced-motion visitors, and for bots/crawlers/Lighthouse.
 * - Any scroll, click, key or touch skips straight to the finished state.
 */
import { HERO_INTRO_BOT as BOT, HERO_INTRO_KEY as KEY, HERO_INTRO_MIN_WIDTH as MIN_WIDTH } from "@/lib/hero-intro";

const INK = "#0b0a09";
// Photo of the plate, cut out with transparent rounded corners. CHRISTMAS: it has a "DEC 26" sticker baked in — swap the image after the holidays.
const PLATE_SRC = "/images/hero-plate.webp";
const PLATE_RATIO = 1646 / 774;
const PLATE_RADIUS = 62 / 1646;
const R = (a: number, b: number) => a + Math.random() * (b - a);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Box = { x: number; y: number };
type Size = { w: number; h: number };

/** Keyframes along a quadratic curve (centre point), with size, rotation and radius interpolated. */
function arc(p0: Box, c: Box, p1: Box, s0: Size, s1: Size, r0: number, rMid: number, r1: number, rad0: number, rad1: number, n = 14) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t;
    const x = u * u * p0.x + 2 * u * t * c.x + t * t * p1.x;
    const y = u * u * p0.y + 2 * u * t * c.y + t * t * p1.y;
    const w = s0.w + (s1.w - s0.w) * t, h = s0.h + (s1.h - s0.h) * t;
    const rot = t < 0.5 ? r0 + (rMid - r0) * (t / 0.5) : rMid + (r1 - rMid) * ((t - 0.5) / 0.5);
    return { left: `${x - w / 2}px`, top: `${y - h / 2}px`, width: `${w}px`, height: `${h}px`, rotate: `${rot}deg`, borderRadius: `${rad0 + (rad1 - rad0) * t}px`, offset: t };
  });
}

export function HeroPlateIntro() {
  useEffect(() => {
    const html = document.documentElement;
    const kicker = document.querySelector<HTMLElement>(".v29-hero-kicker");
    const done = () => html.removeAttribute("data-hero-intro");
    if (!kicker) return done();

    // Client-side navigations don't run the inline prep script, so apply the same checks here.
    let should = html.hasAttribute("data-hero-intro");
    if (!should) {
      try {
        should = window.matchMedia(MIN_WIDTH).matches
          && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
          && !navigator.webdriver && !BOT.test(navigator.userAgent)
          && !sessionStorage.getItem(KEY);
      } catch { should = false; }
      if (should) html.setAttribute("data-hero-intro", "");
    }
    if (!should) return;

    let cancelled = false;
    const nodes: HTMLElement[] = [];
    const anims: Animation[] = [];
    let raf = 0;
    const play = (el: Element, k: Keyframe[], o: KeyframeAnimationOptions) => { const a = el.animate(k, { fill: "forwards", ...o }); anims.push(a); return a; };

    const cleanup = () => {
      cancelAnimationFrame(raf);
      anims.forEach((a) => a.cancel());
      nodes.forEach((n) => n.remove());
      ["wheel", "touchstart", "keydown", "pointerdown"].forEach((e) => window.removeEventListener(e, skip));
    };
    // Any interaction: fade the overlay out quickly and show the finished eyebrow.
    function skip() {
      if (cancelled) return;
      cancelled = true;
      const fade = nodes.map((n) => n.animate([{ opacity: getComputedStyle(n).opacity }, { opacity: 0 }], { duration: 220, fill: "forwards" }));
      done();
      Promise.all(fade.map((f) => f.finished)).catch(() => {}).finally(cleanup);
    }
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((e) => window.addEventListener(e, skip, { passive: true, once: true }));

    const run = async () => {
      await (document.fonts?.ready ?? Promise.resolve());
      // The plate is a photo; wait for it to decode (max 2.5s) so it never pops in half-loaded.
      const pre = new Image();
      pre.src = PLATE_SRC;
      const ok = await Promise.race([pre.decode().then(() => true, () => false), wait(2500).then(() => false)]);
      if (!ok) return skip();
      await wait(150);
      if (cancelled) return;
      // Mark as seen only once it actually starts (React dev runs effects twice; this keeps that from eating the play).
      try { sessionStorage.setItem(KEY, "1"); } catch { /* private mode */ }

      const veil = document.createElement("div");
      veil.className = "hpi-veil";
      const m = document.createElement("div");
      m.className = "hpi";
      m.setAttribute("aria-hidden", "true");
      m.innerHTML = `<img class="hpi-plate" src="${PLATE_SRC}" alt="" draggable="false"><div class="hpi-sheen"></div><div class="hpi-face"></div>`;
      const face = m.querySelector<HTMLElement>(".hpi-face")!;
      const clone = kicker.cloneNode(true) as HTMLElement;
      clone.classList.remove("v29-hero-kicker");
      face.appendChild(clone);
      document.body.append(veil, m);
      nodes.push(veil, m);
      const plate = m.querySelector<HTMLElement>(".hpi-plate")!;
      const sheen = m.querySelector<HTMLElement>(".hpi-sheen")!;

      const W = window.innerWidth, H = window.innerHeight;
      const PW = 480, PH = PW / PLATE_RATIO, s0 = 0.62, s1 = 1, s2 = Math.min((W * 0.9) / PW, (H * 0.82) / PH);
      const rad = (w: number) => w * PLATE_RADIUS; // matches the photo's rounded corners
      const cx = W / 2, cy = H * 0.47;

      // handheld shake (individual translate/rotate props, so it doesn't fight the animated geometry)
      let env = 0, target = 0;
      const t0 = performance.now(), ph = [R(0, 6), R(0, 6), R(0, 6)];
      const loop = (now: number) => {
        const t = (now - t0) / 1000;
        env += (target - env) * 0.05;
        const n = (a: number, p: number) => Math.sin(t * a + p) * 0.55 + Math.sin(t * a * 2.03 + p * 1.7) * 0.3 + Math.sin(t * a * 4.7 + p * 0.6) * 0.15;
        m.style.translate = `${(n(1.9, ph[0]) * 5 * env).toFixed(2)}px ${(n(1.5, ph[1]) * 4 * env).toFixed(2)}px`;
        plate.style.rotate = `${(n(1.1, ph[2]) * 0.35 * env).toFixed(3)}deg`;
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);

      // 1. drop in on a slight arc, swinging into place
      const start = { x: cx + R(-160, 160), y: -PH }, p1 = { x: cx + R(-18, 18), y: cy + R(-8, 8) };
      const c1 = { x: (start.x + p1.x) / 2 + R(-90, 90), y: cy * R(0.35, 0.6) };
      const rA = R(-10, 10), r1 = R(-1.6, 1.6);
      const sz0 = { w: PW * s0, h: PH * s0 }, sz1 = { w: PW, h: PH };
      target = 0.65;
      const e1 = "cubic-bezier(.2,.85,.25,1)";
      play(veil, [{ opacity: 0 }, { opacity: 0.85 }], { duration: 900, easing: "ease-out" });
      play(m, [{ opacity: 0, offset: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1 }], { duration: 1050 });
      play(m, arc(start, c1, p1, sz0, sz1, rA, -rA * 0.35, r1, rad(sz0.w), rad(sz1.w)), { duration: 1050, easing: e1 });
      await wait(980);
      if (cancelled) return;

      // 2. push in to ~90% of the screen, drifting a touch off-centre
      target = 1;
      const EN = 1150, e2 = "cubic-bezier(.5,0,.2,1)";
      const p2 = { x: cx + R(-14, 14), y: H * 0.48 + R(-10, 10) };
      const c2 = { x: (p1.x + p2.x) / 2 + R(-60, 60), y: (p1.y + p2.y) / 2 + R(-40, 20) };
      const r2 = R(-1.2, 1.2), sz2 = { w: PW * s2, h: PH * s2 }, rad2 = rad(sz2.w);
      play(veil, [{ opacity: 0.85 }, { opacity: 1 }], { duration: EN, easing: e2 });
      play(m, arc(p1, c2, p2, sz1, sz2, r1, (r1 + r2) / 2 + R(-0.8, 0.8), r2, rad(sz1.w), rad2), { duration: EN, easing: e2 });
      play(m, [{ boxShadow: "0 24px 50px rgba(0,0,0,.45)" }, { boxShadow: "0 40px 90px rgba(0,0,0,.55)" }], { duration: EN, easing: e2 });
      play(sheen, [{ transform: "translateX(-30%)" }, { transform: "translateX(30%)" }], { duration: EN + 600, easing: "ease-in-out" });
      await wait(EN);
      await wait(R(320, 460));
      if (cancelled) return;

      // 3. morph into the eyebrow, arcing up and landing dead straight
      target = 0;
      const tr = kicker.getBoundingClientRect();
      if (tr.bottom < 0 || tr.top > H) return skip();
      const D = 950, e3 = "cubic-bezier(.62,0,.3,1)";
      const p3 = { x: tr.left + tr.width / 2, y: tr.top + tr.height / 2 };
      const c3 = { x: (p2.x + p3.x) / 2 + R(-140, 140), y: Math.min(p2.y, p3.y) - R(20, 90) };
      play(veil, [{ opacity: 1 }, { opacity: 0 }], { duration: D, easing: e3 });
      play(m, arc(p2, c3, p3, sz2, { w: tr.width, h: tr.height }, r2, R(-4, 4), 0, rad2, 0), { duration: D, easing: e3 });
      // the photo fades to a plain cream plate, which squares off into the tag (border + hard shadow land with it)
      play(m, [
        { borderWidth: "0px", backgroundColor: "rgba(243,237,223,0)", boxShadow: "0 40px 90px rgba(0,0,0,.55)" },
        { borderWidth: "0px", backgroundColor: "rgba(243,237,223,1)", offset: 0.35 },
        { borderWidth: "1.5px", backgroundColor: "rgba(243,237,223,1)", boxShadow: `3px 3px 0 ${INK}` },
      ], { duration: D, easing: e3 });
      play(plate, [{ opacity: 1 }, { opacity: 1, offset: 0.15 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], { duration: D, easing: e3 });
      play(sheen, [{ opacity: 1 }, { opacity: 0, offset: 0.3 }, { opacity: 0 }], { duration: D });
      await play(face, [{ opacity: 0 }, { opacity: 0, offset: 0.8 }, { opacity: 1 }], { duration: D, easing: "ease-out" }).finished.catch(() => {});
      if (cancelled) return;
      cancelled = true;
      done();
      cleanup();
    };

    run().catch(() => { done(); cleanup(); });
    return () => { cancelled = true; done(); cleanup(); };
  }, []);

  return null;
}
