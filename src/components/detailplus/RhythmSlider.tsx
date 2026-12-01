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
  const api = useRef<{ goTo: (i: number, nudge?: number) => void } | null>(null);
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

    const tilt = gsap.quickTo(bubble, "rotation", { duration: reduce ? 0 : 0.9, ease: "elastic.out(1, 0.32)" });
    const sync = () => {
      const x = Number(gsap.getProperty(thumb, "x"));
      gsap.set(bubble, { x });
      gsap.set(fill, { width: x + thumb.offsetWidth / 2 + 4 });
      const i = nearest(x);
      setShown((cur) => (cur === i ? cur : i));
      if (!reduce) {
        const v = InertiaPlugin.isTracking(thumb) ? Number(InertiaPlugin.getVelocity(thumb, "x")) : 0;
        tilt(gsap.utils.clamp(-30, 30, -v / 45));
      }
    };
    const settle = () => {
      const i = nearest(Number(gsap.getProperty(thumb, "x")));
      tilt(0);
      gsap.to(bubble, { scale: 1, duration: reduce ? 0 : 0.6, ease: "elastic.out(1, 0.45)" });
      const id = stops[i]?.id;
      if (id && id !== valueRef.current) onChange(id);
    };

    gsap.set(thumb, { x: index * stepX() });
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
      onRelease: function (this: Draggable) { if (!this.isThrowing) { const i = nearest(this.x); gsap.to(thumb, { x: i * stepX(), duration: 0.35, ease: "power3.out", onUpdate: sync, onComplete: settle }); } },
      onThrowComplete: settle,
    });

    const goTo = (i: number, nudge = 0) => {
      const clamped = Math.max(0, Math.min(last, i));
      if (!reduce && nudge) tilt(nudge);
      gsap.to(thumb, { x: clamped * stepX(), duration: reduce ? 0 : 0.55, ease: "power3.out", onUpdate: sync, onComplete: settle });
    };
    api.current = { goTo };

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
    const go = (i: number, nudge: number) => { e.preventDefault(); api.current?.goTo(i, nudge); };
    if (e.key === "ArrowRight" || e.key === "ArrowUp") go(index + 1, -16);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") go(index - 1, 16);
    else if (e.key === "Home") go(0, 0);
    else if (e.key === "End") go(last, 0);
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
