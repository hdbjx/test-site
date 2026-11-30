import Image from "next/image";
import Link from "next/link";
import type { PostMeta } from "@/lib/blog";

const shortDate = (iso: string) =>
  new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export function categoryTone(category: string) {
  const c = category.toLowerCase();
  if (c.includes("paint")) return "paint";
  if (c.includes("service")) return "services";
  return "care";
}

/** Blog card: the post's own photo if it has one, otherwise a type tile with its short answer. */
export function PostCard({ post, index, sizes = "(max-width: 700px) 92vw, (max-width: 1100px) 46vw, 30vw" }: { post: PostMeta; index?: number; sizes?: string }) {
  const tone = categoryTone(post.category);
  return (
    <Link href={`/post/${post.slug}`} className={`jr-card jr-tone-${tone}`}>
      <div className="jr-card-cover">
        {post.ownImage && post.image ? (
          <Image src={post.image} alt={`Every Detail article: ${post.title}`} fill sizes={sizes} />
        ) : (
          <div className="jr-tile" aria-hidden="true">
            <span className="jr-tile-cat">{post.category}</span>
            <strong className="jr-tile-text">{post.tile ?? post.title}</strong>
            {typeof index === "number" && <span className="jr-tile-no">{String(index).padStart(2, "0")}</span>}
          </div>
        )}
      </div>
      <div className="jr-card-body">
        <p className="jr-card-meta"><span>{post.category}</span><span>{post.readingMinutes} min read</span></p>
        <h3>{post.title}</h3>
        <p className="jr-card-deck">{post.description}</p>
        <p className="jr-card-foot"><time dateTime={post.date}>{shortDate(post.date)}</time><span className="jr-card-arrow" aria-hidden="true">↗</span></p>
      </div>
    </Link>
  );
}
