import { NextResponse } from "next/server";
import {
  isServiceId,
  isVehicleId,
  PRICING,
  services,
  vehicleIdFromSize,
  vehicleLabel,
  type ServiceId,
  type VehicleId,
} from "@/data/services";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ADDON_LABELS, ADDON_PRICES, PAINT_UPGRADES, isAddonId, isAddonIncludedInService, isPaintUpgradeId, type AddonId, type PaintUpgradeId } from "@/data/quoteExtras";
import { getSession, vehicleName, type GarageVehicle } from "@/lib/supabase/account";
import { sendBookingEmails } from "@/lib/email";
import { refreshMeetTimes } from "@/lib/meet-times";
import { upsertWebsiteContact } from "@/lib/website-contact";
import { enforceRateLimits, ipLimit, normalizedEmail, normalizedPhone, valueLimit, verifyTurnstile } from "@/lib/public-security";
import { ensureLiveCatalog } from "@/lib/live-catalog-server";
import { BOOKING_PHOTO_BUCKET, LAST_DETAILED, MAX_BOOKING_PHOTOS, isBookingPhotoPath, isLastDetailed } from "@/lib/booking-photos";

export const dynamic = "force-dynamic";

const str = (v: unknown, max = 500) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

const LEAD_SOURCES = {
  google: "Google",
  instagram: "Instagram",
  referral: "Friend / Referral",
  van_trailer: "Saw our van / trailer",
  local_event: "Local event",
  previous_customer: "Previous customer",
  other: "Other",
} as const;

type LeadSource = keyof typeof LEAD_SOURCES;
const isLeadSource = (value: string): value is LeadSource => value in LEAD_SOURCES;

type RawBookingItem = {
  vehicle?: unknown;
  service?: unknown;
  vehicleId?: unknown;
  addons?: unknown;
  paint?: unknown;
  /** What the customer typed for a car that isn't saved on an account. */
  year?: unknown;
  make?: unknown;
  model?: unknown;
};

type BookingLine = {
  vehicle: VehicleId;
  service: ServiceId;
  vehicleId: string | null;
  vehicleLabel: string;
  vehicleSize: string;
  serviceName: string;
  price: number;
  minutes: number;
  crew: number;
  addons: AddonId[];
  paint: PaintUpgradeId[];
  typed: { year: number | null; make: string; model: string } | null;
};

function rawItems(body: Record<string, unknown>): RawBookingItem[] {
  if (Array.isArray(body.vehicles)) {
    return body.vehicles.slice(0, 2).map((item) =>
      item && typeof item === "object" ? (item as RawBookingItem) : {},
    );
  }
  return [{ vehicle: body.vehicle, service: body.service, vehicleId: body.vehicleId }];
}

function savedVehicleLabel(vehicle: GarageVehicle, size: VehicleId) {
  const name = vehicleName(vehicle);
  return name ? `${name} (${vehicleLabel(size)})` : vehicleLabel(size);
}

