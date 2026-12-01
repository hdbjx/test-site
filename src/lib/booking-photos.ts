/** Interior photos customers attach when booking a Maintenance Detail. */
export const BOOKING_PHOTO_PREFIX = "website-booking/";
export const BOOKING_PHOTO_BUCKET = "job-media";
export const MAX_BOOKING_PHOTOS = 3;

/** Only paths minted by /api/book/photo are accepted on a booking. */
export function isBookingPhotoPath(value: unknown): value is string {
  return typeof value === "string" && /^website-booking\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp|heic)$/.test(value);
}

export const LAST_DETAILED = {
  recent: "Within the last 2 months",
  months: "2–6 months ago",
  long: "6+ months ago, or never",
} as const;
export type LastDetailed = keyof typeof LAST_DETAILED;
export const isLastDetailed = (v: unknown): v is LastDetailed => typeof v === "string" && v in LAST_DETAILED;
