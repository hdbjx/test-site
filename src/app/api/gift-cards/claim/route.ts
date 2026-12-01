import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { enforceRateLimits, ipLimit, valueLimit } from "@/lib/public-security";

/**
 * Add a gift card to the signed-in customer's account by its code (typed, pasted, or a
 * sticker QR link). The website's server writes gift_cards.claimed_by_client_id directly,
 * so no new database function is needed; the account page already lists claimed cards.
 *
 * A card can only belong to one account. Unsold (inactive) and void cards can't be added.
 */

/** Pull ED-XXXX-XXXX-XXXX out of anything: the code with or without dashes, or a /gift/ or /G/ link. */
function parseCode(raw: unknown): string | null {
  const text = String(raw ?? "").toUpperCase();
  const match = text.match(/ED[-\s]?([0-9A-F]{4})[-\s]?([0-9A-F]{4})[-\s]?([0-9A-F]{4})/) ?? text.match(/\/G\/([0-9A-F]{4})([0-9A-F]{4})([0-9A-F]{4})\b/);
  return match ? `ED-${match[1]}-${match[2]}-${match[3]}` : null;
}

const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("Sign in to add a gift card.", 401);
  if (!user.email_confirmed_at) return fail("Confirm your email first, then add the card.", 403);

  const limited = await enforceRateLimits(req, [
    ipLimit(req, "gift_claim_ip", 900, 12),
    valueLimit("gift_claim_user", user.id, 3600, 15),
  ].filter(Boolean) as Parameters<typeof enforceRateLimits>[1]);
  if (limited) return limited;

  let body: { code?: unknown } = {};
  try { body = await req.json(); } catch {}
  const code = parseCode(body.code);
  if (!code) return fail("That doesn't look like a gift card code. It starts with ED- and has 12 letters and numbers.", 422);

  // Same call the account page makes: links (or creates) this customer's client record.
  const ensured = await supabase.rpc("ensure_my_client", { p_full_name: null, p_phone: null });
  if (ensured.error) {
    if (ensured.error.message.includes("staff_account")) return fail("Team accounts can't hold gift cards.", 403);
    console.error("[gift-claim] ensure_my_client", ensured.error);
    return fail("We couldn't load your account. Try again.", 500);
  }
  const clientId = String(ensured.data || "");
  if (!clientId) return fail("We couldn't load your account. Try again.", 500);

  const admin = supabaseAdmin();
  const { data: card, error } = await admin
    .from("gift_cards")
    .select("id,code,status,balance_cents,claimed_by_client_id,expires_at")
    .eq("code", code)
    .maybeSingle();
  if (error) {
    console.error("[gift-claim] lookup", error);
    return fail("We couldn't check that card. Try again.", 500);
  }

  const notFound = "We can't find that card. Check the code, or text us a photo of it.";
  if (!card || card.status === "void") return fail(notFound, 404);
  if (card.status === "inactive") return fail("That card hasn't been activated yet. Cards go live when they're sold.", 409);
  if (card.expires_at && new Date(card.expires_at).getTime() <= Date.now()) return fail("That card has expired.", 409);
  if (card.claimed_by_client_id === clientId) return NextResponse.json({ ok: true, already: true, code: card.code, balanceCents: card.balance_cents });
  // Don't confirm the card exists to someone who doesn't own it.
  if (card.claimed_by_client_id) return fail("That card is already on another account. If it's yours, text us and we'll move it.", 409);

  // Only claim it if nobody beat us to it.
  const { data: claimed, error: claimError } = await admin
    .from("gift_cards")
    .update({ claimed_by_client_id: clientId, updated_at: new Date().toISOString() })
    .eq("id", card.id)
    .is("claimed_by_client_id", null)
    .select("code,balance_cents")
    .maybeSingle();
  if (claimError) {
    console.error("[gift-claim] update", claimError);
    return fail("We couldn't add that card. Try again.", 500);
  }
  if (!claimed) return fail("That card is already on another account. If it's yours, text us and we'll move it.", 409);

  return NextResponse.json({ ok: true, code: claimed.code, balanceCents: claimed.balance_cents });
}
