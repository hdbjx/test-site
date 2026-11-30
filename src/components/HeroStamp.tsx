"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * Homepage hero stamp: a die-cut seal with the location line set around the ring.
 * Decorative (the same words are in the h1 for search), so it's aria-hidden.
 * Ink is roughened with a tiny displacement filter so it reads printed, not vector-perfect.
 */
const SEAL = "M100.0 2.8L101.7 3.4L103.3 5.0L104.9 7.1L106.3 9.3L107.8 11.0L109.3 11.7L110.9 11.3L112.7 10.0L114.5 8.1L116.5 6.3L118.4 5.1L120.2 4.9L121.7 5.8L123.0 7.7L124.1 10.2L125.1 12.6L126.1 14.5L127.4 15.5L129.1 15.5L131.1 14.6L133.3 13.2L135.6 11.8L137.8 11.0L139.5 11.2L140.8 12.4L141.7 14.5L142.2 17.1L142.7 19.7L143.3 21.8L144.4 23.1L146.0 23.4L148.2 22.9L150.7 22.0L153.2 21.2L155.4 20.8L157.1 21.4L158.2 22.8L158.5 25.1L158.5 27.7L158.4 30.4L158.6 32.6L159.4 34.0L160.9 34.6L163.1 34.6L165.8 34.2L168.4 33.9L170.7 34.1L172.2 35.0L172.9 36.6L172.9 38.9L172.3 41.5L171.6 44.0L171.4 46.2L171.8 47.8L173.2 48.7L175.4 49.2L178.0 49.3L180.6 49.6L182.8 50.2L184.2 51.4L184.5 53.1L184.0 55.4L182.9 57.8L181.7 60.2L181.0 62.2L181.1 63.9L182.3 65.1L184.3 65.9L186.8 66.7L189.4 67.5L191.4 68.5L192.4 70.0L192.4 71.7L191.4 73.8L189.8 75.9L188.2 78.0L187.1 79.9L186.9 81.5L187.7 82.9L189.5 84.2L191.9 85.5L194.2 86.8L195.9 88.2L196.7 89.8L196.3 91.6L194.9 93.4L192.9 95.1L190.8 96.8L189.3 98.4L188.8 100.0L189.3 101.6L190.8 103.2L192.9 104.9L194.9 106.6L196.3 108.4L196.7 110.2L195.9 111.8L194.2 113.2L191.9 114.5L189.5 115.8L187.7 117.1L186.9 118.5L187.1 120.1L188.2 122.0L189.8 124.1L191.4 126.2L192.4 128.3L192.4 130.0L191.4 131.5L189.4 132.5L186.8 133.3L184.3 134.1L182.3 134.9L181.1 136.1L181.0 137.8L181.7 139.8L182.9 142.2L184.0 144.6L184.5 146.9L184.2 148.6L182.8 149.8L180.6 150.4L178.0 150.7L175.4 150.8L173.2 151.3L171.8 152.2L171.4 153.8L171.6 156.0L172.3 158.5L172.9 161.1L172.9 163.4L172.2 165.0L170.7 165.9L168.4 166.1L165.8 165.8L163.1 165.4L160.9 165.4L159.4 166.0L158.6 167.4L158.4 169.6L158.5 172.3L158.5 174.9L158.2 177.2L157.1 178.6L155.4 179.2L153.2 178.8L150.7 178.0L148.2 177.1L146.0 176.6L144.4 176.9L143.3 178.2L142.7 180.3L142.2 182.9L141.7 185.5L140.8 187.6L139.5 188.8L137.8 189.0L135.6 188.2L133.3 186.8L131.1 185.4L129.1 184.5L127.4 184.5L126.1 185.5L125.1 187.4L124.1 189.8L123.0 192.3L121.7 194.2L120.2 195.1L118.4 194.9L116.5 193.7L114.5 191.9L112.7 190.0L110.9 188.7L109.3 188.3L107.8 189.0L106.3 190.7L104.9 192.9L103.3 195.0L101.7 196.6L100.0 197.2L98.3 196.6L96.7 195.0L95.1 192.9L93.7 190.7L92.2 189.0L90.7 188.3L89.1 188.7L87.3 190.0L85.5 191.9L83.5 193.7L81.6 194.9L79.8 195.1L78.3 194.2L77.0 192.3L75.9 189.8L74.9 187.4L73.9 185.5L72.6 184.5L70.9 184.5L68.9 185.4L66.7 186.8L64.4 188.2L62.2 189.0L60.5 188.8L59.2 187.6L58.3 185.5L57.8 182.9L57.3 180.3L56.7 178.2L55.6 176.9L54.0 176.6L51.8 177.1L49.3 178.0L46.8 178.8L44.6 179.2L42.9 178.6L41.8 177.2L41.5 174.9L41.5 172.3L41.6 169.6L41.4 167.4L40.6 166.0L39.1 165.4L36.9 165.4L34.2 165.8L31.6 166.1L29.3 165.9L27.8 165.0L27.1 163.4L27.1 161.1L27.7 158.5L28.4 156.0L28.6 153.8L28.2 152.2L26.8 151.3L24.6 150.8L22.0 150.7L19.4 150.4L17.2 149.8L15.8 148.6L15.5 146.9L16.0 144.6L17.1 142.2L18.3 139.8L19.0 137.8L18.9 136.1L17.7 134.9L15.7 134.1L13.2 133.3L10.6 132.5L8.6 131.5L7.6 130.0L7.6 128.3L8.6 126.2L10.2 124.1L11.8 122.0L12.9 120.1L13.1 118.5L12.3 117.1L10.5 115.8L8.1 114.5L5.8 113.2L4.1 111.8L3.3 110.2L3.7 108.4L5.1 106.6L7.1 104.9L9.2 103.2L10.7 101.6L11.2 100.0L10.7 98.4L9.2 96.8L7.1 95.1L5.1 93.4L3.7 91.6L3.3 89.8L4.1 88.2L5.8 86.8L8.1 85.5L10.5 84.2L12.3 82.9L13.1 81.5L12.9 79.9L11.8 78.0L10.2 75.9L8.6 73.8L7.6 71.7L7.6 70.0L8.6 68.5L10.6 67.5L13.2 66.7L15.7 65.9L17.7 65.1L18.9 63.9L19.0 62.2L18.3 60.2L17.1 57.8L16.0 55.4L15.5 53.1L15.8 51.4L17.2 50.2L19.4 49.6L22.0 49.3L24.6 49.2L26.8 48.7L28.2 47.8L28.6 46.2L28.4 44.0L27.7 41.5L27.1 38.9L27.1 36.6L27.8 35.0L29.3 34.1L31.6 33.9L34.2 34.2L36.9 34.6L39.1 34.6L40.6 34.0L41.4 32.6L41.6 30.4L41.5 27.7L41.5 25.1L41.8 22.8L42.9 21.4L44.6 20.8L46.8 21.2L49.3 22.0L51.8 22.9L54.0 23.4L55.6 23.1L56.7 21.8L57.3 19.7L57.8 17.1L58.3 14.5L59.2 12.4L60.5 11.2L62.2 11.0L64.4 11.8L66.7 13.2L68.9 14.6L70.9 15.5L72.6 15.5L73.9 14.5L74.9 12.6L75.9 10.2L77.0 7.7L78.3 5.8L79.8 4.9L81.6 5.1L83.5 6.3L85.5 8.1L87.3 10.0L89.1 11.3L90.7 11.7L92.2 11.0L93.7 9.3L95.1 7.1L96.7 5.0L98.3 3.4Z";

