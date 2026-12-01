/**
 * Detailing Decatur — the unlisted page we send to businesses we'd like to film.
 *
 * Link: /detailing-decatur?for=<venue>
 *   ?for=takumi              → "Takumi"
 *   ?for=brick-store-pub     → "Brick Store Pub"
 *   ?for=Leon's Full Service → "Leon's Full Service"  (typed with capitals = kept exactly)
 */

export type Episode = {
  number: number;
  venue: string;
  /** Instagram reel ID: the part after /reel/ in the URL. */
  reelId: string;
  blurb: string;
  /** Optional self-hosted cut (e.g. "/videos/detailing-decatur/ep6.mp4"). Plays on the page instead of linking out. */
  video?: string;
  /** Still shown before the video plays, and as the cover when there's no video. */
  poster: string;
};

/** Newest first. Add each new episode to the top. */
export const episodes: Episode[] = [
  {
    number: 6,
    venue: "Takumi",
    reelId: "DgK4k1bRLT6",
    blurb: "We sat down with Yuen Cushing to hear what inspired Takumi and how they bring their fish in straight from Japan.",
    poster: "/images/detailing-decatur/dd-bts-interview-1.webp",
  },
];

/**
 * Hero media. Drop a muted, looping clip in /public/videos/detailing-decatur/
 * and set `video`; until then the photo shows.
 */
export const hero: { video?: string; poster: string } = {
  // 12s cut from the Churchill Grounds episode (walk-in, stage, interview).
  video: "/videos/detailing-decatur/hero-loop.mp4",
  poster: "/images/detailing-decatur/dd-hero-poster.webp",
};

/** Proper spellings for lowercase slugs whose title-cased version would be wrong. */
export const venueNames: Record<string, string> = {
  takumi: "Takumi",
};

export const contact = {
  name: "Skylar",
  email: "skylar@everydetail.co",
  instagram: "@everydetail.atl",
  /** Opens a DM to us in the Instagram app (or web). */
  dm: "https://ig.me/m/everydetail.atl",
};

/**
 * Turns the ?for= value into a display name. Accepts dashed slugs, spaces,
 * underscores, apostrophes, & and periods. Returns null for anything else.
 */
export function venueFromSlug(raw: string | string[] | undefined): string | null {
  const input = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  const value = input.replace(/[_+]/g, " ").replace(/\s+/g, " ").trim();
  if (!value || value.length > 60 || !/^[\p{L}\p{N}][\p{L}\p{N} '’&.,-]*$/u.test(value)) return null;

  const key = value.toLowerCase();
  if (venueNames[key]) return venueNames[key];

  // Typed with capitals ("Leon's Full Service") → keep exactly as written.
  if (/[A-Z]/.test(value)) return value;

  // Lowercase slug ("brick-store-pub") → "Brick Store Pub".
  return value
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}
