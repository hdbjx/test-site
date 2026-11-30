"use client";

import { useEffect, useState } from "react";
import type { Heading } from "@/lib/blog";

/** "On this page" list; highlights the section being read. */
export function PostToc({ headings }: { headings: Heading[] }) {
  const [active, setActive] = useState(headings[0]?.id ?? "");
  useEffect(() => {
    const els = headings.map((h) => document.getElementById(h.id)).filter((e): e is HTMLElement => !!e);
    if (!els.length) return;
    const onScroll = () => {
      let current = els[0].id;
      for (const el of els) if (el.getBoundingClientRect().top < window.innerHeight * 0.3) current = el.id;
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [headings]);
  if (headings.length < 2) return null;
  return (
    <nav className="jr-toc" aria-label="On this page">
      <p>On this page</p>
      <ol>
        {headings.map((h, i) => (
          <li key={h.id}>
            <a href={`#${h.id}`} aria-current={active === h.id ? "true" : undefined}><span>{String(i + 1).padStart(2, "0")}</span>{h.text}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