export function HeroStamp() {
  const ref = useRef<HTMLDivElement>(null);

  // Stick it to the end of the first slogan line ("YOUR CAR."), which changes width with the visitor's vehicle.
  // If there's no room to the right of the line (phones), it sits just above the line's right end instead.
  useLayoutEffect(() => {
    const el = ref.current;
    const hero = el?.parentElement;
    const title = document.getElementById("v29-hero-title");
    if (!el || !hero || !title) return;
    const place = () => {
      const line = title.firstElementChild as HTMLElement | null;
      if (!line) return;
      const words = line.querySelectorAll<HTMLElement>(".v90-hero-word");
      const last = words.length ? words[words.length - 1] : line;
      const h = hero.getBoundingClientRect();
      const l = last.getBoundingClientRect();
      const f = line.getBoundingClientRect();
      const size = el.offsetWidth;
      const right = l.right - h.left;
      const top = f.top - h.top;
      if (right + size * 0.92 + 16 <= h.width) {
        el.style.left = `${right - size * 0.08}px`;
        el.style.top = `${top - size * 0.42}px`;
      } else {
        el.style.left = `${Math.min(h.width - size - 12, right - size * 0.7)}px`;
        el.style.top = `${top - size - 2}px`;
      }
      el.dataset.placed = "";
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(title);
    ro.observe(hero);
    window.addEventListener("resize", place);
    return () => { ro.disconnect(); window.removeEventListener("resize", place); };
  }, []);

  return (
    <div ref={ref} className="hero-stamp" aria-hidden="true">
      <svg viewBox="0 0 200 200" role="presentation" focusable="false">
        <defs>
          <filter id="hs-ink" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="1.3" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id="hs-paper" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="9" result="g" />
            <feColorMatrix in="g" type="matrix" values="0 0 0 0 .43  0 0 0 0 .16  0 0 0 0 .18  0 0 0 -1.6 .9" result="speck" />
            <feComposite in="speck" in2="SourceGraphic" operator="in" result="specks" />
            <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="specks" /></feMerge>
          </filter>
          <path id="hs-ring" d="M100 100 m-66 0 a66 66 0 1 1 132 0 a66 66 0 1 1 -132 0" />
        </defs>
        <path d={SEAL} className="hero-stamp-paper" filter="url(#hs-paper)" />
        <g filter="url(#hs-ink)">
          <circle cx="100" cy="100" r="85" className="hero-stamp-line" strokeWidth="1.6" />
          <circle cx="100" cy="100" r="81.5" className="hero-stamp-line" strokeWidth=".7" />
          <circle cx="100" cy="100" r="57" className="hero-stamp-line" strokeWidth="1.4" />
          <g className="hero-stamp-ring">
            <text className="hero-stamp-ringtext">
              <textPath href="#hs-ring" startOffset="0" textLength="404" lengthAdjust="spacing">MOBILE DETAILING ★ DECATUR + ATLANTA ★</textPath>
            </text>
          </g>
          <text x="100" y="99" textAnchor="middle" className="hero-stamp-center">WE COME</text>
          <text x="100" y="125" textAnchor="middle" className="hero-stamp-center">TO YOU</text>
        </g>
      </svg>
    </div>
  );
}
