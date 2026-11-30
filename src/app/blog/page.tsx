import Image from "next/image";
import Link from "next/link";
import { CtaBand } from "@/components/CtaBand";
import { JsonLd } from "@/components/JsonLd";
import { BlogBrowser } from "@/components/journal/BlogBrowser";
import { XmasLights } from "@/components/christmas/XmasLights"; // CHRISTMAS
import { categoryTone } from "@/components/journal/PostCard";
import { formatDate, getAllPosts } from "@/lib/blog";
import { collectionSchema, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Shine On: Car Care Tips from Every Detail | Decatur, GA",
  description: "Straightforward car care advice from the Every Detail team: detailing, paint care, maintenance and keeping a vehicle clean in Atlanta.",
  path: "/blog",
  image: "hq-crew-shirt-detail",
});

export default function BlogIndex() {
  const posts = getAllPosts();
  const [lead, ...rest] = posts;

  return (
    <div className="jr">
      <section className="jr-mast" data-header-tone="light">
        <XmasLights edge="bottom" /> {/* CHRISTMAS */}
        <div className="jr-shell jr-mast-grid">
          <div>
            <p className="jr-eyebrow">Shine On <span>/ The Every Detail journal</span></p>
            <h1>Car care<br />worth knowing.</h1>
          </div>
          <div className="jr-mast-side">
            <p>Straight answers from the crew that details cars every week: what things cost, what to tip, and how to keep a clean car clean.</p>
            <dl>
              <div><dt>Articles</dt><dd>{posts.length}</dd></div>
              <div><dt>Avg. read</dt><dd>{Math.round(posts.reduce((s, p) => s + p.readingMinutes, 0) / Math.max(1, posts.length))} min</dd></div>
            </dl>
          </div>
        </div>
      </section>

      {lead && (
        <section className="jr-lead-wrap" data-header-tone="ink">
          <div className="jr-shell">
            <Link href={`/post/${lead.slug}`} className={`jr-lead jr-tone-${categoryTone(lead.category)}`}>
              <div className="jr-lead-cover">
                {lead.ownImage && lead.image ? (
                  <Image src={lead.image} alt={`Every Detail: ${lead.title}`} fill priority sizes="(max-width: 900px) 92vw, 55vw" />
                ) : (
                  <div className="jr-tile jr-tile-lg" aria-hidden="true">
                    <span className="jr-tile-cat">{lead.category}</span>
                    <strong className="jr-tile-text">{lead.tile ?? lead.title}</strong>
                    <span className="jr-tile-no">01</span>
                  </div>
                )}
              </div>
              <div className="jr-lead-body">
                <p className="jr-lead-tag"><span>Latest</span>{lead.category}</p>
                <h2>{lead.title}</h2>
                <p className="jr-lead-deck">{lead.description}</p>
                <p className="jr-lead-foot"><time dateTime={lead.date}>{formatDate(lead.date)}</time><span>{lead.readingMinutes} min read</span><b>Read it <span aria-hidden="true">↗</span></b></p>
              </div>
            </Link>
          </div>
        </section>
      )}

      <section className="jr-index" data-header-tone="ink">
        <div className="jr-shell">
          <div className="jr-index-head">
            <h2>More from the driveway</h2>
            <p>Short, practical reads based on the questions clients ask us most.</p>
          </div>
          <BlogBrowser posts={rest} />
        </div>
      </section>

      <CtaBand location="blog_index" title="Want us to handle it instead?" body="Choose your vehicle and service to see pricing and available appointments." />
      <JsonLd data={collectionSchema({ name: "Shine On by Every Detail", description: "Car care advice from the Every Detail crew.", path: "/blog", items: posts.map((post) => ({ name: post.title, path: `/post/${post.slug}` })) })} />
    </div>
  );
}
