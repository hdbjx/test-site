"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import styles from "./announcement.module.css";

type Props = { text: string; linkText?: string; linkUrl?: string; /** A page where this notice would just repeat the page. */ hideOn?: string };

/**
 * Site-wide notice set in Team HQ → Settings (holiday closure, booked-out
 * week). Floats at the bottom so it never fights the fixed header, shrinks to a
 * small tab once you scroll, hides while a bottom bar, the package panel or a form
 * is on screen, and stays dismissed for that message once closed.
 */
// Anything on screen here owns the bottom of the page, so the notice steps aside while it shows.
const BLOCKERS = [".home-book-bar.is-visible", ".dpx-bar:not(.is-hidden)", "#home-config-stage.is-open", "form"];

export function AnnouncementBar({ text, linkText, linkUrl, hideOn }: Props) {
  const key = `ed-announcement:${text}`;
  const [open, setOpen] = useState(false);
  // Full card at the top of the page; once you scroll it shrinks to a small tab so it never sits on content.
  const [compact, setCompact] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(key) === "1";
    } catch {}
    setOpen(!dismissed);
  }, [key]);

  useEffect(() => {
    if (!open) return;
    let frame = 0;
    let late = 0;
    const check = () => {
      frame = 0;
      const vh = window.innerHeight;
      setCompact(window.scrollY > 160);
      setBlocked(
        BLOCKERS.some((selector) =>
          Array.from(document.querySelectorAll(selector)).some((node) => {
            const r = node.getBoundingClientRect();
            // Only what reaches the bottom third of the screen, where the notice sits.
            return r.height > 1 && r.top < vh && r.bottom > vh * 0.62;
          }),
        ),
      );
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(check); };
    // Panels open on click without scrolling; re-check once they've expanded.
    const onClick = () => { schedule(); window.setTimeout(schedule, 450); };
    // Bottom bars slide in after the scroll that reveals them, so look again once they have.
    const onScroll = () => { setExpanded(false); schedule(); window.clearTimeout(late); late = window.setTimeout(schedule, 380); };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule);
    document.addEventListener("click", onClick);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(late);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("click", onClick);
    };
  }, [open, pathname]);

  // The booking flow has its own sticky controls along the bottom.
  if (!open || pathname === "/book" || pathname === "/get-a-quote" || (hideOn && pathname === hideOn)) return null;

  const close = () => {
    setOpen(false);
    try {
      window.localStorage.setItem(key, "1");
    } catch {}
  };
  const internal = linkUrl?.startsWith("/");

  const small = compact && !expanded;

  return (
    <aside className={`${styles.bar} ${small ? styles.small : ""} ${blocked ? styles.away : ""}`} role="status" aria-label="Announcement" aria-hidden={blocked || undefined} data-announce={blocked ? "away" : small ? "tab" : "full"}>
      {small ? (
        <button type="button" className={styles.tab} onClick={() => setExpanded(true)} aria-label={text} tabIndex={blocked ? -1 : undefined}>
          <span className={styles.dot} aria-hidden="true" />
          {linkText || "Notice"}
        </button>
      ) : (
        <>
      <span className={styles.dot} aria-hidden="true" />
      <p className={styles.text}>
        {text}
        {linkUrl && linkText ? (
          internal ? (
            <Link href={linkUrl} className={styles.link}>{linkText} <span aria-hidden="true">↗</span></Link>
          ) : (
            <a href={linkUrl} className={styles.link} target="_blank" rel="noreferrer">{linkText} <span aria-hidden="true">↗</span></a>
          )
        ) : null}
      </p>
        </>
      )}
      <button type="button" className={styles.close} onClick={close} aria-label="Dismiss announcement" tabIndex={blocked ? -1 : undefined}>×</button>
    </aside>
  );
}
