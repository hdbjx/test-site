"use client";

import { useMemo, useState } from "react";
import type { PostMeta } from "@/lib/blog";
import { PostCard } from "./PostCard";

/** Category filter + card grid for the Shine On index. */
export function BlogBrowser({ posts, startIndex = 2 }: { posts: PostMeta[]; startIndex?: number }) {
  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    posts.forEach((p) => counts.set(p.category, (counts.get(p.category) ?? 0) + 1));
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [posts]);
  const [active, setActive] = useState<string | null>(null);
  const shown = active ? posts.filter((p) => p.category === active) : posts;

  return (
    <>
      <div className="jr-filters" role="toolbar" aria-label="Filter articles by topic">
        <button type="button" aria-pressed={active === null} onClick={() => setActive(null)}>All <span>{posts.length}</span></button>
        {categories.map(([name, count]) => (
          <button type="button" key={name} aria-pressed={active === name} onClick={() => setActive(active === name ? null : name)}>
            {name} <span>{count}</span>
          </button>
        ))}
      </div>
      <div className="jr-grid">
        {shown.map((post) => (
          <PostCard key={post.slug} post={post} index={posts.indexOf(post) + startIndex} />
        ))}
      </div>
    </>
  );
}
