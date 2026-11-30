import { NextResponse } from "next/server";

/**
 * Short link printed in the gift card sticker QR: everydetail.co/G/7K3F9Q2MA1B0.
 * Kept uppercase on purpose so the QR can use alphanumeric mode, which keeps the code
 * small enough for a sticker in the corner of the card. Sends people to /gift/ED-XXXX-XXXX-XXXX.
 */
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const hex = decodeURIComponent(code).toUpperCase().replace(/^ED/, "").replace(/[^0-9A-F]/g, "");
  const target = hex.length === 12 ? `/gift/ED-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8)}` : "/gift-cards";
  return NextResponse.redirect(new URL(target, request.url), 308);
}
