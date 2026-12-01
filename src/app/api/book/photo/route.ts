import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { enforceRateLimits, ipLimit } from "@/lib/public-security";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { BOOKING_PHOTO_BUCKET, BOOKING_PHOTO_PREFIX } from "@/lib/booking-photos";

/**
 * Maintenance bookings need a photo of the interior so the crew can confirm the
 * car is in maintenance shape. The photo goes to the private job-media bucket;
 * /api/book attaches it to the job when the booking is made.
 */
const MAX_BYTES = 12 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heic" };

function looksLikeImage(bytes: Uint8Array) {
  const head = Array.from(bytes.slice(0, 12));
  const ascii = String.fromCharCode(...head);
  return (
    (head[0] === 0xff && head[1] === 0xd8) || // JPEG
    (head[0] === 0x89 && ascii.slice(1, 4) === "PNG") ||
    (ascii.slice(0, 4) === "RIFF" && ascii.slice(8, 12) === "WEBP") ||
    ascii.slice(4, 8) === "ftyp" // HEIC/HEIF
  );
}

export async function POST(req: Request) {
  const limited = await enforceRateLimits(req, [ipLimit(req, "booking_photo_ip", 900, 12)]);
  if (limited) return limited;

  let file: File | null = null;
  try {
    const form = await req.formData();
    const value = form.get("photo");
    file = value instanceof File ? value : null;
  } catch {
    return NextResponse.json({ ok: false, error: "That upload didn't come through. Try again." }, { status: 400 });
  }

  if (!file || file.size === 0) return NextResponse.json({ ok: false, error: "Choose a photo to upload." }, { status: 422 });
  if (file.size > MAX_BYTES) return NextResponse.json({ ok: false, error: "That photo is too large. Try one under 12 MB." }, { status: 413 });
  const ext = TYPES[file.type] ?? (/\.(heic|heif)$/i.test(file.name) ? "heic" : null);
  if (!ext) return NextResponse.json({ ok: false, error: "Upload a JPG, PNG, WEBP or HEIC photo." }, { status: 415 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!looksLikeImage(bytes)) return NextResponse.json({ ok: false, error: "That file doesn't look like a photo." }, { status: 415 });

  const path = `${BOOKING_PHOTO_PREFIX}${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${ext}`;
  const { error } = await supabaseAdmin().storage.from(BOOKING_PHOTO_BUCKET).upload(path, bytes, {
    contentType: file.type || "image/heic",
    upsert: false,
  });
  if (error) {
    console.error("[book/photo] upload failed", error);
    return NextResponse.json({ ok: false, error: "We couldn't save that photo. Try again." }, { status: 502 });
  }

  return NextResponse.json({ ok: true, path });
}
