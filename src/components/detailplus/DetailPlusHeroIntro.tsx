"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText);

/**
 * Detail+ hero entrance: the page opens on the gradient photo with only DETAIL+.
 * The letters rise in one after another, then the line, price and button follow.
 * Content is in the HTML from the start (SEO, no-JS); a CSS failsafe reveals it if
 * the script never runs. Reduced motion skips straight to the final state.
 */
export function DetailPlusHeroIntro({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const title = root.querySelector<HTMLElement>(".dpx-hero-title");
    const more = root.querySelector<HTMLElement>(".dpx-hero-more");
    const reveal = () => root.classList.add("is-in");
    if (!title || !more || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { reveal(); return; }

    let split: SplitText | null = null;
    const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
    const run = () => {
      split = new SplitText(title, { type: "chars", charsClass: "dpx-char", mask: "chars" });
      reveal();
      tl.fromTo(split.chars, { yPercent: 115, rotate: 6 }, { yPercent: 0, rotate: 0, duration: 1.05, stagger: 0.055 }, 0.15)
        .fromTo(root.closest(".dpx-hero")?.querySelector(".dpx-hero-photo") ?? [], { scale: 1.08 }, { scale: 1, duration: 1.8, ease: "power2.out" }, 0)
        .fromTo(more.children, { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.12 }, "-=0.45");
    };
    // Wait for the display font so the split measures the real letters.
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    let cancelled = false;
    (fonts?.ready ?? Promise.resolve()).then(() => { if (!cancelled) run(); });

    return () => {
      cancelled = true;
      tl.kill();
      split?.revert();
    };
  }, []);

  return (
    <div ref={ref} className="dpx-shell dpx-hero-copy dpx-intro">
      {children}
    </div>
  );
}
