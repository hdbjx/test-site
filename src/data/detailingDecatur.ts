/**
 * Detailing Decatur — the unlisted page we send to businesses we'd like to film.
 * Link: /detailing-decatur?for=<venue-slug>  (e.g. ?for=takumi → "Hey Takumi team")
 */

export type Episode = {
  number: number;
  venue: string;
  /** Instagram reel ID: the part after /reel/ in the URL. */
  reelId: string;
  blurb: string;
};

/** Newest first. Add each new episode to the top. */
export const episodes: Episode[] = [
  {
    number: 6,
    venue: "Takumi",
    reelId: "DgK4k1bRLT6",
    blurb: "We sat down with Yuen Cushing to hear what inspired Takumi and how they bring their fish in straight from Japan.",
  },
];

/** Proper spellings for venue slugs whose title-cased version would be wrong. */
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

/** "my-cafe" → "My Cafe". Returns null for anything that isn't a plain slug. */
export function venueFromSlug(raw: string | string[] | undefined): string | null {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase();
  if (!value || value.length > 48 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) return null;
  return venueNames[value] ?? value.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join(" ");
}
