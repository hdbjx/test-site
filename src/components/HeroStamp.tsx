"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Homepage hero tag: a cream label with an ink border and hard offset shadow (same language as the
 * MENU button and the package list), stuck at an angle on the top-left corner of the slogan.
 * Decorative copy of the h1's SEO line, so it's aria-hidden.
 *
 * Placement uses offsetLeft/offsetTop (layout positions), not getBoundingClientRect, so the slogan's
 * per-letter entrance animation can't throw it off.
 */
function layoutPos(el: HTMLElement, ancestor: HTMLElement) {
  let x = 0, y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== ancestor) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return node === ancestor ? { x, y } : null;
}

export function HeroStamp() {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const hero = el?.parentElement;
    const title = document.getElementById("v29-hero-title");
    if (!el || !hero || !title) return;
    const place = () => {
      const line = title.firstElementChild as HTMLElement | null;
      const first = line?.querySelector<HTMLElement>(".v90-hero-word") ?? line;
      if (!first) return;
      const p = layoutPos(first, hero);
      if (!p) return;
      const w = el.offsetWidth, h = el.offsetHeight;
      const x = Math.max(12, p.x - w * 0.18);
      const y = p.y - h * 0.98;
      el.style.transform = `translate(${x}px, ${y}px) rotate(-4deg)`;
      el.dataset.placed = "";
    };
    place();
    document.fonts?.ready.then(place);
    const ro = new ResizeObserver(place);
    ro.observe(title);
    ro.observe(hero);
    window.addEventListener("resize", place);
    return () => { ro.disconnect(); window.removeEventListener("resize", place); };
  }, []);

  return (
    <div ref={ref} className="hero-tag" aria-hidden="true">
      <span className="hero-tag-inner">
        <strong>Mobile detailing</strong>
        <span>Decatur + Atlanta</span>
      </span>
    </div>
  );
}
