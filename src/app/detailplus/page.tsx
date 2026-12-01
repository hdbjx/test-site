import Link from "next/link";
import { FaqList } from "@/components/FaqList";
import { JsonLd } from "@/components/JsonLd";
import { Photo } from "@/components/Photo";
import { DetailPlusForm } from "@/components/forms/DetailPlusForm";
import { DetailPlusHeroIntro } from "@/components/detailplus/DetailPlusHeroIntro";
import { getDetailPlusCatalog } from "@/lib/detailPlusCatalog";
import { detailPlusBenefits, detailPlusMinimum, detailPlusSteps } from "@/data/detailplus";
import { startingPrice } from "@/data/services";
import { detailPlusFaqs } from "@/data/faqs";
import { usd } from "@/lib/format";
import { faqSchema, pageMetadata, serviceSchema } from "@/lib/seo";
import { ensureLiveCatalog } from "@/lib/live-catalog-server";
import "@/styles/detailplus.css";

export const metadata = pageMetadata({
  title: "Detail+ Recurring Car Detailing Membership | Every Detail",
  description: `Recurring mobile detailing in Decatur and Atlanta. A Maintenance Detail on a schedule you pick, weekly to every 3 months. From $${detailPlusMinimum} a visit, no contract.`,
  path: "/detailplus",
  image: "hq-black-suv-finished",
});

export default async function DetailPlusPage() {
  await ensureLiveCatalog();
  const catalog = await getDetailPlusCatalog();
  return (
    <div className="dpx-page">
      <section className="dpx-hero" data-header-tone="light">
        <Photo id="two-tech-interior-detail" priority fill sizes="(min-width: 900px) 64vw, 90vw" className="dpx-hero-photo" />
        <DetailPlusHeroIntro>
          <h1 className="dpx-hero-title" aria-label="Detail+">Detail<sup className="dpx-plus">+</sup></h1>
          <div className="dpx-hero-more">
            <p>Your regular Maintenance Detail on a schedule you pick. One flat price a visit, the same crew, no contract.</p>
            <div className="dpx-hero-row">
              <span className="dpx-from"><small>from</small>{usd(catalog.minimum)}<small>a visit</small></span>
              <a href="#club-builder" className="dpx-btn dpx-btn-light">Build your plan</a>
            </div>
          </div>
        </DetailPlusHeroIntro>
      </section>

      <section id="how-it-works" className="dpx-shell dpx-how" data-header-tone="ink">
        {detailPlusSteps.map((step, i) => (
          <div key={step.title} className="dpx-how-row"><b>{i + 1}</b><div><strong>{step.title}</strong><p>{step.body}</p></div></div>
        ))}
      </section>

      <section id="club-builder" className="dpx-shell dpx-builder" data-header-tone="ink">
        <DetailPlusForm catalog={catalog} />
        <p className="dpx-disclosure">
          A one-time Maintenance Detail starts at ${startingPrice("maintenance")}. Detail+ is priced task by task for your car, with a discount for tighter schedules and a {usd(catalog.minimum)} minimum per visit.
        </p>
      </section>

      <section className="dpx-ins" data-header-tone="light" aria-labelledby="dpx-ins-title">
        <div className="dpx-shell">
          <div className="dpx-ins-top">
            <div>
              <h2 id="dpx-ins-title" aria-label="Detail+ Insurance">Detail<sup className="dpx-plus">+</sup>{" "}<br /><em>Insurance.</em></h2>
              <p>Life happens between visits. If the mess is part of what your plan covers, we take care of it on your next visit. No add-on charge, no new quote, same flat price.</p>
            </div>
            <figure className="dpx-ins-photo">
              <Photo id="hq-interior-team-front-seats" fill sizes="(min-width: 900px) 40vw, 92vw" />
            </figure>
          </div>
          <div className="dpx-ins-cases">
            {[
              ["Coffee on the seat", "Covered when seat and upholstery cleaning is in your plan."],
              ["A muddy week", "Covered by the wash, wheels and floor mats in every Maintenance plan."],
              ["Dog hair everywhere", "Covered when pet hair removal is in your plan."],
            ].map(([what, how]) => (
              <div key={what} className="dpx-ins-case">
                <strong>{what}</strong>
                <span>{how}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="dpx-perks" data-header-tone="ink" aria-label="Also included">
        <div className="dpx-shell dpx-perks-grid">
          {detailPlusBenefits.filter((benefit) => benefit.title !== "Detail+ Insurance").map((benefit) => (
            <div key={benefit.title} className="dpx-perk">
              <strong>{benefit.title}</strong>
              <p>{benefit.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="dpx-faq" data-header-tone="ink">
        <div className="dpx-shell dpx-faq-grid">
          <div>
            <h2>Questions</h2>
            <p>Want one visit first? <Link href="/book">Book a Maintenance Detail →</Link></p>
          </div>
          <FaqList faqs={detailPlusFaqs} />
        </div>
      </section>

      <JsonLd data={[serviceSchema({ name: "Detail+ recurring detailing membership", description: "Recurring mobile car detailing on a set schedule for one flat rate per visit.", path: "/detailplus", lowPrice: detailPlusMinimum }), faqSchema(detailPlusFaqs)]} />
    </div>
  );
}
