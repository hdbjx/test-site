"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { site } from "@/data/site";
import { track } from "@/lib/analytics";
import { supabaseConfigured } from "@/lib/supabase/config";
import { siteVehicleLabel, useVehicle } from "@/components/vehicle/VehicleContext";
import { vehicleLabel } from "@/data/services";
import { giftPromoLive, GIFT_CARD_PROMO } from "@/data/giftCards";
import { catalogPrice, catalogService } from "@/data/serviceCatalog";
import { usd } from "@/lib/format";
import { useJourney } from "@/components/journey/JourneyContext";

type HeaderTone = "ink" | "light" | "brand";

const ROUTE_HEADER_TONE: Record<string, HeaderTone> = {
  "/": "brand",
  "/about-us": "light",
  "/account": "ink",
  "/account/sign-in": "ink",
  "/account/update-password": "ink",
  "/blog": "light",
  "/ceramic": "light",
  "/detailplus": "light",
  "/detailing-decatur": "light",
  "/gift-cards": "light",
  "/info-form": "ink",
  "/mobile-car-detailing": "ink",
  "/our-services": "ink",
  "/our-work": "light",
  "/paint-correction": "light",
  "/privacy-policy": "light",
  "/service-areas": "light",
  "/terms": "light",
};

function routeTone(pathname: string): HeaderTone {
  // Vercel can render the cached homepage shell with the pathname "/index".
  if (pathname === "/index") pathname = "/";
  if (pathname.startsWith("/detailplus/")) return "light";
  if (pathname.startsWith("/post/")) return "ink";
  if (pathname.startsWith("/service-areas/")) return "ink";
  return ROUTE_HEADER_TONE[pathname] ?? "ink";
}

function toneFromOwner(owner: HTMLElement, y: number): HeaderTone | null {
  const mobile = window.matchMedia("(max-width: 760px)").matches;
  const before = (mobile ? owner.dataset.headerToneMobile : undefined) ?? owner.dataset.headerTone;
  const after = (mobile ? owner.dataset.headerToneAfterMobile : undefined) ?? owner.dataset.headerToneAfter;
  const split = Number.parseFloat(owner.dataset.headerToneSplit ?? "");

  let raw = before;
  if (after && Number.isFinite(split)) {
    const rect = owner.getBoundingClientRect();
    const local = rect.height > 0 ? (y - rect.top) / rect.height : 0;
    if (local >= Math.max(0, Math.min(1, split))) raw = after;
  }

  return raw === "ink" || raw === "light" || raw === "brand" ? raw : null;
}

function declaredToneAtPoint(x: number, y: number): HeaderTone | null {
  const elements = document.elementsFromPoint(x, y);
  for (const element of elements) {
    const owner = element.closest<HTMLElement>("[data-header-tone]");
    if (!owner) continue;
    const tone = toneFromOwner(owner, y);
    if (tone) return tone;
  }

  const candidates = Array.from(document.querySelectorAll<HTMLElement>("[data-header-tone]"));
  const crossing = candidates
    .map((element) => ({ element, rect: element.getBoundingClientRect() }))
    .filter(({ rect }) => rect.top <= y && rect.bottom > y && rect.width > 0 && rect.height > 0)
    .sort((a, b) => a.rect.height - b.rect.height);

  return crossing[0] ? toneFromOwner(crossing[0].element, y) : null;
}

