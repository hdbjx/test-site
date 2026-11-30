"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import "./christmas.css";

/**
 * Christmas: two ornaments hanging from the top-left of the homepage hero.
 * Each one is a damped pendulum. Moving the mouse past one pushes it (stronger the closer
 * the cursor is), scrolling gives both a small nudge, and they settle back on their own.
 * Clicking one shatters it into glass shards that fall with gravity; a new one grows back on the hook.
 */
const REGROW_MS = 5200;

/** Jittered grid → triangles (percent coords) used as clip-paths for the shards. */
function shardPolys(seed: number) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const cols = 3, rows = 4;
  const pts: [number, number][][] = [];
  for (let y = 0; y <= rows; y++) {
    pts.push([]);
    for (let x = 0; x <= cols; x++) {
      const edgeX = x === 0 || x === cols, edgeY = y === 0 || y === rows;
      pts[y].push([(x / cols) * 100 + (edgeX ? 0 : (r() - 0.5) * 18), (y / rows) * 100 + (edgeY ? 0 : (r() - 0.5) * 14)]);
    }
  }
  const tris: [number, number][][] = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const a = pts[y][x], b = pts[y][x + 1], c = pts[y + 1][x], d = pts[y + 1][x + 1];
      if (r() > 0.5) { tris.push([a, b, d], [a, d, c]); } else { tris.push([a, b, c], [b, d, c]); }
    }
  return tris;
}

/** Break the ornament image into glass shards that burst out and fall with gravity. */
function shatter(img: HTMLImageElement, seed: number) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const rect = img.getBoundingClientRect();
  const layer = document.createElement("div");
  layer.className = "xmas-shards";
  layer.style.cssText = `left:${rect.left + window.scrollX}px;top:${rect.top + window.scrollY}px;width:${rect.width}px;height:${rect.height}px`;
  document.body.appendChild(layer);
  const g = 2600; // px/s² — a touch heavier than real so it reads at this scale
  let longest = 0;
  shardPolys(seed).forEach((tri, k) => {
    const el = document.createElement("span");
    const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
    el.style.clipPath = `polygon(${tri.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`).join(",")})`;
    el.style.transformOrigin = `${cx}% ${cy}%`;
    layer.appendChild(el);
    const ang = Math.atan2(cy - 55, cx - 50) + (Math.random() - 0.5) * 0.6;
    const speed = 160 + Math.random() * 260;
    const vx = Math.cos(ang) * speed, vy = Math.sin(ang) * speed - 220 - Math.random() * 120;
    const spin = (Math.random() - 0.5) * 900;
    const dur = 1.05 + Math.random() * 0.45;
    longest = Math.max(longest, dur);
    const frames = Array.from({ length: 9 }, (_, i) => {
      const t = (i / 8) * dur;
      return {
        transform: `translate(${(vx * t).toFixed(1)}px, ${(vy * t + 0.5 * g * t * t).toFixed(1)}px) rotate(${(spin * t).toFixed(1)}deg)`,
        opacity: i < 5 ? 1 : 1 - (i - 4) / 4,
      };
    });
    el.animate(frames, { duration: dur * 1000, easing: "linear", fill: "forwards", delay: (k % 3) * 8 });
  });
  for (let k = 0; k < 10; k++) {
    const gl = document.createElement("i");
    gl.style.left = `${30 + Math.random() * 40}%`;
    gl.style.top = `${40 + Math.random() * 30}%`;
    layer.appendChild(gl);
    const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 80;
    gl.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d + 30}px) scale(0)`, opacity: 0 }], { duration: 650 + Math.random() * 300, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" });
  }
  window.setTimeout(() => layer.remove(), longest * 1000 + 300);
}

const ORNAMENTS = [
  { key: "a", w0: 2.3, phase: 0 },
  { key: "b", w0: 1.85, phase: 2.1 },
] as const;

