"use client";

import { useEffect } from "react";

/**
 * Site-wide micro-animations, layered on top of the existing markup so no component has to change:
 *  - prices roll to their new value instead of jumping
 *  - segmented toggles (aria-checked / aria-pressed / aria-selected) slide their highlight to the new option
 *  - <details> (FAQs, "What's included") ease open and closed
 *  - five-star rows fill star by star when they scroll into view
 *  - lone arrow glyphs (↗ ↘ → ↓) get tagged so CSS can nudge them on hover
 *  - success screens (booking, gift card, forms) get a small burst
 *  - Detail+: a checked add-on's price floats into the plan total
 * Everything is skipped for people who ask for reduced motion.
 */

const PRICE = /^(\D{0,3}\$)([\d,]+)(\.\d{2})?(\D{0,12})$/;
const ARROWS: Record<string, string> = { "↗": "ne", "↘": "se", "→": "e", "↓": "s", "↙": "sw", "←": "w" };
const SUCCESS = ".bk-done, .paint-lead-success, .quote-inline-booked, .panel.panel-red[role='status'], [class*='__success'][role='status']";
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

export function MicroMotion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cleanups: (() => void)[] = [];

    /* ---------- Rolling prices ---------- */
    const ours = new WeakSet<Text>();
    const running = new WeakMap<Text, number>();
    const roll = (node: Text, from: number, to: number, before: string, cents: boolean, after: string) => {
      cancelAnimationFrame(running.get(node) ?? 0);
      const start = performance.now();
      const dur = Math.min(650, 260 + Math.abs(to - from) * 1.5);
      const fmt = (n: number) => before + (cents ? n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : Math.round(n).toLocaleString("en-US")) + after;
      const final = fmt(to);
      const host = node.parentElement;
      host?.animate([{ transform: "translateY(0)" }, { transform: "translateY(-2px)" }, { transform: "translateY(0)" }], { duration: dur, easing: "ease-out" });
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / dur);
        const next = t >= 1 ? final : fmt(from + (to - from) * ease(t));
        if (node.nodeValue !== next) { ours.add(node); node.nodeValue = next; }
        if (t < 1) running.set(node, requestAnimationFrame(step));
        else running.delete(node);
      };
      running.set(node, requestAnimationFrame(step));
    };
    const priceObserver = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type !== "characterData") continue;
        const node = r.target as Text;
        if (ours.has(node)) { ours.delete(node); continue; }
        const was = (r.oldValue ?? "").trim();
        const now = (node.nodeValue ?? "").trim();
        if (was === now) continue;
        const a = PRICE.exec(was);
        const b = PRICE.exec(now);
        if (!a || !b || a[1] !== b[1] || a[4] !== b[4]) continue;
        if (node.parentElement?.closest("input, textarea, [data-no-roll]")) continue;
        const from = Number((a[2] + (a[3] ?? "")).replace(/,/g, ""));
        const to = Number((b[2] + (b[3] ?? "")).replace(/,/g, ""));
        if (!Number.isFinite(from) || !Number.isFinite(to) || from === to) continue;
        const lead = (node.nodeValue ?? "").match(/^\s*/)?.[0] ?? "";
        roll(node, from, to, lead + b[1], !!b[3], b[4]);
      }
    });
    priceObserver.observe(document.body, { subtree: true, characterData: true, characterDataOldValue: true });
    cleanups.push(() => priceObserver.disconnect());

    /* ---------- Sliding toggle highlight ---------- */
    const ATTRS = ["aria-checked", "aria-pressed", "aria-selected"];
    const slide = (from: HTMLElement, to: HTMLElement) => {
      const a = from.getBoundingClientRect();
      const b = to.getBoundingClientRect();
      if (!a.width || !b.width || Math.abs(a.top - b.top) > 6 || Math.abs(a.height - b.height) > 6) return; // only side-by-side options
      if (Math.hypot(a.left - b.left, a.top - b.top) > 700) return;
      // Read both options' settled look: their own color transitions may still be mid-way right now.
      const KEYS = ["backgroundColor", "color", "border", "borderRadius", "boxShadow", "font", "letterSpacing", "textTransform", "textAlign", "padding", "justifyContent"] as const;
      const settle = (el: HTMLElement) => {
        const t = el.style.transition;
        el.style.transition = "none";
        const live = getComputedStyle(el);
        const out = Object.fromEntries(KEYS.map((k) => [k, live[k]])) as Record<(typeof KEYS)[number], string>;
        el.style.transition = t;
        return out;
      };
      const csTo = settle(to);
      if (csTo.backgroundColor === settle(from).backgroundColor || csTo.backgroundColor === "rgba(0, 0, 0, 0)") return; // nothing visible to slide
      // A stand-in pill painted with the new option's *computed* look (its real styles can depend on parents
      // the stand-in won't have), carrying just its label.
      const ghost = document.createElement("span");
      ghost.setAttribute("aria-hidden", "true");
      ghost.textContent = to.textContent;
      Object.assign(ghost.style, {
        position: "fixed", left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px`,
        margin: "0", zIndex: "70", pointerEvents: "none", overflow: "hidden", whiteSpace: "nowrap", boxSizing: "border-box",
        display: "flex", alignItems: "center", justifyContent: csTo.justifyContent === "normal" ? "center" : csTo.justifyContent,
        padding: csTo.padding, background: csTo.backgroundColor, color: csTo.color, border: csTo.border,
        borderRadius: csTo.borderRadius, boxShadow: csTo.boxShadow, font: csTo.font, letterSpacing: csTo.letterSpacing,
        textTransform: csTo.textTransform, textAlign: csTo.textAlign, transformOrigin: "0 0",
      } as Partial<CSSStyleDeclaration>);
      document.body.appendChild(ghost);
      to.style.setProperty("visibility", "hidden");
      const anim = ghost.animate(
        [
          { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)`, width: `${a.width}px` },
          { transform: "translate(0,0)", width: `${b.width}px` },
        ],
        { duration: 340, easing: "cubic-bezier(.3,1.25,.5,1)" },
      );
      const done = () => { ghost.remove(); to.style.removeProperty("visibility"); };
      anim.onfinish = done;
      anim.oncancel = done;
    };
    const toggleObserver = new MutationObserver((records) => {
      const on: HTMLElement[] = [];
      const off: HTMLElement[] = [];
      for (const r of records) {
        const el = r.target as HTMLElement;
        const v = el.getAttribute(r.attributeName!);
        if (v === "true" && r.oldValue !== "true") on.push(el);
        if (v !== "true" && r.oldValue === "true") off.push(el);
      }
      for (const el of on) {
        const prev = off.find((o) => o.parentElement === el.parentElement);
        if (prev && !el.closest("[data-no-slide], .site-shared-menu-panel")) slide(prev, el);
      }
    });
    toggleObserver.observe(document.body, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: ATTRS });
    cleanups.push(() => toggleObserver.disconnect());

    /* ---------- Smooth <details> ---------- */
    const onSummaryClick = (e: MouseEvent) => {
      const summary = (e.target as HTMLElement).closest("summary");
      const details = summary?.parentElement;
      if (!summary || !(details instanceof HTMLDetailsElement) || details.dataset.mmBusy) return;
      e.preventDefault();
      const closedH = summary.getBoundingClientRect().height;
      const startH = details.getBoundingClientRect().height;
      details.dataset.mmBusy = "1";
      details.style.overflow = "hidden";
      const finish = () => { details.style.removeProperty("overflow"); details.style.removeProperty("height"); delete details.dataset.mmBusy; };
      if (!details.open) {
        details.open = true;
        const endH = details.getBoundingClientRect().height;
        const body = Array.from(details.children).filter((c) => c !== summary) as HTMLElement[];
        body.forEach((c) => c.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 360, delay: 60, easing: "ease-out", fill: "backwards" }));
        details.animate([{ height: `${startH}px` }, { height: `${endH}px` }], { duration: 380, easing: "cubic-bezier(.22,1,.36,1)" }).onfinish = finish;
      } else {
        const cs = getComputedStyle(details);
        const frame = ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"].reduce((n, k) => n + (parseFloat(cs[k as keyof CSSStyleDeclaration] as string) || 0), 0);
        const anim = details.animate([{ height: `${startH}px` }, { height: `${closedH + frame}px` }], { duration: 300, easing: "cubic-bezier(.4,0,.2,1)" });
        anim.onfinish = () => { details.open = false; finish(); };
      }
    };
    document.addEventListener("click", onSummaryClick);
    cleanups.push(() => document.removeEventListener("click", onSummaryClick));

    /* ---------- Stars, arrows (tagging pass) ---------- */
    // Watch the stars' parent: the stars themselves start clipped away, which some browsers count as not visible.
    const starOf = new WeakMap<Element, HTMLElement[]>();
    const starIO = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        (starOf.get(en.target) ?? []).forEach((s) => { s.dataset.mmStars = "in"; });
        starIO.unobserve(en.target);
      }
    }, { threshold: 0.4 });
    cleanups.push(() => starIO.disconnect());
    const tag = () => {
      document.querySelectorAll<HTMLElement>("span, p, i, b").forEach((el) => {
        if (el.dataset.mmStars || el.dataset.mmArrow !== undefined || el.childElementCount) return;
        const text = el.textContent?.trim() ?? "";
        if (text === "★★★★★" && el.parentElement) {
          el.dataset.mmStars = "wait";
          const host = el.parentElement;
          starOf.set(host, [...(starOf.get(host) ?? []), el]);
          starIO.observe(host);
        }
        else if (ARROWS[text] && el.closest("a, button") && !el.closest(".site-shared-menu-label")) el.dataset.mmArrow = ARROWS[text];
      });
    };
    let tagTimer = 0;
    const scheduleTag = () => { if (!tagTimer) tagTimer = window.setTimeout(() => { tagTimer = 0; tag(); }, 250); };
    tag();
    const tagObserver = new MutationObserver(scheduleTag);
    tagObserver.observe(document.body, { subtree: true, childList: true });
    cleanups.push(() => { tagObserver.disconnect(); clearTimeout(tagTimer); });

    /* ---------- Success burst ---------- */
    const seen = new WeakSet<Element>();
    const burst = (el: Element) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + Math.min(r.width, 520) / 2;
      const cy = r.top + Math.min(r.height, 260) / 2;
      const colors = ["#d56865", "#f9f6ef", "#2f6b4f", "#f2b544"];
      for (let i = 0; i < 26; i++) {
        const dot = document.createElement("span");
        dot.className = "mm-burst";
        const size = 5 + Math.random() * 6;
        Object.assign(dot.style, { left: `${cx}px`, top: `${cy}px`, width: `${size}px`, height: `${size}px`, background: colors[i % colors.length] });
        document.body.appendChild(dot);
        const ang = (Math.PI * 2 * i) / 26 + Math.random() * 0.4;
        const dist = 90 + Math.random() * 140;
        dot.animate(
          [
            { transform: "translate(-50%,-50%) scale(.4)", opacity: 1 },
            { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist}px)) scale(1)`, opacity: 1, offset: 0.55 },
            { transform: `translate(calc(-50% + ${Math.cos(ang) * dist * 1.1}px), calc(-50% + ${Math.sin(ang) * dist + 70}px)) scale(.6)`, opacity: 0 },
          ],
          { duration: 1100 + Math.random() * 400, easing: "cubic-bezier(.2,.8,.3,1)" },
        ).onfinish = () => dot.remove();
      }
      el.animate([{ opacity: 0, transform: "translateY(14px) scale(.98)" }, { opacity: 1, transform: "none" }], { duration: 520, easing: "cubic-bezier(.22,1,.36,1)" });
    };
    const checkSuccess = () => document.querySelectorAll(SUCCESS).forEach((el) => { if (!seen.has(el)) { seen.add(el); burst(el); } });
    document.querySelectorAll(SUCCESS).forEach((el) => seen.add(el)); // already on the page at load: no burst
    const successObserver = new MutationObserver(checkSuccess);
    successObserver.observe(document.body, { subtree: true, childList: true });
    cleanups.push(() => successObserver.disconnect());

    /* ---------- Detail+: add-on price floats into the total ---------- */
    const onRowClick = (e: MouseEvent) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>(".dpx-row");
      if (!row) return;
      const price = row.querySelector("b");
      const wasOn = row.getAttribute("aria-checked") === "true";
      if (!price || wasOn) return;
      const from = price.getBoundingClientRect();
      requestAnimationFrame(() => {
        const bar = document.querySelector<HTMLElement>(".dpx-bar:not(.is-hidden) strong");
        const order = document.querySelector<HTMLElement>(".dpx-order .dpx-total b");
        const target = bar ?? (order && order.getBoundingClientRect().width ? order : null);
        if (!target) return;
        const to = target.getBoundingClientRect();
        const chip = document.createElement("span");
        chip.className = "mm-fly";
        chip.textContent = price.textContent;
        Object.assign(chip.style, { left: `${from.left}px`, top: `${from.top}px` });
        document.body.appendChild(chip);
        const dx = to.left + 8 - from.left;
        const dy = to.top - from.top;
        chip.animate(
          [
            { transform: "translate(0,0) scale(1)", opacity: 1 },
            { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(1.05)`, opacity: 1, offset: 0.5 },
            { transform: `translate(${dx}px, ${dy}px) scale(.6)`, opacity: 0 },
          ],
          { duration: 700, easing: "cubic-bezier(.45,0,.2,1)" },
        ).onfinish = () => {
          chip.remove();
          target.animate([{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
        };
      });
    };
    // Capture phase: React's own click handler (which flips the row on) runs later, in the bubble phase.
    document.addEventListener("click", onRowClick, true);
    cleanups.push(() => document.removeEventListener("click", onRowClick, true));

    return () => cleanups.forEach((fn) => fn());
  }, []);

  return null;
}