/** POST /api/book - creates one appointment containing one or two vehicle/service lines. */
export async function POST(req: Request) {
  await ensureLiveCatalog();
  let body: Record<string, unknown>;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  // Hidden field used by the real booking form. Bots that fill every field are
  // acknowledged without creating a job or sending email.
  if (typeof body.ed_trap === "string" && body.ed_trap.trim()) {
    console.warn("[book] honeypot filled; request ignored");
    return NextResponse.json({ ok: true });
  }

  const preEmail = normalizedEmail(body.email);
  const prePhone = normalizedPhone(body.phone);
  const rateRules = [
    ipLimit(req, "book_ip", 900, 6),
    preEmail ? valueLimit("book_email", preEmail, 3600, 4) : null,
    prePhone ? valueLimit("book_phone", prePhone, 3600, 4) : null,
  ].filter(Boolean) as Parameters<typeof enforceRateLimits>[1];
  const limited = await enforceRateLimits(req, rateRules);
  if (limited) return limited;

  const turnstile = await verifyTurnstile(req, body.turnstileToken, "booking");
  if (!turnstile.ok) {
    return NextResponse.json({ ok: false, error: "Please retry the verification before booking." }, { status: 403 });
  }

  const start = str(body.start);
  const address = str(body.address);
  const notes = str(body.notes, 2000);
  const leadSource = str(body.leadSource, 40);
  const leadSourceDetail = str(body.leadSourceDetail, 200);
  const giftCardCode = str(body.giftCardCode, 64).toUpperCase();
  const requested = rawItems(body);
  const photoPaths = (Array.isArray(body.photoPaths) ? body.photoPaths : []).filter(isBookingPhotoPath).slice(0, MAX_BOOKING_PHOTOS);
  const lastDetailed = isLastDetailed(body.lastDetailed) ? body.lastDetailed : null;

  if (!start || Number.isNaN(Date.parse(start)) || requested.length < 1 || requested.length > 2) {
    return NextResponse.json({ ok: false, error: "Pick your vehicle, service and time." }, { status: 422 });
  }

  if (!isLeadSource(leadSource)) {
    return NextResponse.json({ ok: false, error: "Tell us how you heard about Every Detail.", field: "leadSource" }, { status: 422 });
  }

  if (!address) {
    return NextResponse.json({ ok: false, error: "Add the full service address.", field: "address" }, { status: 422 });
  }
  if (!/\d/.test(address) || !/\b(?:GA|Georgia)\b/i.test(address) || !/\b\d{5}(?:-\d{4})?\b/.test(address)) {
    return NextResponse.json(
      { ok: false, error: "Enter the full address, including street, city, state and ZIP code.", field: "address" },
      { status: 422 },
    );
  }

  const session = await getSession();
  let clientId: string | null = null;
  let name = str(body.name, 120);
  let phone = str(body.phone, 40);
  let email = str(body.email, 200);

  if (session.state === "customer") {
    clientId = session.account.client_id;
    name ||= session.account.full_name;
    phone ||= session.account.phone ?? "";
    email ||= session.email;
  }

  if (!name) {
    return NextResponse.json({ ok: false, error: "Add your name.", field: "name" }, { status: 422 });
  }
  let phoneDigits = phone.replace(/\D/g, "");
  if (phoneDigits.length === 11 && phoneDigits.startsWith("1")) phoneDigits = phoneDigits.slice(1);
  if (phoneDigits.length !== 10) {
    return NextResponse.json({ ok: false, error: "Enter a 10-digit phone number.", field: "phone" }, { status: 422 });
  }
  phone = phoneDigits;
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Enter a valid email for your booking confirmation.", field: "email" }, { status: 422 });
  }

  let selectedGiftCard: { id: string; code: string; balance_cents: number; recipient_name: string | null } | null = null;
  if (giftCardCode) {
    const { data: giftCard, error: giftCardError } = await supabaseAdmin()
      .from("gift_cards")
      .select("id, code, balance_cents, recipient_name, status, expires_at")
      .eq("code", giftCardCode)
      .maybeSingle();

    if (giftCardError) {
      console.error("[book] gift card validation", giftCardError);
      return NextResponse.json({ ok: false, error: "We couldn't verify that gift card. Remove it or try again." }, { status: 502 });
    }

    if (!giftCard || giftCard.status !== "active" || Number(giftCard.balance_cents || 0) <= 0 || (giftCard.expires_at && new Date(giftCard.expires_at).getTime() <= Date.now())) {
      return NextResponse.json({ ok: false, error: "That gift card is no longer available. Remove it or enter another code." }, { status: 422 });
    }

    selectedGiftCard = {
      id: giftCard.id,
      code: giftCard.code,
      balance_cents: Number(giftCard.balance_cents),
      recipient_name: giftCard.recipient_name || null,
    };
  }

  const lines: BookingLine[] = [];
  const usedSavedIds = new Set<string>();

  for (let index = 0; index < requested.length; index += 1) {
    const item = requested[index];
    const service = str(item.service);
    let vehicle = str(item.vehicle);
    const savedVehicleId = str(item.vehicleId, 80) || null;
    let addons = Array.isArray(item.addons) ? item.addons.filter(isAddonId).slice(0, 8) : [];
    const paint = Array.isArray(item.paint) ? item.paint.filter(isPaintUpgradeId).slice(0, 1) : [];
    let label = "";
    const typedYear = Number(str(item.year, 4));
    const typedMake = str(item.make, 40);
    const typedModel = str(item.model, 60);
    const typed = !savedVehicleId && (typedMake || typedModel)
      ? { year: Number.isInteger(typedYear) && typedYear > 1950 && typedYear < 2100 ? typedYear : null, make: typedMake, model: typedModel }
      : null;

    if (!isServiceId(service)) {
      return NextResponse.json({ ok: false, error: `Choose a service for vehicle ${index + 1}.`, field: "vehicle" }, { status: 422 });
    }

    // Never charge separately for an add-on already included in the selected package.
    addons = addons.filter((addon) => !isAddonIncludedInService(service, addon));

    if (savedVehicleId) {
      if (session.state !== "customer") {
        return NextResponse.json({ ok: false, error: "Sign in again to use a saved vehicle." }, { status: 401 });
      }
      if (usedSavedIds.has(savedVehicleId)) {
        return NextResponse.json({ ok: false, error: "Choose each saved vehicle only once." }, { status: 422 });
      }
      const saved = session.garage.find((garageVehicle) => garageVehicle.id === savedVehicleId);
      if (!saved) {
        return NextResponse.json({ ok: false, error: "One of those vehicles isn't on your account." }, { status: 422 });
      }
      const savedSize = vehicleIdFromSize(saved.vehicle_size);
      if (!savedSize) {
        return NextResponse.json({ ok: false, error: `${vehicleName(saved)} needs a vehicle size before it can be booked online.` }, { status: 422 });
      }
      usedSavedIds.add(savedVehicleId);
      vehicle = savedSize;
      label = savedVehicleLabel(saved, savedSize);
    }

    if (!isVehicleId(vehicle)) {
      return NextResponse.json({ ok: false, error: `Choose a size for vehicle ${index + 1}.`, field: "vehicle" }, { status: 422 });
    }

    const pricing = PRICING[vehicle][service];
    const serviceInfo = services[service];
    const addonPrice = addons.reduce((sum, id) => sum + (ADDON_PRICES[id] ?? 0), 0);
    const paintPrice = paint.reduce((sum, id) => sum + PAINT_UPGRADES[id].prices[vehicle], 0);
    lines.push({
      vehicle,
      service,
      vehicleId: savedVehicleId,
      vehicleLabel: label || vehicleLabel(vehicle),
      vehicleSize: vehicleLabel(vehicle),
      serviceName: serviceInfo.name,
      price: pricing.price + addonPrice + paintPrice,
      minutes: pricing.minutes,
      crew: serviceInfo.crew,
      addons,
      paint,
      typed,
    });
  }

  if (!clientId) {
    try {
      clientId = await upsertWebsiteContact({ name, phone, email, address, source: "Website Booking" });
    } catch (contactError) {
      console.error("[book] contact", contactError);
      return NextResponse.json({ ok: false, error: "We couldn't save your contact information. Please try again." }, { status: 502 });
    }
  }

  // A car the customer typed in becomes a real vehicle on their profile, so the
  // job, Van HQ and the Team app show it instead of only a note.
  if (clientId) {
    for (const line of lines) {
      if (!line.typed) continue;
      const name = [line.typed.year, line.typed.make, line.typed.model].filter(Boolean).join(" ");
      line.vehicleLabel = name || line.vehicleLabel;
      try {
        line.vehicleId = await linkTypedVehicle(clientId, line.typed, line.vehicleSize);
      } catch (vehicleError) {
        console.error("[book] typed vehicle", vehicleError);
      }
    }
  }

  const totalPrice = lines.reduce((sum, line) => sum + line.price, 0);
  const minutes = Math.max(...lines.map((line) => line.minutes));
  // Maintenance is for cars already in good shape: a photo of the interior is required.
  if (lines.some((line) => line.service === "maintenance") && photoPaths.length === 0) {
    return NextResponse.json({ ok: false, error: "Add a photo of the interior to book a Maintenance Detail, or switch to Premium.", field: "photo" }, { status: 422 });
  }
  const photoUrls: string[] = [];
  for (const path of photoPaths) {
    const signed = await supabaseAdmin().storage.from(BOOKING_PHOTO_BUCKET).createSignedUrl(path, 60 * 60 * 24 * 365);
    if (signed.data?.signedUrl) photoUrls.push(signed.data.signedUrl);
    else console.error("[book] photo sign", signed.error);
  }

  const baseCrew = Math.max(...lines.map((line) => line.crew));
  const crew = baseCrew + Math.max(0, lines.length - 1);
  const appointmentService = lines.length === 1 ? lines[0].serviceName : `${lines.length}-vehicle appointment`;
  const appointmentVehicle = lines.length === 1 ? lines[0].vehicleLabel : `${lines.length} vehicles`;
  const selectedExtras = lines.flatMap((line, index) => {
    const names = [
      ...line.addons.map((id) => ADDON_LABELS[id]),
      ...line.paint.map((id) => PAINT_UPGRADES[id].name),
    ];
    return names.length ? [`Vehicle ${index + 1} selected extras: ${names.join(", ")}`] : [];
  });
  const variablePricing = lines.flatMap((line) => line.addons.filter((id) => ADDON_PRICES[id] === null).map((id) => ADDON_LABELS[id]));
  const hasPaintWork = lines.some((line) => line.paint.length > 0);
  const operationalNotes = [
    notes,
    ...selectedExtras,
    variablePricing.length ? `Price to confirm before service: ${[...new Set(variablePricing)].join(", ")}` : "",
    hasPaintWork ? "Paint correction/coating selected from website quote. Confirm separate paint-production scheduling with client." : "",
    selectedGiftCard ? `Gift card selected at booking: •••• ${selectedGiftCard.code.slice(-4)}. Apply at checkout, not at booking.` : "",
    lastDetailed ? `Last detailed: ${LAST_DETAILED[lastDetailed]}` : "",
    photoUrls.length ? `Customer interior photo${photoUrls.length > 1 ? "s" : ""}: ${photoUrls.join(" ")}` : "",
  ].filter(Boolean).join(" | ");

  const { data, error } = await supabaseAdmin().rpc("book_multi_vehicle_job", {
    p_client_id: clientId,
    p_customer_name: name,
    p_phone: phone,
    p_email: email,
    p_address: address,
    p_start: new Date(start).toISOString(),
    p_lines: lines.map((line) => ({
      vehicle_id: line.vehicleId,
      vehicle_label: line.vehicleLabel,
      vehicle_size: line.vehicleSize,
      service_name: line.serviceName,
      price: line.price,
      minutes: line.minutes,
      crew: line.crew,
    })),
    p_notes: operationalNotes || null,
    p_source: "website",
  });

  if (error) {
    if (error.message.includes("slot_unavailable")) {
      return NextResponse.json({ ok: false, error: "That time was just taken. Pick another.", code: "slot_taken" }, { status: 409 });
    }
    console.error("[book]", error);
    return NextResponse.json({ ok: false, error: "We couldn't book that. Please call or text us." }, { status: 500 });
  }

  if (typeof data !== "string" || !data) {
    console.error("[book] booking RPC returned no job id", data);
    return NextResponse.json({ ok: false, error: "We couldn't verify that your booking was created. Please try again or call/text us." }, { status: 500 });
  }

  if (selectedGiftCard) {
    const { error: giftIntentError } = await supabaseAdmin()
      .from("job_gift_card_intents")
      .upsert({
        job_id: data,
        gift_card_id: selectedGiftCard.id,
        balance_cents_at_booking: selectedGiftCard.balance_cents,
        source: "website_booking",
      }, { onConflict: "job_id" });

    if (giftIntentError) {
      console.error("[book] gift card intent", giftIntentError);
      await supabaseAdmin().from("jobs").delete().eq("id", data);
      return NextResponse.json({ ok: false, error: "We couldn't attach that gift card to the booking. Please try again." }, { status: 500 });
    }
  }

  // Persist each purchased add-on against the vehicle line so the Team app
  // and Van HQ receive structured required work, not just human-readable notes.
  const { data: createdVehicleLines, error: vehicleLinesError } = await supabaseAdmin()
    .from("job_vehicles")
    .select("id, sort_order, created_at")
    .eq("job_id", data)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (vehicleLinesError || !createdVehicleLines || createdVehicleLines.length !== lines.length) {
    console.error("[book] structured add-ons: could not resolve vehicle lines", vehicleLinesError, createdVehicleLines);
    await supabaseAdmin().from("jobs").delete().eq("id", data);
    return NextResponse.json({ ok: false, error: "We couldn't finish creating that booking. Please try again." }, { status: 500 });
  }

  const addonRows = lines.flatMap((line, index) =>
    line.addons.map((addon) => ({
      job_id: data,
      job_vehicle_id: createdVehicleLines[index].id,
      addon_key: addon.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, ""),
      addon_name: ADDON_LABELS[addon],
      price: ADDON_PRICES[addon] ?? 0,
      status: "required",
    })),
  );

  if (addonRows.length > 0) {
    const { error: addonError } = await supabaseAdmin()
      .from("job_vehicle_addons")
      .insert(addonRows);

    if (addonError) {
      console.error("[book] structured add-ons", addonError);
      // Do not leave behind a confirmed appointment whose required work is
      // missing from the operations apps. jobs cascades to its vehicle lines.
      await supabaseAdmin().from("jobs").delete().eq("id", data);
      return NextResponse.json({ ok: false, error: "We couldn't finish adding the selected services. Please try again." }, { status: 500 });
    }
  }

  // Attribution is intentionally stored after the existing booking RPC so the
  // Team iOS app and every other booking client can keep using that RPC without
  // sending these website-only fields. The columns are nullable/backward-compatible.
  const attribution = await supabaseAdmin()
    .from("jobs")
    .update({ lead_source: leadSource, lead_source_detail: leadSourceDetail || null })
    .eq("id", data);
  if (attribution.error) console.error("[book] attribution", attribution.error);

  // Meet at van from the real drive to this address. Never blocks the booking:
  // if Google is slow, the 15-minute job fills it in.
  await refreshMeetTimes([data], 1).catch((meetError) => console.error("[book] meet time", meetError));

  // A confirmed website booking closes any open CRM opportunity for the same
  // person. Booking remains valid even if CRM cleanup fails.
  const crmMatch = await supabaseAdmin().rpc("crm_mark_booked_by_identity", {
    p_phone: phone,
    p_email: email,
    p_actor: "Website booking",
  });
  if (crmMatch.error) console.error("[book] CRM match", crmMatch.error);

  // Await delivery before returning so serverless runtimes cannot terminate the
  // confirmation send after the HTTP response. Email failure never rolls back a
  // valid appointment, but it is surfaced for logs/observability.
  const emailResult = await sendBookingEmails({
    name,
    email,
    phone,
    address,
    service: appointmentService,
    vehicle: appointmentVehicle,
    start: new Date(start).toISOString(),
    price: totalPrice,
    notes: operationalNotes,
    leadSource: LEAD_SOURCES[leadSource],
    leadSourceDetail: leadSourceDetail || undefined,
    lines: lines.map((line) => ({ vehicle: line.vehicleLabel, service: line.serviceName, price: line.price })),
  }).catch((emailError) => {
    console.error("[book] email", emailError);
    return { customerSent: false, internalSent: false };
  });

  if (process.env.LEAD_WEBHOOK_URL) {
    fetch(process.env.LEAD_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        type: "booking_confirmed",
        jobId: data,
        submittedAt: new Date().toISOString(),
        name,
        phone,
        email,
        address,
        notes: operationalNotes,
        leadSource,
        leadSourceLabel: LEAD_SOURCES[leadSource],
        leadSourceDetail: leadSourceDetail || null,
        service: appointmentService,
        vehicle: appointmentVehicle,
        vehicles: lines.map((line) => ({ vehicle: line.vehicleLabel, service: line.serviceName, price: line.price })),
        start,
        price: totalPrice,
        ...(process.env.LEAD_WEBHOOK_SECRET ? { secret: process.env.LEAD_WEBHOOK_SECRET } : {}),
      }),
    }).catch((webhookError) => console.error("[book] webhook", webhookError));
  }

  return NextResponse.json({
    ok: true,
    jobId: data,
    price: totalPrice,
    minutes,
    service: appointmentService,
    vehicle: appointmentVehicle,
    vehicleCount: lines.length,
    vehicles: lines.map((line) => ({ vehicle: line.vehicleLabel, service: line.serviceName, price: line.price })),
    start,
    confirmationEmailSent: emailResult.customerSent,
    giftCardSelected: selectedGiftCard ? { codeLast4: selectedGiftCard.code.slice(-4), balanceCents: selectedGiftCard.balance_cents } : null,
  });
}

/** Finds this client's matching car or adds it. Returns the vehicle id. */
async function linkTypedVehicle(clientId: string, typed: { year: number | null; make: string; model: string }, size: string) {
  const db = supabaseAdmin();
  const norm = (value: unknown) => String(value ?? "").trim().toLowerCase();
  const { data: existing, error } = await db
    .from("vehicles")
    .select("id, year, make, model")
    .eq("client_id", clientId);
  if (error) throw error;
  const match = (existing ?? []).find((v: { id: string; year: number | null; make: string | null; model: string | null }) =>
    norm(v.make) === norm(typed.make) && norm(v.model) === norm(typed.model) && (!typed.year || !v.year || Number(v.year) === typed.year));
  if (match) return match.id as string;

  const id = `web_${crypto.randomUUID().replace(/-/g, "")}`;
  const { error: insertError } = await db.from("vehicles").insert({
    id,
    client_id: clientId,
    year: typed.year,
    make: typed.make || null,
    model: typed.model || null,
    vehicle_size: size,
    is_primary: (existing ?? []).length === 0,
  });
  if (insertError) throw insertError;
  return id;
}