const DAMPING = 1.1; // per second
const MAX_ANGLE = 0.32; // rad (~18deg)
const REACH = 170; // px — how close the cursor has to be to really push
const PUSH = 0.0035; // per px of cursor travel near the ornament, at full speed
const FULL_SPEED = 1500; // px/s — slower moves push proportionally less
const MAX_VEL = 0.9; // rad/s cap so a wild swipe still looks natural
const IDLE = 0; // no resting drift: at rest nothing is written to the DOM (the header watches style mutations)

export function XmasOrnaments() {
  const refs = useRef<(HTMLSpanElement | null)[]>([]);
  const [broken, setBroken] = useState<boolean[]>(ORNAMENTS.map(() => false));
  const seeds = useRef(ORNAMENTS.map((_, i) => 7 + i * 13));
  const timers = useRef<number[]>([]);

  const breakOrnament = useCallback((i: number) => {
    const img = refs.current[i]?.querySelector("img");
    if (!img || broken[i]) return;
    seeds.current[i] = (seeds.current[i] * 31 + 17) % 2147483647;
    shatter(img, seeds.current[i]);
    setBroken((b) => b.map((v, k) => (k === i ? true : v)));
    window.clearTimeout(timers.current[i]);
    timers.current[i] = window.setTimeout(() => setBroken((b) => b.map((v, k) => (k === i ? false : v))), REGROW_MS);
  }, [broken]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const state = ORNAMENTS.map(() => ({ angle: 0, vel: 0 }));
    let raf = 0;
    let last = performance.now();
    let visible = true;
    let lastPointer: { x: number; y: number; t: number } | null = null;
    let lastScroll = window.scrollY;
    const lastTf: string[] = [];

    const kick = (i: number, amount: number) => {
      state[i].vel = Math.max(-MAX_VEL, Math.min(MAX_VEL, state[i].vel + amount));
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const now = performance.now();
      if (lastPointer) {
        const dt = Math.max((now - lastPointer.t) / 1000, 1 / 240);
        const dx = e.clientX - lastPointer.x;
        const speed = Math.min(Math.abs(dx / dt) / FULL_SPEED, 1);
        refs.current.forEach((el, i) => {
          const img = el?.querySelector("img");
          if (!img) return;
          const r = img.getBoundingClientRect();
          const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
          const falloff = Math.exp(-((d / REACH) ** 2));
          if (falloff > 0.02) kick(i, dx * PUSH * speed * falloff);
        });
      }
      lastPointer = { x: e.clientX, y: e.clientY, t: now };
    };

    const onScroll = () => {
      const dy = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      state.forEach((_, i) => kick(i, Math.max(-0.12, Math.min(0.12, dy * 0.0015)) * (i ? -1 : 1)));
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const t = now / 1000;
      ORNAMENTS.forEach((o, i) => {
        const s = state[i];
        const rest = Math.sin(t * o.w0 * 0.35 + o.phase) * IDLE;
        const acc = -o.w0 * o.w0 * Math.sin(s.angle - rest) - DAMPING * s.vel;
        s.vel += acc * dt;
        s.angle = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, s.angle + s.vel * dt));
        const el = refs.current[i];
        const tf = `rotate(${s.angle.toFixed(4)}rad)`;
        if (el && tf !== lastTf[i]) { lastTf[i] = tf; el.style.transform = tf; }
      });
      if (visible) raf = requestAnimationFrame(tick);
    };

    const hero = refs.current[0]?.closest("section");
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        last = performance.now();
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(tick);
      }
    });
    if (hero) io.observe(hero);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className="xmas-ornaments" aria-hidden="true">
      {ORNAMENTS.map((o, i) => (
        <span key={o.key} ref={(el) => { refs.current[i] = el; }} className={`xmas-ornament xmas-ornament--${o.key}`} data-broken={broken[i] || undefined}>
          <i />
          <button type="button" className="xmas-ornament-hit" tabIndex={-1} onClick={() => breakOrnament(i)}>
            <Image src="/christmas/ornament.webp" alt="" width={300} height={382} loading="eager" />
          </button>
        </span>
      ))}
    </div>
  );
}
