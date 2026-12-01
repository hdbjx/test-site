"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { gsap } from "gsap";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import "./rhythm-slider.css";

gsap.registerPlugin(Draggable, InertiaPlugin);

export type RhythmStop = { id: string; short: string; label: string; discount: number };

/**
 * Frequency slider (GSAP Draggable + Inertia): a gradient track with a pin bubble
 * riding the thumb. Throw it and it glides to the nearest stop; the bubble leans
 * with the speed and wobbles back upright. Taps on the track and arrow keys work too.
 */
export function RhythmSlider({ stops, value, onChange }: { stops: RhythmStop[]; value: string; onChange: (id: string) => void }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const last = stops.length - 1;
  const index = Math.max(0, stops.findIndex((stop) => stop.id === value));
  const [shown, setShown] = useState(index);
  const api = useRef<{ goTo: (i: number, kick?: number) => void; step: (d: number) => void } | null>(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    const bubble = bubbleRef.current;
    const fill = fillRef.current;
    if (!track || !thumb || !bubble || !fill) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const width = () => Math.max(1, track.clientWidth - thumb.offsetWidth);
    const stepX = () => width() / last;
    const nearest = (x: number) => Math.max(0, Math.min(last, Math.round(x / stepX())));

    // Bubble physics: the pin hangs off the thumb like a balloon on a spring. Pulling the thumb
    // drags it back (lean against the motion), acceleration jerks it, and on release it swings
    // back and forth past upright until the damping settles it.
    const phys = { prevX: 0, prevV: 0, angle: 0, spin: 0 };
    let kickNext = 0;
    const tick = () => {
      if (reduce) return;
      const r = gsap.ticker.deltaRatio(60);
      const x = Number(gsap.getProperty(thumb, "x"));
      const v = (x - phys.prevX) / r;
      const a = (v - phys.prevV) / r;
      phys.prevX = x;
      phys.prevV = v;
      const force = -0.085 * phys.angle - 0.11 * phys.spin - 0.14 * v - 0.9 * a + kickNext;
      kickNext = 0;
      phys.spin += force * r;
      phys.angle = gsap.utils.clamp(-42, 42, phys.angle + phys.spin * r);
      if (Math.abs(phys.angle) < 0.02 && Math.abs(phys.spin) < 0.02 && Math.abs(v) < 0.01) {
        if (phys.angle !== 0) { phys.angle = 0; phys.spin = 0; gsap.set(bubble, { rotation: 0, skewX: 0 }); }
        return;
      }
      // Lean plus a little skew so it reads as being dragged through the air, not just rotated.
      gsap.set(bubble, { rotation: phys.angle, skewX: phys.angle * -0.3 });
    };
    gsap.ticker.add(tick);
    const nudge = (deg: number) => { kickNext = deg * 0.35; };

    const sync = () => {
      const x = Number(gsap.getProperty(thumb, "x"));
      gsap.set(bubble, { x });
      gsap.set(fill, { width: x + thumb.offsetWidth / 2 + 4 });
      const i = nearest(x);
      setShown((cur) => (cur === i ? cur : i));
    };
    const settle = () => {
      const i = nearest(Number(gsap.getProperty(thumb, "x")));
      target = i;
      gsap.to(bubble, { scale: 1, duration: reduce ? 0 : 0.6, ease: "elastic.out(1, 0.45)" });
      const id = stops[i]?.id;
      if (id && id !== valueRef.current) onChange(id);
    };

    let target = index;
    gsap.set(thumb, { x: index * stepX() });
    phys.prevX = index * stepX();
    sync();

    const [drag] = Draggable.create(thumb, {
      type: "x",
      bounds: { minX: 0, maxX: width() },
      inertia: !reduce,
      edgeResistance: 0.85,
      snap: (endX: number) => nearest(endX) * stepX(),
      onPress: () => { gsap.to(bubble, { scale: 1.14, duration: 0.25, ease: "back.out(2)" }); },
      onDrag: sync,
      onThrowUpdate: sync,
      onRelease: function (this: Draggable) { if (!this.isThrowing) { const i = nearest(this.x); gsap.to(thumb, { x: i * stepX(), duration: 0.35, ease: "back.out(1.6)", onUpdate: sync, onComplete: settle }); } },
      onThrowComplete: settle,
    });

    const goTo = (i: number, kick = 0) => {
      const clamped = Math.max(0, Math.min(last, i));
      target = clamped;
      if (kick) nudge(kick);
      gsap.to(thumb, { x: clamped * stepX(), duration: reduce ? 0 : 0.5, ease: "back.out(1.4)", overwrite: true, onUpdate: sync, onComplete: settle });
    };
    api.current = { goTo, step: (d: number) => goTo(target + d, d > 0 ? -16 : 16) };

    // Tap anywhere on the track to jump there.
    const onTrackDown = (e: PointerEvent) => {
      if (e.target === thumb) return;
      const r = track.getBoundingClientRect();
      const i = nearest(e.clientX - r.left - thumb.offsetWidth / 2);
      const cur = nearest(Number(gsap.getProperty(thumb, "x")));
      goTo(i, i > cur ? -18 : i < cur ? 18 : 0);
    };
    track.addEventListener("pointerdown", onTrackDown);

    const onResize = () => {
      drag.applyBounds({ minX: 0, maxX: width() });
      gsap.set(thumb, { x: nearest(Number(gsap.getProperty(thumb, "x"))) * stepX() });
      sync();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(track);

    return () => {
      gsap.ticker.remove(tick);
      ro.disconnect();
      track.removeEventListener("pointerdown", onTrackDown);
      drag.kill();
      gsap.killTweensOf([thumb, bubble, fill]);
    };
    // Built once; value changes from outside go through api.goTo below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last]);

  // Outside changes (reloads, presets) move the thumb too.
  useEffect(() => {
    const thumb = thumbRef.current;
    const track = trackRef.current;
    if (!thumb || !track || !api.current) return;
    const cur = Math.round(Number(gsap.getProperty(thumb, "x")) / (Math.max(1, track.clientWidth - thumb.offsetWidth) / last));
    if (cur !== index) api.current.goTo(index);
  }, [index, last]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); api.current?.step(1); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); api.current?.step(-1); }
    else if (e.key === "Home") { e.preventDefault(); api.current?.goTo(0); }
    else if (e.key === "End") { e.preventDefault(); api.current?.goTo(last); }
  };

  const stop = stops[shown] ?? stops[0];
  return (
    <div className="rs">
      <div
        className="rs-field"
        role="slider"
        tabIndex={0}
        aria-label="How often we come"
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={index}
        aria-valuetext={stops[index]?.label}
        onKeyDown={onKey}
      >
        <div className="rs-rail">
          <div ref={bubbleRef} className="rs-bubble" aria-hidden="true">
            <span className="rs-bubble-text"><b>{stop.short}</b>{stop.discount > 0 && <small>{Math.round(stop.discount * 100)}% off</small>}</span>
          </div>
          <div ref={trackRef} className="rs-track">
            <div ref={fillRef} className="rs-fill" />
            {stops.map((item, i) => <i key={item.id} className={`rs-tick ${i <= shown ? "is-on" : ""}`} style={{ left: `calc(var(--rs-thumb) / 2 + (100% - var(--rs-thumb)) * ${i / last})` }} />)}
            <div ref={thumbRef} className="rs-thumb" />
          </div>
        </div>
      </div>
      <div className="rs-ends" aria-hidden="true"><span>Every week</span><span>Every 3 months</span></div>
    </div>
  );
}
