import Link from "next/link";
import { Photo } from "@/components/Photo";
import "./care-rail.css";

export type CareCard = {
  href: string;
  photo: string;
  title: [string, string];
  body: string;
  price?: { from: string; unit?: string };
  priceNote?: string;
  link: string;
};

/**
 * Home "What else we do": four photo cards on the warm grain gradient.
 * Desktop shows all four in one row and a card grows on hover; tablets get a 2×2 grid;
 * phones get a native swipe row. The section fades into the "Life's good" CTA below.
 */
export function CareRail({ cards }: { cards: CareCard[] }) {
  return (
    <section className="cr" data-header-tone="light" data-v29-scene="beyond" aria-labelledby="cr-title">
      <div className="cr-pin">
        <div className="cr-head">
          <h2 id="cr-title">WHAT ELSE{" "}<br /><em>WE DO.</em></h2>
          <p>Paint correction and ceramic for the finish, Detail+ to keep it clean, and gift cards for everyone else.</p>
        </div>
        <div className="cr-track">
          {cards.map((c, i) => (
            <Link key={c.href} href={c.href} className="cr-card" data-header-tone="light">
              <div className="cr-photo"><Photo id={c.photo} sizes="(max-width: 640px) 82vw, (max-width: 1000px) 46vw, 25vw" fill /></div>
              <span className="cr-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              <div className="cr-copy">
                <h3>{c.title[0]}{c.title[1] && <>{" "}<br />{c.title[1]}</>}</h3>
                <p>{c.body}</p>
                <div className="cr-foot">
                  {c.price ? (
                    <span className="cr-price"><small>from</small>{c.price.from}{c.price.unit && <small>{c.price.unit}</small>}</span>
                  ) : (
                    <span className="cr-price-note">{c.priceNote}</span>
                  )}
                  <strong>{c.link} <span aria-hidden="true">→</span></strong>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
