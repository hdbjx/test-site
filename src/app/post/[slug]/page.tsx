import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { JsonLd } from "@/components/JsonLd";
import { PostCta } from "@/components/PostCta";
import { PostCard, categoryTone } from "@/components/journal/PostCard";
import { PostToc } from "@/components/journal/PostToc";
import { ReadingProgress } from "@/components/journal/ReadingProgress";
import { formatDate, getAllPosts, getPost, relatedPosts } from "@/lib/blog";
import { articleSchema, breadcrumbSchema, pageMetadata } from "@/lib/seo";

type Params = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return getAllPosts().map((p) => ({ slug: p.slug })); }

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return pageMetadata({
    title: `${post.title} | Every Detail`,
    description: post.description,
    path: `/post/${slug}`,
    type: "article",
    image: post.image,
    publishedTime: post.date,
  });
}

export default async function PostPage({ params }: Params) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  const related = relatedPosts(slug, post.category);
  // Mid-article CTA goes before the second section heading, so it never splits a paragraph from its list.
  const h2s = [...post.html.matchAll(/<h2[\s>]/g)].map((m) => m.index ?? 0);
  const cutAt = h2s[1] ?? h2s[0] ?? -1;
  const first = cutAt > 0 ? post.html.slice(0, cutAt) : post.html;
  const second = cutAt > 0 ? post.html.slice(cutAt) : "";
  const path = `/post/${slug}`;
  const all = getAllPosts();

  return (
    <div className={`jr jr-post jr-tone-${categoryTone(post.category)}`}>
      <ReadingProgress />
      <article>
        <header className="jr-post-hero" data-header-tone="light">
          <div className="jr-shell jr-post-hero-inner">
            <Breadcrumbs items={[{ name: "Shine On", path: "/blog" }, { name: post.title, path }]} />
            <p className="jr-post-meta">
              <Link href="/blog" className="jr-post-back">← Shine On</Link>
              <span className="jr-pill">{post.category}</span>
              <time dateTime={post.date}>{formatDate(post.date)}</time>
              <span>{post.readingMinutes} min read</span>
            </p>
            <h1>{post.title}</h1>
            {post.description && <p className="jr-post-deck">{post.description}</p>}
            <p className="jr-byline"><span className="jr-byline-mark" aria-hidden="true">ED</span><span><strong>Every Detail crew</strong>Written from the cars we work on every week in Decatur.</span></p>
          </div>
        </header>

        {post.image && (
          <div className="jr-shell">
            <figure className="jr-post-cover"><Image src={post.image} alt={`Every Detail: ${post.title}`} fill priority sizes="(max-width: 1240px) 92vw, 1160px" /></figure>
          </div>
        )}

        <div className="jr-shell jr-post-layout" data-header-tone="ink">
          <div id="jr-article" className="jr-article">
            <div className="prose-ed jr-prose" dangerouslySetInnerHTML={{ __html: first }} />
            {second && <><PostCta cta={post.cta} /><div className="prose-ed jr-prose" dangerouslySetInnerHTML={{ __html: second }} /></>}
            {!second && <PostCta cta={post.cta} />}
            <footer className="jr-article-end">
              <span className="jr-byline-mark" aria-hidden="true">ED</span>
              <p><strong>Have a question we didn&apos;t answer?</strong> Ask the chat in the corner, or text us. We&apos;ll tell you straight, even if the answer is that you don&apos;t need a detail yet.</p>
            </footer>
          </div>
          <aside className="jr-post-aside">
            <div className="jr-post-aside-sticky">
              <PostToc headings={post.headings} />
              <PostCta cta={post.cta} variant="side" />
            </div>
          </aside>
        </div>
      </article>

      {related.length > 0 && (
        <section className="jr-related" data-header-tone="ink">
          <div className="jr-shell">
            <div className="jr-index-head"><h2>Keep reading</h2><Link href="/blog" className="jr-all-link">All articles <span aria-hidden="true">↗</span></Link></div>
            <div className="jr-grid">{related.map((p) => <PostCard key={p.slug} post={p} index={all.findIndex((a) => a.slug === p.slug) + 1} />)}</div>
          </div>
        </section>
      )}

      <JsonLd data={[
        articleSchema({ title: post.title, description: post.description, path, date: post.date, image: post.image }),
        breadcrumbSchema([{ name: "Shine On", path: "/blog" }, { name: post.title, path }]),
      ]} />
    </div>
  );
}