export function Header() {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const { vehicle, hydrated: vehicleHydrated, openPicker } = useVehicle();
  const { serviceIntent, openDrawer } = useJourney();
  const [menuOpen, setMenuOpen] = useState(false);
  // Stays true through the closing morph so the panel can shrink back into the button.
  const [menuMounted, setMenuMounted] = useState(false);
  const [menuPhase, setMenuPhase] = useState<"enter" | "open" | "leave">("enter");
  const [headerTone, setHeaderTone] = useState<HeaderTone>(() => routeTone(pathname));
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Close menus on navigation
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  // Morph: the panel grows out of the MENU button and shrinks back into it.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // A circle that starts as the button and swells past the panel's far corner: a soft, liquid reveal
    // instead of a box stretching. Coordinates are relative to the panel.
    const shapes = () => {
      const p = panel.getBoundingClientRect();
      const b = menuButtonRef.current?.getBoundingClientRect();
      const cx = b ? b.left + b.width / 2 - p.left : p.width - 60;
      const cy = b ? b.top + b.height / 2 - p.top : 40;
      const small = b ? Math.hypot(b.width, b.height) / 2 : 24;
      const big = Math.max(Math.hypot(cx, cy), Math.hypot(p.width - cx, cy), Math.hypot(cx, p.height - cy), Math.hypot(p.width - cx, p.height - cy)) + 2;
      const at = `at ${cx.toFixed(1)}px ${cy.toFixed(1)}px`;
      return { from: `circle(${small.toFixed(1)}px ${at})`, to: `circle(${big.toFixed(1)}px ${at})` };
    };

    if (menuOpen) {
      setMenuMounted(true);
      setMenuPhase("enter");
      const frame = requestAnimationFrame(() => setMenuPhase("open"));
      const anim = reduce
        ? panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-out" })
        : (() => { const { from, to } = shapes(); return panel.animate([{ clipPath: from }, { clipPath: to }], { duration: 720, easing: "cubic-bezier(.6,0,.2,1)" }); })();
      return () => { cancelAnimationFrame(frame); anim.cancel(); };
    }

    setMenuPhase("leave");
    const anim = reduce
      ? panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: "ease-in", fill: "forwards" })
      : (() => { const { from, to } = shapes(); return panel.animate([{ clipPath: to }, { clipPath: from }], { duration: 520, delay: 90, easing: "cubic-bezier(.6,0,.3,1)", fill: "forwards" }); })();
    anim.onfinish = () => setMenuMounted(false);
    return () => { anim.onfinish = null; };
  }, [menuOpen]);

  useEffect(() => {
    setHeaderTone(routeTone(pathname));
    let frame = 0;

    const updateTone = () => {
      frame = 0;
      if (menuOpen) {
        setHeaderTone("light");
        return;
      }

      const sampleY = Math.min(window.innerHeight - 1, window.innerWidth <= 760 ? 54 : 72);
      const sampleX = Math.round(window.innerWidth * 0.5);
      const next = declaredToneAtPoint(sampleX, sampleY) ?? routeTone(pathname);
      setHeaderTone((current) => current === next ? current : next);
    };

    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateTone);
    };

    updateTone();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("orientationchange", schedule);

    const observer = new MutationObserver(schedule);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class", "style", "data-header-tone", "data-header-tone-mobile", "data-header-tone-after", "data-header-tone-after-mobile", "data-header-tone-split"],
    });

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("orientationchange", schedule);
    };
  }, [pathname, menuOpen]);

  // Mobile panel: lock scroll, Escape closes, keep focus inside
  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const panel = panelRef.current;
    panel?.querySelector<HTMLElement>("a,button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
      if (e.key === "Tab" && panel) {
        const els = panel.querySelectorAll<HTMLElement>("a,button");
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || menuButtonRef.current?.contains(target)) return;
      setMenuOpen(false);
      window.requestAnimationFrame(() => menuButtonRef.current?.focus());
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [menuOpen]);




  // The server-rendered data-tone can disagree with the client's first tone (e.g. a cached page shell).
  // React doesn't patch attribute mismatches after hydration, and if the computed tone then equals the
  // initial state there's no re-render, so the logo stayed the wrong color until a scroll changed the tone.
  // Write the attribute straight to the DOM whenever it's out of sync.
  useLayoutEffect(() => {
    const el = headerRef.current;
    if (el && el.dataset.tone !== headerTone) el.dataset.tone = headerTone;
  });

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const headerClass = "fixed inset-x-0 top-0 z-40 site-shared-header";

  // The booking funnel renders its own compact header; keep exits to a minimum there.
  if (pathname === "/book" || pathname === "/get-a-quote") return null;

  return (
    <header ref={headerRef} className={headerClass} data-tone={headerTone} data-menu-open={menuOpen ? "true" : "false"} data-menu-phase={menuOpen || menuMounted ? menuPhase : undefined}>
      <div className="site-shared-nav-shell">
        <Link href="/" className={`site-shared-logo-control ${onHome ? "home-logo-control" : ""}`} aria-label="Every Detail home">
          <span className={`site-shared-logo-mark ${onHome ? "home-logo-mark" : ""}`} aria-hidden="true" />
          <span className="sr-only">Every Detail home</span>
        </Link>

        <div className="site-shared-nav-actions">
          {/* A vehicle means nothing on the gift card page; the gift's vehicle is picked in the builder. */}
          {vehicleHydrated && pathname !== "/gift-cards" && !pathname.startsWith("/detailing-decatur") && (
            <button
              type="button"
              className={`site-context-pill ${vehicle ? "is-set" : ""}`}
              onClick={() => (vehicle ? openDrawer() : openPicker())}
              aria-label={vehicle ? "Open your vehicle and service" : "Add your vehicle"}
            >
              <span>{vehicle ? siteVehicleLabel(vehicle) : "+ ADD YOUR VEHICLE"}</span>
              {vehicle && serviceIntent ? <small>{catalogService(serviceIntent).name}{catalogPrice(serviceIntent, vehicle.vehicle) != null ? ` · ${usd(catalogPrice(serviceIntent, vehicle.vehicle)!)}` : ""}</small> : vehicle ? <small>{vehicleLabel(vehicle.vehicle)}</small> : null}
              <i aria-hidden="true">⌄</i>
            </button>
          )}

        <button
          ref={menuButtonRef}
          type="button"
          className={`site-shared-menu-button ${onHome ? "v29-menu-button" : ""}`}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span className="site-shared-menu-label"><span key={menuOpen ? "close" : "menu"} className="site-shared-menu-word">{menuOpen ? "CLOSE" : "MENU"}</span><i aria-hidden="true">{menuOpen ? "×" : "↘"}</i></span>
        </button>
        </div>
      </div>

      {/* Shared menu panel */}
      {(menuOpen || menuMounted) && (
        <>
          <button
            type="button"
            className="site-shared-menu-backdrop"
            aria-label="Close menu"
            onClick={() => { setMenuOpen(false); menuButtonRef.current?.focus(); }}
          />
          <div
            id="mobile-menu"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="site-shared-menu-panel"
            data-phase={menuPhase}
          >
            <button
              type="button"
              className="site-shared-menu-panel-close"
              aria-label="Close menu"
              onClick={() => { setMenuOpen(false); window.requestAnimationFrame(() => menuButtonRef.current?.focus()); }}
            >
              <span>CLOSE</span><i aria-hidden="true">×</i>
            </button>
            <nav aria-label="Main menu" className="site-shared-menu-shell">
              <div className="site-shared-menu-main">
                {[
                  { n: "01", label: "Services", href: "/our-services" },
                  { n: "02", label: "Our Work", href: "/our-work" },
                  { n: "03", label: "Detail+", href: "/detailplus" },
                  { n: "04", label: "About", href: "/about-us" },
                  { n: "05", label: "Gift Cards", href: "/gift-cards" },
                ].map((item, i) => (
                  <Link key={item.href} href={item.href} className="site-shared-menu-link" style={{ "--i": i } as CSSProperties} aria-current={isActive(item.href) ? "page" : undefined}>
                    <span>{item.n}</span>
                    <strong>
                      {item.label}
                      {item.href === "/gift-cards" && giftPromoLive() && <small className="site-shared-menu-deal">${GIFT_CARD_PROMO.reward} back on every ${GIFT_CARD_PROMO.every}</small>}
                    </strong>
                    <i aria-hidden="true">↗</i>
                  </Link>
                ))}
              </div>

              <div className="site-shared-menu-side">
                <button type="button" className="site-shared-menu-vehicle" onClick={() => { setMenuOpen(false); vehicle ? openDrawer() : openPicker(); }}>
                  <span>{vehicle && serviceIntent ? "YOUR DETAIL" : "YOUR VEHICLE"}</span>
                  <strong>{vehicle ? siteVehicleLabel(vehicle) : "Add your vehicle"}</strong>
                  <small>{vehicle && serviceIntent ? catalogService(serviceIntent).name : vehicle ? vehicleLabel(vehicle.vehicle) : "Exact pricing starts here"}</small>
                  <i aria-hidden="true">↗</i>
                </button>

                <div className="site-shared-menu-explore">
                  <p>EXPLORE</p>
                  <div className="site-shared-menu-utility">
                    <Link href="/get-a-quote">Find My Detail <span>↗</span></Link>
                    <Link href="/ceramic">Ceramic Coating <span>↗</span></Link>
                    <Link href="/paint-correction">Paint Correction <span>↗</span></Link>
                    <Link href="/service-areas">Service Areas <span>↗</span></Link>
                    <Link href="/blog">Shine On Blog <span>↗</span></Link>
                    {supabaseConfigured && <a href="/account" data-no-transition="true">Account <span>↗</span></a>}
                  </div>
                </div>

                <div className="site-shared-menu-actions">
                  <a href={site.phone.sms} onClick={() => track("text_click", { location: "shared_menu" })}>Text us</a>
                  <Link href="/book" onClick={() => track("book_click", { location: "shared_menu" })}>Book a detail <span aria-hidden="true">↗</span></Link>
                </div>
              </div>
            </nav>
          </div>
        </>
      )}


    </header>
  );
}
