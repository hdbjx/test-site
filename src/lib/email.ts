import { teamEmailPhoto } from "@/data/team";
import { giftPromoEnds, giftPromoLive, GIFT_CARD_PROMO } from "@/data/giftCards";
import { xmasEmailPhoto } from "@/components/christmas/emailHats"; // CHRISTMAS
import { site } from "@/data/site";
import { emailOverride, liveReviewUrl, type EmailKind } from "@/lib/email-copy";

type EmailAttachment = {
  filename: string;
  content: string; // base64
};

type EmailMessage = {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
};

type BookingEmail = {
  name: string;
  email: string;
  phone: string;
  address: string;
  service: string;
  vehicle: string;
  start: string;
  price: number;
  notes?: string;
  leadSource?: string;
  leadSourceDetail?: string;
  lines?: Array<{ vehicle: string; service: string; price: number }>;
};

type LeadEmail = {
  type: string;
  fields: Record<string, string>;
};

const BRAND = {
  red: "#590d07",
  oxblood: "#590d07",
  coral: "#b8363d",
  cream: "#f3f1ec",
  beige: "#dbc7b3",
  black: "#111111",
  gray: "#666666",
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatAppointment(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function shell(content: string, preheader = "") {
  return `
<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width">
    <title>Every Detail</title>
    <style>
      @media only screen and (max-width: 620px) {
        .ed-wrap { padding-left: 18px !important; padding-right: 18px !important; }
        .ed-hero { font-size: 36px !important; }
        .ed-meta-label { width: 94px !important; }
        .ed-two-col { display:block !important; width:100% !important; padding-left:0 !important; padding-right:0 !important; }
        .ed-two-col + .ed-two-col { padding-top:10px !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background:${BRAND.cream};font-family:Arial,Helvetica,sans-serif;color:${BRAND.black};">
    <div style="display:none!important;visibility:hidden;mso-hide:all;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;color:transparent;">
      ${escapeHtml(preheader)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;
    </div>

    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:${BRAND.cream};">
      <tr>
        <td align="center" style="padding:24px 12px 34px;">
          <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:680px;">
            <tr>
              <td class="ed-wrap" style="padding:14px 4px 18px;border-bottom:1px solid rgba(17,17,17,.16);">
                <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                  <tr>
                    <td style="font-size:12px;line-height:1.2;letter-spacing:2.1px;font-weight:900;color:${BRAND.oxblood};">EVERY DETAIL</td>
                    <td align="right" style="font-size:10px;line-height:1.2;letter-spacing:1.3px;font-weight:700;color:${BRAND.gray};">DECATUR + ATLANTA</td>
                  </tr>
                </table>
              </td>
            </tr>

            <tr>
              <td class="ed-wrap" style="padding:36px 4px 28px;">
                ${content}
              </td>
            </tr>

            <tr>
              <td style="padding:0 4px;">
                <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:${BRAND.oxblood};">
                  <tr>
                    <td class="ed-wrap" style="padding:24px 26px;color:${BRAND.cream};">
                      <div style="font-size:11px;line-height:1.3;letter-spacing:1.6px;font-weight:900;">EVERY DETAIL</div>
                      <div style="margin-top:7px;font-size:12px;line-height:1.65;color:#efe7df;">Mobile detailing, brought to your driveway. Questions or changes? Reply directly to this email.</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;
}

function eyebrow(value: string) {
  return `<div style="font-size:10px;line-height:1.2;letter-spacing:1.9px;text-transform:uppercase;color:${BRAND.oxblood};font-weight:900;">${escapeHtml(value)}</div>`;
}

function headline(value: string) {
  return `<h1 class="ed-hero" style="margin:10px 0 14px;font-size:44px;line-height:.98;letter-spacing:-1.8px;color:${BRAND.black};font-weight:800;">${value}</h1>`;
}

function lede(value: string) {
  return `<p style="margin:0 0 26px;font-size:17px;line-height:1.65;color:#4f4c49;">${value}</p>`;
}

function detailRow(label: string, value: string) {
  return `
    <tr>
      <td class="ed-meta-label" style="padding:12px 0;border-bottom:1px solid rgba(17,17,17,.12);font-size:11px;line-height:1.35;letter-spacing:1px;text-transform:uppercase;color:${BRAND.gray};vertical-align:top;width:132px;font-weight:700;">
        ${escapeHtml(label)}
      </td>
      <td style="padding:12px 0;border-bottom:1px solid rgba(17,17,17,.12);font-size:14px;line-height:1.45;color:${BRAND.black};font-weight:800;vertical-align:top;">
        ${escapeHtml(value)}
      </td>
    </tr>
  `;
}

function detailPanel(rows: string, label = "The details") {
  return `
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 22px;background:#ebe6dd;border:1px solid rgba(17,17,17,.12);">
      <tr><td style="padding:18px 20px 6px;font-size:10px;line-height:1.2;letter-spacing:1.7px;text-transform:uppercase;color:${BRAND.oxblood};font-weight:900;">${escapeHtml(label)}</td></tr>
      <tr><td style="padding:0 20px 16px;"><table width="100%" cellpadding="0" cellspacing="0" role="presentation">${rows}</table></td></tr>
    </table>
  `;
}

function noteBlock(title: string, body: string) {
  return `
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:0;background:#ffffff;border:1px solid rgba(17,17,17,.14);">
      <tr><td style="padding:18px 20px;">
        <div style="font-size:11px;line-height:1.3;color:${BRAND.black};font-weight:900;">${escapeHtml(title)}</div>
        <div style="margin-top:6px;font-size:14px;line-height:1.65;color:${BRAND.gray};">${body}</div>
      </td></tr>
    </table>
  `;
}

/**
 * Holiday gift card deal callout for customer emails. Bold red card with the
 * offer, the end date and a button. Empty when the deal isn't live (Team HQ).
 */
function giftDealCallout(question = "Know someone who\u2019d want one?") {
  if (!giftPromoLive()) return "";
  const ends = giftPromoEnds();
  return `
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:22px 0 0;background:${BRAND.coral};border:2px solid ${BRAND.black};box-shadow:4px 4px 0 ${BRAND.black};">
      <tr><td style="padding:22px 22px 20px;">
        <div style="font-size:10px;line-height:1.2;letter-spacing:1.8px;text-transform:uppercase;color:#ffe3dc;font-weight:900;">Holiday deal${ends ? ` · ends ${escapeHtml(ends)}` : ""}</div>
        <div style="margin-top:9px;font-size:28px;line-height:1.02;letter-spacing:-.8px;color:#ffffff;font-weight:900;">Give $${GIFT_CARD_PROMO.every}, get $${GIFT_CARD_PROMO.reward} back.</div>
        <div style="margin-top:10px;font-size:14px;line-height:1.55;color:#fff4f0;">${escapeHtml(question)} For every $${GIFT_CARD_PROMO.every} in Every Detail gift cards you give someone else, $${GIFT_CARD_PROMO.reward} goes into your own rewards for your next detail.</div>
        <div style="margin-top:16px;"><a href="https://www.everydetail.co/gift-cards" style="display:inline-block;padding:12px 18px;background:${BRAND.cream};border:1px solid ${BRAND.black};color:${BRAND.black};text-decoration:none;font-size:13px;line-height:1.2;font-weight:900;">Give a gift card ↗</a></div>
      </td></tr>
    </table>
  `;
}

function appointmentTicket(input: { kicker: string; date: string; service: string; vehicle: string; address: string; total?: string }) {
  return `
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 24px;border-top:2px solid ${BRAND.black};border-bottom:1px solid rgba(17,17,17,.22);">
      <tr><td style="padding:16px 0 8px;font-size:10px;line-height:1.2;letter-spacing:1.7px;text-transform:uppercase;color:${BRAND.oxblood};font-weight:900;">${escapeHtml(input.kicker)}</td></tr>
      <tr><td style="padding:0 0 18px;font-size:27px;line-height:1.08;letter-spacing:-.7px;font-weight:900;color:${BRAND.black};">${escapeHtml(input.date)}</td></tr>
      <tr><td style="padding:0 0 15px;">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
          ${detailRow("Service", input.service)}
          ${detailRow("Vehicle", input.vehicle)}
          ${detailRow("Location", input.address)}
          ${input.total ? detailRow("Total", input.total) : ""}
        </table>
      </td></tr>
    </table>
  `;
}

function checklistRow(number: string, title: string, body: string) {
  return `
    <tr>
      <td width="42" valign="top" style="padding:16px 0;border-top:1px solid rgba(17,17,17,.16);font-size:11px;line-height:1.4;color:${BRAND.oxblood};font-weight:900;">${escapeHtml(number)}</td>
      <td valign="top" style="padding:16px 0;border-top:1px solid rgba(17,17,17,.16);">
        <div style="font-size:14px;line-height:1.35;color:${BRAND.black};font-weight:900;">${escapeHtml(title)}</div>
        <div style="margin-top:4px;font-size:13px;line-height:1.55;color:${BRAND.gray};">${body}</div>
      </td>
    </tr>
  `;
}

function actionButton(label: string, href: string, secondary = false) {
  const background = secondary ? BRAND.cream : BRAND.coral;
  const color = secondary ? BRAND.black : "#ffffff";
  return `<a href="${escapeHtml(href)}" style="display:block;padding:13px 16px;background:${background};border:1px solid ${BRAND.black};box-shadow:3px 3px 0 ${BRAND.black};color:${color};text-decoration:none;text-align:center;font-weight:900;">${escapeHtml(label)} ↗</a>`;
}

export function buildGiftCardRequestEmail(input: {
  purchaserName: string;
  recipientName: string;
  amount: number;
  reference: string;
  paymentMethod: "venmo" | "zelle";
  paymentTarget?: string;
  paymentUrl?: string;
  deliveryMode: "purchaser" | "recipient";
  /** Holiday bonus locked in on this order, in dollars. */
  reward?: number;
}) {
  const recipient = escapeHtml(input.recipientName);
  const reward = input.reward && input.reward > 0 ? formatMoney(input.reward) : "";
  const purchaserFirst = escapeHtml(input.purchaserName.trim().split(/\s+/)[0] || input.purchaserName || "there");
  const amount = formatMoney(input.amount);
  const methodLabel = input.paymentMethod === "venmo" ? "Venmo" : "Zelle";
  const target = input.paymentTarget ? escapeHtml(input.paymentTarget) : "Every Detail payment details";
  const deliveryCopy = input.deliveryMode === "recipient"
    ? "Once payment is confirmed, we’ll send the active card straight to the recipient."
    : "Once payment is confirmed, we’ll send the active card back to you so you can give it yourself.";

  return shell(`
    ${eyebrow("Gift card / almost ready")}
    ${headline(`${purchaserFirst}, one last step.`)}
    ${lede(`We’ve reserved <strong style="color:${BRAND.black};">${amount}</strong> for ${recipient}. Send the payment with the reference below and we’ll activate the card.`)}

    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:2px 0 28px;background:${BRAND.oxblood};color:#ffffff;">
      <tr><td style="padding:25px 25px 30px;">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
          <tr><td style="font-size:10px;letter-spacing:2px;font-weight:900;">EVERY DETAIL</td><td align="right" style="font-size:10px;letter-spacing:1.5px;font-weight:800;">GIFT CARD</td></tr>
          <tr><td colspan="2" style="padding:25px 0 28px;font-size:41px;line-height:.92;font-weight:900;letter-spacing:-1.8px;">${amount}<br><span style="color:${BRAND.beige};font-size:18px;letter-spacing:-.4px;">for ${recipient}</span></td></tr>
          <tr><td colspan="2" style="font-size:10px;line-height:1.5;letter-spacing:1.5px;color:#efe7df;">MOBILE DETAILING · DECATUR + ATLANTA</td></tr>
        </table>
      </td></tr>
    </table>

    <div style="margin:0 0 8px;font-size:10px;line-height:1.2;letter-spacing:1.7px;text-transform:uppercase;color:${BRAND.oxblood};font-weight:900;">Payment details</div>
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 22px;border-top:2px solid ${BRAND.black};border-bottom:1px solid rgba(17,17,17,.2);">
      ${detailRow("Amount", amount)}
      ${detailRow("Reference", input.reference)}
      ${detailRow("Method", methodLabel)}
      ${detailRow("Send to", target)}
      ${reward ? detailRow("Your rewards", `+${reward}`) : ""}
    </table>

    ${input.paymentMethod === "venmo" && input.paymentUrl ? `<div style="margin:0 0 25px;">${actionButton("Open Venmo", input.paymentUrl)}</div>` : ""}

    ${noteBlock("Then you’re done.", `${deliveryCopy}${reward ? ` Your ${reward} holiday bonus goes into the rewards on this email at the same time, for your own next detail.` : ""} Purchased gift-card value does not expire and has no inactivity fee.`)}
    ${giftDealCallout("Giving more than one?")}
  `, `${amount} gift card for ${input.recipientName}. Use reference ${input.reference} when you send payment.`);
}

export function buildGiftCardActivatedEmail(input: {
  recipientName: string;
  purchaserName: string;
  amount: number;
  code: string;
  message?: string | null;
  deliveredToPurchaser?: boolean;
  /** Holiday bonus paid to the buyer, in dollars. Only shown when the email goes to the buyer. */
  reward?: number;
}) {
  const reward = input.deliveredToPurchaser && input.reward && input.reward > 0 ? formatMoney(input.reward) : "";
  const recipientFirst = escapeHtml(input.recipientName.trim().split(/\s+/)[0] || input.recipientName || "there");
  const purchaser = escapeHtml(input.purchaserName);
  const amount = formatMoney(input.amount);
  const code = escapeHtml(input.code);
  const intro = input.deliveredToPurchaser
    ? `Your ${amount} Every Detail gift card is active and ready to give.`
    : `${purchaser} sent you ${amount} toward an Every Detail service.`;
  const title = input.deliveredToPurchaser ? `${recipientFirst}, it’s ready to give.` : `${recipientFirst}, this one’s for you.`;
  const note = input.message?.trim()
    ? `<div style="margin:0 0 24px;padding:16px 0 16px 18px;border-left:3px solid ${BRAND.coral};font-size:15px;line-height:1.65;color:${BRAND.black};"><div style="margin-bottom:6px;font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:${BRAND.gray};font-weight:900;">A note from ${purchaser}</div>${escapeHtml(input.message.trim())}</div>`
    : "";

  return shell(`
    ${eyebrow("Every Detail gift card")}
    ${headline(title)}
    ${lede(`${intro} No account is required. Keep the code below and use it when you book.`)}

    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:2px 0 26px;background:${BRAND.oxblood};color:#ffffff;">
      <tr><td style="padding:27px 25px 30px;">
        <div style="font-size:10px;letter-spacing:2px;font-weight:900;">EVERY DETAIL / GIFT CARD</div>
        <div style="padding:26px 0 10px;font-size:44px;line-height:.92;font-weight:900;letter-spacing:-2px;">${amount}</div>
        <div style="font-size:11px;letter-spacing:1.4px;color:${BRAND.beige};">CODE&nbsp;&nbsp;${code}</div>
      </td></tr>
    </table>

    ${note}

    ${reward ? `<div style="margin:0 0 24px;">${noteBlock(`${reward} is yours.`, `Your holiday bonus is in your Every Detail rewards now. Sign in with this email to see it, or just mention it when you book. It’s separate from the gift card, so the gift stays whole.`)}</div>` : ""}

    <div style="margin:0 0 12px;">${actionButton("Book your detail", "https://www.everydetail.co/book")}</div>
    <div style="margin:0 0 22px;">${actionButton("Add it to your account", `https://www.everydetail.co/account?claim=${encodeURIComponent(input.code)}`, true)}</div>

    <p style="margin:0;font-size:13px;line-height:1.7;color:${BRAND.gray};">Use part or all of the balance. Anything left stays available for a future visit. No expiration and no inactivity fee.</p>
    ${giftDealCallout("Want to pass the favor on?")}
  `, `${purchaser} sent you a ${amount} Every Detail gift card. Your code is ${input.code}.`);
}

export function buildGiftCardSentConfirmationEmail(input: {
  purchaserName: string;
  recipientName: string;
  recipientEmail: string;
  amount: number;
  code: string;
  /** Holiday bonus paid to the buyer, in dollars. */
  reward?: number;
}) {
  const first = escapeHtml(input.purchaserName.trim().split(/\s+/)[0] || input.purchaserName || "there");
  const reward = input.reward && input.reward > 0 ? formatMoney(input.reward) : "";
  const recipient = escapeHtml(input.recipientName);
  const recipientEmail = escapeHtml(input.recipientEmail);
  const amount = formatMoney(input.amount);
  const code = escapeHtml(input.code);

  return shell(`
    ${eyebrow("Gift delivered")}
    ${headline(`${first}, it’s on the way.`)}
    ${lede(`Your <strong style="color:${BRAND.black};">${amount}</strong> Every Detail gift card was activated and sent to ${recipient}.`)}

    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 23px;border-top:2px solid ${BRAND.black};border-bottom:1px solid rgba(17,17,17,.2);">
      ${detailRow("Recipient", recipient)}
      ${detailRow("Delivered to", recipientEmail)}
      ${detailRow("Gift card code", code)}
      ${reward ? detailRow("Your rewards", `+${reward}`) : ""}
    </table>

    ${reward ? `<div style="margin:0 0 14px;">${noteBlock(`${reward} for you, too.`, "Your holiday bonus is in your Every Detail rewards now. Sign in with this email to see it, or mention it when you book your own detail.")}</div>` : ""}

    ${noteBlock("You’re all set.", "We sent the active card directly to them. Keep this email for your records, and reply here if anything looks off.")}
    ${giftDealCallout("Anyone else on your list?")}
  `, `Your ${amount} gift card for ${input.recipientName} has been sent.`);
}

/* ---------------- editable customer email copy (Team HQ → Settings) ---------------- */

/**
 * Subject / headline / intro for a customer email: Team HQ's wording when set,
 * otherwise the built-in copy. Custom text can use {first_name}, {date},
 * {time}, {service} and {vehicle}. Built-in headline/intro are already HTML.
 */
function emailCopy(kind: EmailKind, builtIn: { subject: string; headline: string; intro: string }, vars: Record<string, string>) {
  const o = emailOverride(kind);
  const fill = (text: string) => text.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? vars[key] : match));
  const custom = (value?: string) => (typeof value === "string" && value.trim() ? fill(value.trim()) : null);
  const subject = custom(o.subject);
  const head = custom(o.headline);
  const intro = custom(o.intro);
  return {
    enabled: o.enabled !== false,
    subject: subject ?? builtIn.subject,
    headline: head ? escapeHtml(head) : builtIn.headline,
    intro: intro ? escapeHtml(intro).replace(/\n/g, "<br>") : builtIn.intro,
  };
}

/** Same result shape as sendEmail, for an email switched off in Team HQ. */
const switchedOff = () => ({ ok: true as const, skipped: true as const, id: null as string | null, reason: "disabled" });

export async function sendEmail(message: EmailMessage) {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") {
      console.info("[email] RESEND_API_KEY not configured:", {
        to: message.to,
        subject: message.subject,
      });
    }

    return {
      ok: false,
      skipped: true,
    };
  }

  const from =
    process.env.RESEND_FROM_EMAIL ||
    "Every Detail <hello@everydetail.co>";

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: Array.isArray(message.to) ? message.to : [message.to],
      subject: message.subject,
      html: message.html,
      ...(message.replyTo ? { reply_to: message.replyTo } : {}),
      ...(message.attachments?.length ? { attachments: message.attachments } : {}),
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Resend responded ${response.status}: ${body}`);
  }

  const responseBody = await response.json().catch(() => ({})) as { id?: string };

  return {
    ok: true,
    id: responseBody.id || null,
  };
}

export type AfterJobEmail = {
  name: string;
  email: string;
  vehicle: string;
  service: string;
  completedAt: string;
  total: number;
  receiptNumber: string;
  lines: Array<{ label: string; amount: number }>;
  beforeUrl?: string | null;
  afterUrl?: string | null;
  includeReceipt: boolean;
  includeReview: boolean;
  includeDetailPlus: boolean;
};

function afterJobPhotoSplit(beforeUrl?: string | null, afterUrl?: string | null) {
  if (!beforeUrl || !afterUrl) return "";
  return `
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-top:28px;table-layout:fixed;">
      <tr>
        <td colspan="2" style="padding:0 0 12px;font-size:11px;line-height:1.2;letter-spacing:1.8px;text-transform:uppercase;color:#111111;font-weight:700;">01 / THE TRANSFORMATION</td>
      </tr>
      <tr>
        <td width="50%" style="padding:0 5px 0 0;vertical-align:top;">
          <div style="padding:0 0 7px;font-size:10px;letter-spacing:1.4px;color:#666666;font-weight:700;">BEFORE</div>
          <img src="${escapeHtml(beforeUrl)}" alt="Before detail" width="100%" style="display:block;width:100%;height:auto;border:0;border-radius:3px;">
        </td>
        <td width="50%" style="padding:0 0 0 5px;vertical-align:top;">
          <div style="padding:0 0 7px;font-size:10px;letter-spacing:1.4px;color:#666666;font-weight:700;">AFTER</div>
          <img src="${escapeHtml(afterUrl)}" alt="After detail" width="100%" style="display:block;width:100%;height:auto;border:0;border-radius:3px;">
        </td>
      </tr>
    </table>`;
}

function afterJobShell(content: string, preheader = "") {
  return `
<!doctype html>
<html>
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Every Detail</title></head>
  <body style="margin:0;padding:0;background:${BRAND.cream};font-family:Arial,Helvetica,sans-serif;color:${BRAND.black};">
    <div style="display:none!important;visibility:hidden;mso-hide:all;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;color:transparent;">${escapeHtml(preheader)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:${BRAND.cream};">
      <tr><td align="center" style="padding:24px 12px 34px;">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:680px;">
          <tr><td style="padding:14px 4px 18px;border-bottom:1px solid rgba(17,17,17,.16);">
            <table width="100%" cellpadding="0" cellspacing="0" role="presentation"><tr>
              <td style="font-size:12px;letter-spacing:2.1px;font-weight:900;color:${BRAND.oxblood};">EVERY DETAIL</td>
              <td align="right" style="font-size:10px;letter-spacing:1.3px;font-weight:700;color:${BRAND.gray};">DECATUR + ATLANTA</td>
            </tr></table>
          </td></tr>
          <tr><td style="height:28px;font-size:1px;line-height:1px;">&nbsp;</td></tr>
          ${content}
          <tr><td style="padding:14px 4px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:${BRAND.oxblood};"><tr><td style="padding:24px 26px;color:${BRAND.cream};">
              <div style="font-size:11px;letter-spacing:1.6px;font-weight:900;">EVERY DETAIL</div>
              <div style="margin-top:7px;font-size:12px;line-height:1.65;color:#efe7df;">Mobile detailing, brought to your driveway. Questions? Reply directly to this email.</div>
            </td></tr></table>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

export async function sendAfterJobEmail(input: AfterJobEmail, receiptBase64?: string) {
  const firstName = input.name.trim().split(/\s+/)[0] || input.name || "there";
  const completed = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "long", day: "numeric", year: "numeric" }).format(new Date(input.completedAt));
  const reviewUrl = liveReviewUrl() || process.env.GOOGLE_REVIEW_URL || site.reviews.googleUrl;
  const copy = emailCopy(
    "after_job",
    {
      subject: `Your ${input.vehicle} is all set`,
      headline: `${escapeHtml(firstName)}, your car.<br>Back to its best.`,
      intro: "Thanks for trusting us with it. The detail is finished, the vehicle is ready, and we’ve attached the receipt if one was requested.",
    },
    { first_name: firstName, vehicle: input.vehicle, service: input.service, date: completed, time: "" },
  );
  if (!copy.enabled) return switchedOff();
  const detailPlusUrl = process.env.DETAIL_PLUS_URL || "https://www.everydetail.co/detailplus";
  const bookUrl = process.env.BOOKING_URL || "https://www.everydetail.co/book";

  const reviewModule = input.includeReview ? `
    <tr><td style="padding:0 4px 14px;">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#ffffff;border:1px solid rgba(17,17,17,.14);border-radius:12px;">
        <tr><td style="padding:25px 26px;">
          <div style="font-size:10px;letter-spacing:1.7px;text-transform:uppercase;color:#b8363d;font-weight:800;">03 / HOW DID WE DO?</div>
          <div style="margin:8px 0 7px;font-size:23px;line-height:1.15;font-weight:700;letter-spacing:-.5px;">Love how it turned out?</div>
          <div style="font-size:14px;line-height:1.6;color:#666666;">A Google review is one of the best ways to support our small team.</div>
          <div style="margin-top:18px;"><a href="${escapeHtml(reviewUrl)}" style="display:inline-block;background:#b8363d;color:#ffffff;text-decoration:none;padding:12px 18px;border:1px solid #111111;box-shadow:3px 3px 0 #111111;font-size:13px;font-weight:900;">Leave a review ↗</a></div>
        </td></tr>
      </table>
    </td></tr>` : "";

  const detailPlusModule = input.includeDetailPlus ? `
    <tr><td style="padding:0 4px 14px;">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#590d07;border-radius:12px;">
        <tr><td style="padding:26px;">
          <div style="font-size:10px;letter-spacing:1.7px;text-transform:uppercase;color:#dbc7b3;font-weight:800;">DETAIL+</div>
          <div style="margin:8px 0 8px;font-size:25px;line-height:1.1;font-weight:700;letter-spacing:-.6px;color:#ffffff;">Want us to keep up with it?</div>
          <div style="font-size:14px;line-height:1.6;color:#f3f1ec;">Detail+ is the simple option for cleaner cars that just need regular upkeep, not another reset.</div>
          <div style="margin-top:16px;"><a href="${escapeHtml(detailPlusUrl)}" style="color:#ffffff;font-size:13px;font-weight:700;text-decoration:underline;text-decoration-color:#b8363d;text-underline-offset:4px;">Explore Detail+ ↗</a></div>
        </td></tr>
      </table>
    </td></tr>` : "";

  const giftDealCard = giftDealCallout("Know someone who\u2019d want this?");
  const giftDealModule = giftDealCard ? `<tr><td style="padding:0 4px 14px;">${giftDealCard}</td></tr>` : "";

  const receiptModule = input.includeReceipt ? `
    <tr><td style="padding:5px 4px 0;">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border-top:1px solid rgba(17,17,17,.14);">
        <tr>
          <td style="padding:18px 0;font-size:12px;line-height:1.5;color:#666666;">RECEIPT <strong style="color:#111111;">${escapeHtml(input.receiptNumber)}</strong><br>Attached as a PDF for your records.</td>
          <td align="right" style="padding:18px 0;font-size:24px;line-height:1;font-weight:700;color:#111111;">${formatMoney(input.total)}</td>
        </tr>
      </table>
    </td></tr>` : "";

  const html = afterJobShell(`
    <tr><td style="background:#590d07;border-radius:16px;padding:36px 30px 34px;">
      <div style="font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#dbc7b3;font-weight:800;">DETAIL COMPLETE / ${escapeHtml(completed)}</div>
      <div style="margin-top:16px;font-size:38px;line-height:1.02;font-weight:700;letter-spacing:-1.6px;color:#ffffff;">${copy.headline}</div>
      <div style="margin-top:17px;font-size:14px;line-height:1.5;color:#f3f1ec;">${escapeHtml(input.vehicle)} · ${escapeHtml(input.service)}</div>
    </td></tr>

    <tr><td style="padding:30px 4px 14px;">${afterJobPhotoSplit(input.beforeUrl, input.afterUrl)}
      <div style="margin-top:22px;font-size:20px;font-weight:700;letter-spacing:-.3px;">${escapeHtml(input.vehicle)}</div>
      <div style="margin-top:4px;font-size:13px;color:#666666;">${escapeHtml(input.service)} · completed ${escapeHtml(completed)}</div>
      <p style="margin:14px 0 0;font-size:15px;line-height:1.65;color:#4f4c49;">${copy.intro}</p>
    </td></tr>

    <tr><td style="padding:0 4px 14px;">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#ebe6dd;border-radius:12px;">
        <tr><td style="padding:25px 26px;">
          <div style="font-size:10px;letter-spacing:1.7px;text-transform:uppercase;color:#590d07;font-weight:800;">02 / KEEP THE CLEAN GOING</div>
          <div style="margin:8px 0 7px;font-size:23px;line-height:1.15;font-weight:700;letter-spacing:-.5px;">Life’s good in a clean car.</div>
          <div style="font-size:14px;line-height:1.6;color:#55514d;">When it starts feeling lived-in again, we’ll bring the clean back to your driveway.</div>
          <div style="margin-top:17px;"><a href="${escapeHtml(bookUrl)}" style="display:inline-block;color:#590d07;font-size:13px;font-weight:700;text-decoration:underline;text-decoration-color:#b8363d;text-underline-offset:4px;">Book your next detail ↗</a></div>
        </td></tr>
      </table>
    </td></tr>
    ${reviewModule}
    ${giftDealModule}
    ${detailPlusModule}
    ${receiptModule}
  `, `Your ${input.service} is complete. See the transformation inside.`);

  return sendEmail({
    to: input.email,
    subject: copy.subject,
    html,
    replyTo: process.env.INTERNAL_NOTIFY_EMAIL || "hello@everydetail.co",
    attachments: input.includeReceipt && receiptBase64 ? [{ filename: `${input.receiptNumber}.pdf`, content: receiptBase64 }] : undefined,
  });
}

export async function sendBookingEmails(booking: BookingEmail) {
  const appointment = formatAppointment(booking.start);
  const money = formatMoney(booking.price);
  const firstName = firstNameOnly(booking.name);
  const lines = booking.lines?.length
    ? booking.lines
    : [{ vehicle: booking.vehicle, service: booking.service, price: booking.price }];
  const vehicleSummary = lines.map((line) => `${line.vehicle} · ${line.service}`).join(" / ");
  const lineRows = lines.map((line, index) => detailRow(lines.length > 1 ? `Vehicle ${index + 1}` : "Vehicle", `${line.vehicle} · ${line.service} · ${formatMoney(line.price)}`)).join("");
  const copy = emailCopy(
    "booking",
    {
      subject: "You’re booked with Every Detail",
      headline: `${firstName ? `${escapeHtml(firstName)}, you’re` : "You’re"} on the schedule.`,
      intro: "Your appointment is locked in. We’ll bring the setup and take it from there.",
    },
    { first_name: firstName || "there", date: appointment, time: formatAppointmentTime(booking.start), service: booking.service, vehicle: vehicleSummary },
  );

  const customerHtml = shell(
    `
      ${eyebrow("Confirmed / Every Detail")}
      ${headline(copy.headline)}
      ${lede(copy.intro)}

      ${appointmentTicket({
        kicker: "Your appointment",
        date: appointment,
        service: lines.length > 1 ? `${lines.length} vehicles` : booking.service,
        vehicle: vehicleSummary,
        address: booking.address,
        total: money,
      })}

      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 22px;">
        ${checklistRow("01", "You’re booked", "No deposit confirmation or extra form is needed right now.")}
        ${checklistRow("02", "Clear out the car before we come", "Take personal items out ahead of time: bags, car seats, chargers, papers, trash, and anything in the trunk, glovebox, door pockets, and cupholders. We’ll send a reminder the day before.")}
        ${checklistRow("03", "Meet your team", "On the day of the detail, we’ll send your assigned crew once they’re set.")}
      </table>

      ${noteBlock("Plans change?", "Reply to this email and we’ll help. If your appointment is formally rescheduled or cancelled, we’ll send an updated confirmation automatically.")}
      ${giftDealCallout("Gifting a detail this year?")}
    `,
    `${booking.service} confirmed for ${appointment}`,
  );

  const internalHtml = shell(
    `
      ${eyebrow("New website booking")}
      ${headline(escapeHtml(booking.service))}
      ${detailPanel(`
        ${detailRow("Customer", booking.name)}
        ${detailRow("Phone", booking.phone)}
        ${detailRow("Email", booking.email)}
        ${lineRows}
        ${detailRow("When", appointment)}
        ${detailRow("Address", booking.address)}
        ${detailRow("Total", money)}
        ${booking.leadSource ? detailRow("Heard about us", `${booking.leadSource}${booking.leadSourceDetail ? ` · ${booking.leadSourceDetail}` : ""}`) : ""}
        ${booking.notes ? detailRow("Notes", booking.notes) : ""}
      `, "Booking details")}
    `,
    `New booking: ${booking.service}`,
  );

  const [customer, internal] = await Promise.allSettled([
    copy.enabled
      ? sendEmail({
          to: booking.email,
          subject: copy.subject,
          html: customerHtml,
          replyTo: process.env.INTERNAL_NOTIFY_EMAIL || "hello@everydetail.co",
        })
      : Promise.resolve(switchedOff()),
    sendEmail({
      to: process.env.INTERNAL_NOTIFY_EMAIL || "hello@everydetail.co",
      subject: `New booking · ${booking.service} · ${booking.name}`,
      html: internalHtml,
      replyTo: booking.email,
    }),
  ]);

  if (customer.status === "rejected") console.error("[email] customer booking confirmation failed", customer.reason);
  if (internal.status === "rejected") console.error("[email] internal booking notification failed", internal.reason);

  const sent = (result: PromiseSettledResult<{ ok: boolean; skipped?: boolean }>) =>
    result.status === "fulfilled" && result.value.ok === true;

  return {
    customerSent: sent(customer),
    internalSent: sent(internal),
  };
}

function leadTitle(type: string) {
  if (type === "quote") return "Quote request";
  if (type === "detailplus") return "Detail+ request";
  if (type === "booking") return "Booking request";
  return "Website request";
}

function fieldLabel(key: string) {
  const labels: Record<string, string> = {
    name: "Name",
    phone: "Phone",
    email: "Email",
    vehicle: "Vehicle",
    vehicleYear: "Vehicle year",
    vehicleMake: "Vehicle make",
    vehicleModel: "Vehicle model",
    vehicleSize: "Vehicle size",
    interest: "Interested in",
    service: "Recommended service",
    addons: "Add-ons",
    quoteDisplay: "Estimated total",
    internalNotes: "Build details",
    source: "Source",
    frequency: "Frequency",
    coverage: "Tasks",
    frequencyId: "Frequency id",
    taskIds: "Task ids",
    vehicleId: "Vehicle size",
    quotedPerVisit: "Quoted per visit",
    address: "Address",
    preferredDays: "Preferred days",
    notes: "Notes",
    message: "Message",
    page: "Page",
  };

  return labels[key] || key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
}

export async function sendLeadEmails({ type, fields }: LeadEmail) {
  const title = leadTitle(type);
  const customerEmail = fields.email || "";
  const firstName = firstNameOnly(fields.name || "");

  const rows = Object.entries(fields)
    .filter(([, value]) => Boolean(value))
    .map(([key, value]) => detailRow(fieldLabel(key), value))
    .join("");

  const internalHtml = shell(
    `
      ${eyebrow("New website request")}
      ${headline(escapeHtml(title))}
      ${detailPanel(rows, "Request details")}
    `,
    `${title} from ${fields.name || "a website visitor"}`,
  );

  const jobs: Promise<unknown>[] = [
    sendEmail({
      to: process.env.INTERNAL_NOTIFY_EMAIL || "hello@everydetail.co",
      subject: `${title} · ${fields.name || "Website"}`,
      html: internalHtml,
      replyTo: customerEmail || undefined,
    }),
  ];

  if (customerEmail) {
    const isDetailPlus = type === "detailplus";
    const isQuote = type === "quote";
    const vehicle = fields.vehicle || [fields.vehicleYear, fields.vehicleMake, fields.vehicleModel].filter(Boolean).join(" ") || "Your vehicle";
    const requestedService = fields.service || fields.interest || "We’ll help choose the right service";

    let customerHtml: string;
    let customerSubject: string;

    if (isQuote) {
      const quoteRows = [
        detailRow("Vehicle", vehicle),
        detailRow("Looking for", requestedService),
        fields.addons ? detailRow("Selected extras", fields.addons) : "",
        fields.quoteDisplay ? detailRow("Submitted estimate", fields.quoteDisplay) : "",
        fields.desiredTiming ? detailRow("Timing", fields.desiredTiming.replaceAll("_", " ")) : "",
      ].join("");

      customerHtml = shell(
        `
          ${eyebrow("Your build / received")}
          ${headline(`${firstName ? `${escapeHtml(firstName)}, we saved` : "We saved"} your build.`)}
          ${lede("We’ve got the vehicle and service choices you sent. We’ll review the build and reach out personally if anything needs adjusting before you book.")}

          ${detailPanel(quoteRows, "What you sent us")}

          ${fields.message ? `<div style="margin:0 0 22px;padding:0 0 0 17px;border-left:3px solid ${BRAND.coral};font-size:13px;line-height:1.65;color:${BRAND.gray};"><strong style="display:block;color:${BRAND.black};margin-bottom:4px;">Vehicle notes</strong>${escapeHtml(fields.message)}</div>` : ""}

          ${noteBlock("What happens next", "A real person on the Every Detail team will look it over. If the build already makes sense, we’ll help you move straight into scheduling. Reply here if you forgot anything.")}
          ${giftDealCallout()}
        `,
        `Your Every Detail build is saved for ${vehicle}`,
      );
      customerSubject = `We saved your Every Detail build`;
    } else if (isDetailPlus) {
      const planRows = [
        detailRow("Vehicle", vehicle),
        detailRow("Rhythm", fields.frequency || "Your selected schedule"),
        detailRow("What gets cleaned", fields.coverage || "Your selected tasks"),
        fields.quotedPerVisit ? detailRow("Your rate", `$${fields.quotedPerVisit} per visit, flat`) : "",
      ].join("");

      customerHtml = shell(
        `
          ${eyebrow("Detail+ / plan received")}
          ${headline(`${firstName ? `${escapeHtml(firstName)}, your` : "Your"} routine is with us.`)}
          ${lede("You built the plan and saw the price. We’ll confirm the details and set up your first visit.")}

          <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 24px;background:${BRAND.oxblood};color:#ffffff;">
            <tr><td style="padding:24px 24px 12px;font-size:10px;line-height:1.2;letter-spacing:1.8px;color:${BRAND.beige};font-weight:900;">DETAIL+ / PLAN PREVIEW</td></tr>
            <tr><td style="padding:0 24px 22px;"><table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="color:#ffffff;">${planRows.replaceAll(`color:${BRAND.black}`, "color:#ffffff").replaceAll(`color:${BRAND.gray}`, `color:${BRAND.beige}`).replaceAll("rgba(17,17,17,.12)", "rgba(255,255,255,.18)")}</table></td></tr>
          </table>

          ${noteBlock("Next up", "We’ll confirm your plan and help set the first visit. There’s no contract. If you need to change the vehicle, tasks, or rhythm, reply here.")}
          ${giftDealCallout()}
        `,
        `Your Detail+ plan: ${fields.frequency || "maintenance"} · ${vehicle}`,
      );
      customerSubject = `We got your Detail+ plan`;
    } else {
      customerHtml = shell(
        `
          ${eyebrow("We got it")}
          ${headline(`${firstName ? `${escapeHtml(firstName)}, we’ve` : "We’ve"} got your request.`)}
          ${lede("Your request made it to the Every Detail team. We’ll review the details and follow up directly.")}
          ${noteBlock("Need to add something?", "Reply to this email and it’ll land with the same team reviewing your request.")}
          ${giftDealCallout()}
        `,
        "Your request made it to Every Detail",
      );
      customerSubject = `We got your request · Every Detail`;
    }

    jobs.push(
      sendEmail({
        to: customerEmail,
        subject: customerSubject,
        html: customerHtml,
        replyTo: process.env.INTERNAL_NOTIFY_EMAIL || "hello@everydetail.co",
      }),
    );
  }

  const results = await Promise.allSettled(jobs);

  for (const result of results) {
    if (result.status === "rejected") {
      console.error("[email] lead email failed", result.reason);
    }
  }
}

export type JobReminderEmail = {
  name: string;
  email: string;
  address: string;
  service: string;
  vehicle: string;
  start: string;
};

export type DayOfTeamMember = {
  name: string;
  isLead?: boolean;
};

export type DayOfJobConfirmationEmail = JobReminderEmail & {
  team: DayOfTeamMember[];
};

function formatAppointmentTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function firstNameOnly(value: string) {
  return value.trim().split(/\s+/)[0] || value.trim();
}

function initials(value: string) {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "ED";
  return words.slice(0, 2).map((word) => word[0]?.toUpperCase() || "").join("") || "ED";
}

function teamMemberCard(member: DayOfTeamMember) {
  const name = firstNameOnly(member.name) || "Every Detail";
  const role = member.isLead ? "Lead detailer" : "Detailer";
  const photo = teamEmailPhoto(member.name);
  const xmasPhoto = xmasEmailPhoto(member.name); // CHRISTMAS

  return `
    <tr>
      <td style="padding:0 0 9px;">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#ffffff;border:1px solid rgba(17,17,17,.14);">
          <tr>
            <td width="66" style="width:66px;padding:12px 0 12px 14px;vertical-align:middle;">
              ${xmasPhoto /* CHRISTMAS: round headshot with a hat baked in (email clients ignore positioning) */
                ? `<img src="${xmasPhoto}" width="52" height="75" alt="${escapeHtml(name)}" style="display:block;width:52px;height:75px;border:0;" />`
                : photo
                ? `<img src="${photo}" width="52" height="52" alt="${escapeHtml(name)}" style="display:block;width:52px;height:52px;border-radius:999px;border:0;object-fit:cover;background:${BRAND.oxblood};" />`
                : `<div style="width:52px;height:52px;border-radius:999px;background:${BRAND.oxblood};color:${BRAND.cream};text-align:center;line-height:52px;font-size:13px;font-weight:900;letter-spacing:.8px;">${escapeHtml(initials(member.name))}</div>`}
            </td>
            <td style="padding:12px 16px 12px 4px;vertical-align:middle;">
              <div style="font-size:16px;line-height:1.2;color:${BRAND.black};font-weight:900;">${escapeHtml(name)}</div>
              <div style="margin-top:3px;font-size:11px;line-height:1.3;letter-spacing:.7px;text-transform:uppercase;color:${BRAND.gray};font-weight:700;">${role}</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  `;
}

/** Send the personal same-day confirmation after the job crew has been assigned. */
export async function sendDayOfJobConfirmationEmail(booking: DayOfJobConfirmationEmail) {
  const appointment = formatAppointment(booking.start);
  const appointmentTime = formatAppointmentTime(booking.start);
  const firstName = firstNameOnly(booking.name);
  const team = booking.team.filter((member) => member.name.trim());
  const teamRows = team.map(teamMemberCard).join("");
  const teamLabel = team.length === 1 ? "Your detailer today" : "Your team today";
  const copy = emailCopy(
    "day_of",
    {
      subject: `We’ll see you today${firstName ? `, ${firstName}` : ""}`,
      headline: `We’ll see you today${firstName ? `, ${escapeHtml(firstName)}` : ""}.`,
      intro: `Your car’s on our board and your team is ready. We’ll be there around <strong style="color:${BRAND.black};">${escapeHtml(appointmentTime)}</strong>.`,
    },
    { first_name: firstName || "there", date: appointment, time: appointmentTime, service: booking.service, vehicle: booking.vehicle },
  );
  if (!copy.enabled) return switchedOff();

  const html = shell(
    `
      ${eyebrow("Today with Every Detail")}
      ${headline(copy.headline)}
      ${lede(copy.intro)}

      ${teamRows ? `
        <div style="margin:0 0 10px;font-size:10px;line-height:1.2;letter-spacing:1.7px;text-transform:uppercase;color:${BRAND.oxblood};font-weight:900;">${teamLabel}</div>
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 20px;">${teamRows}</table>
      ` : ""}

      ${detailPanel(`
        ${detailRow("Time", appointmentTime)}
        ${detailRow("Service", booking.service)}
        ${detailRow("Vehicle", booking.vehicle)}
        ${detailRow("Location", booking.address)}
      `, "Today’s appointment")}

      ${noteBlock(
        "No need to confirm anything.",
        "We’ve got it from here. Just make sure we can access the vehicle at the scheduled time, and please take your personal items out first: bags, car seats, chargers, papers, trash, and anything in the trunk, glovebox, door pockets, and cupholders. We bring our own power and water. If anything changes, reply to this email.",
      )}

      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:18px 0 0;background:#ffffff;border:1px solid rgba(17,17,17,.14);">
        <tr>
          <td style="padding:20px 20px 19px;">
            <div style="font-size:10px;line-height:1.2;letter-spacing:1.7px;text-transform:uppercase;color:${BRAND.oxblood};font-weight:900;">Follow today’s detail</div>
            <div style="margin-top:7px;font-size:19px;line-height:1.15;color:${BRAND.black};font-weight:900;">Booking details + live status.</div>
            <div style="margin-top:8px;font-size:13px;line-height:1.6;color:${BRAND.gray};">Sign in or create your Every Detail account using <strong style="color:${BRAND.black};">${escapeHtml(booking.email)}</strong>, the same email used for this booking. Your account shows the appointment details, assigned crew, and live status changes as the job moves from on the way through final inspection.</div>
            <div style="margin-top:16px;">
              <a href="https://www.everydetail.co/account/sign-in?next=/account" style="display:block;padding:13px 16px;background:${BRAND.red};border:1px solid ${BRAND.black};box-shadow:3px 3px 0 ${BRAND.black};color:#ffffff;text-decoration:none;text-align:center;font-size:13px;line-height:1.2;font-weight:900;">View booking &amp; live status ↗</a>
            </div>
          </td>
        </tr>
      </table>
      ${giftDealCallout("Gifting a detail this year?")}
    `,
    `We’re all set for your ${appointmentTime} Every Detail appointment today.`,
  );

  return sendEmail({
    to: booking.email,
    subject: copy.subject,
    html,
    replyTo: process.env.INTERNAL_NOTIFY_EMAIL || "hello@everydetail.co",
  });
}

/** Send the single customer reminder used roughly 24 hours before a job. */
export async function sendJobReminderEmail(booking: JobReminderEmail) {
  const appointment = formatAppointment(booking.start);
  const firstName = firstNameOnly(booking.name);
  const copy = emailCopy(
    "reminder",
    {
      subject: `We’ll see you tomorrow${firstName ? `, ${firstName}` : ""}`,
      headline: `We’re coming tomorrow${firstName ? `, ${escapeHtml(firstName)}` : ""}.`,
      intro: "Your appointment is set. There’s very little you need to do before we arrive.",
    },
    { first_name: firstName || "there", date: appointment, time: formatAppointmentTime(booking.start), service: booking.service, vehicle: booking.vehicle },
  );
  if (!copy.enabled) return switchedOff();

  const html = shell(
    `
      ${eyebrow("Tomorrow / quick prep")}
      ${headline(copy.headline)}
      ${lede(copy.intro)}

      ${appointmentTicket({
        kicker: "Tomorrow’s appointment",
        date: appointment,
        service: booking.service,
        vehicle: booking.vehicle,
        address: booking.address,
      })}

      <div style="margin:0 0 6px;font-size:10px;line-height:1.2;letter-spacing:1.7px;text-transform:uppercase;color:${BRAND.oxblood};font-weight:900;">Before we get there</div>
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 22px;">
        ${checklistRow("01", "Take your stuff out", "Clear out personal items before we arrive: bags, car seats, chargers, papers, trash, and anything in the trunk, glovebox, door pockets, center console, and cupholders. We can only clean what we can reach, and we don’t want to move your things.")}
        ${checklistRow("02", "Make the vehicle accessible", "Have it unlocked or the key available when the team arrives.")}
        ${checklistRow("03", "Give us room to work", "If possible, have the vehicle parked where we can comfortably work around it. We bring our own power, water, equipment, and products.")}
      </table>

      ${noteBlock("Something changed?", "Reply to this email. If we formally move the appointment, you’ll receive a fresh confirmation with the new time.")}
      ${giftDealCallout("Gifting a detail this year?")}
    `,
    `Your Every Detail appointment is ${appointment}`,
  );

  return sendEmail({
    to: booking.email,
    subject: copy.subject,
    html,
    replyTo: process.env.INTERNAL_NOTIFY_EMAIL || "hello@everydetail.co",
  });
}

/** Detail+ visit reminder a week ahead — enough notice to move it if needed. */
export async function sendDetailPlusWeekReminderEmail(booking: JobReminderEmail) {
  const appointment = formatAppointment(booking.start);
  const firstName = firstNameOnly(booking.name);
  const phone = site.phone.display;
  const copy = emailCopy(
    "detail_plus_week",
    {
      subject: `Your next Detail+ visit: ${appointment}`,
      headline: `Your next visit is a week out${firstName ? `, ${escapeHtml(firstName)}` : ""}.`,
      intro: "Here’s when we’re coming. If that time no longer works, now’s the easy time to move it.",
    },
    { first_name: firstName || "there", date: appointment, time: formatAppointmentTime(booking.start), service: booking.service, vehicle: booking.vehicle },
  );
  if (!copy.enabled) return switchedOff();

  const html = shell(
    `
      ${eyebrow("Detail+ / next week")}
      ${headline(copy.headline)}
      ${lede(copy.intro)}

      ${appointmentTicket({
        kicker: "Next Detail+ visit",
        date: appointment,
        service: booking.service,
        vehicle: booking.vehicle,
        address: booking.address,
      })}

      <div style="margin:0 0 22px;">
        <a href="https://www.everydetail.co/account/sign-in?next=/account" style="display:block;padding:13px 16px;background:${BRAND.red};border:1px solid ${BRAND.black};box-shadow:3px 3px 0 ${BRAND.black};color:#ffffff;text-decoration:none;text-align:center;font-size:13px;line-height:1.2;font-weight:900;">View my visit ↗</a>
      </div>

      ${noteBlock("Before the visit", "Take your personal items out of the car beforehand: bags, car seats, chargers, papers, trash, and anything in the trunk, glovebox, door pockets, and cupholders, so we can clean every surface.")}
      <div style="height:12px;"></div>
      ${noteBlock("Need a different day?", `Reply to this email or text ${escapeHtml(phone)} and we’ll move it. Your plan and pricing stay the same.`)}
      ${giftDealCallout()}
    `,
    `Your next Detail+ visit is ${appointment}`,
  );

  return sendEmail({
    to: booking.email,
    subject: copy.subject,
    html,
    replyTo: process.env.INTERNAL_NOTIFY_EMAIL || "hello@everydetail.co",
  });
}

export type JobChangeEmail = JobReminderEmail & {
  previousStart?: string | null;
};

export async function sendJobRescheduledEmail(booking: JobChangeEmail) {
  const firstName = firstNameOnly(booking.name);
  const newAppointment = formatAppointment(booking.start);
  const oldAppointment = booking.previousStart ? formatAppointment(booking.previousStart) : "Your previous appointment time";
  const copy = emailCopy(
    "rescheduled",
    {
      subject: "Your Every Detail appointment has been moved",
      headline: `${firstName ? `${escapeHtml(firstName)}, your` : "Your"} new time is set.`,
      intro: "Your Every Detail appointment has been moved. This email is your confirmation of the updated schedule.",
    },
    { first_name: firstName || "there", date: newAppointment, time: formatAppointmentTime(booking.start), service: booking.service, vehicle: booking.vehicle },
  );
  if (!copy.enabled) return switchedOff();

  const html = shell(
    `
      ${eyebrow("Appointment updated")}
      ${headline(copy.headline)}
      ${lede(copy.intro)}

      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 24px;border-top:2px solid ${BRAND.black};border-bottom:1px solid rgba(17,17,17,.2);">
        ${detailRow("Was", oldAppointment)}
        ${detailRow("Now", newAppointment)}
        ${detailRow("Service", booking.service)}
        ${detailRow("Vehicle", booking.vehicle)}
        ${detailRow("Location", booking.address)}
      </table>

      ${noteBlock("You’re confirmed for the new time.", "You don’t need to do anything else. We’ll use the updated appointment for future reminders and your day-of team confirmation.")}
      ${giftDealCallout()}
    `,
    `Your Every Detail appointment moved to ${newAppointment}`,
  );

  return sendEmail({
    to: booking.email,
    subject: copy.subject,
    html,
    replyTo: process.env.INTERNAL_NOTIFY_EMAIL || "hello@everydetail.co",
  });
}

export async function sendJobCancellationEmail(booking: JobChangeEmail) {
  const firstName = firstNameOnly(booking.name);
  const appointment = formatAppointment(booking.start);
  const copy = emailCopy(
    "cancelled",
    {
      subject: "Your Every Detail appointment is cancelled",
      headline: `${firstName ? `${escapeHtml(firstName)}, your` : "Your"} appointment is cancelled.`,
      intro: "This is just a confirmation so there’s no uncertainty. The appointment below is no longer on the schedule.",
    },
    { first_name: firstName || "there", date: appointment, time: formatAppointmentTime(booking.start), service: booking.service, vehicle: booking.vehicle },
  );
  if (!copy.enabled) return switchedOff();

  const html = shell(
    `
      ${eyebrow("Appointment cancelled")}
      ${headline(copy.headline)}
      ${lede(copy.intro)}

      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 24px;border-top:2px solid ${BRAND.black};border-bottom:1px solid rgba(17,17,17,.2);">
        ${detailRow("Appointment", appointment)}
        ${detailRow("Service", booking.service)}
        ${detailRow("Vehicle", booking.vehicle)}
        ${detailRow("Location", booking.address)}
      </table>

      <div style="margin:0 0 12px;">${actionButton("Book a new time", "https://www.everydetail.co/book")}</div>
      ${noteBlock("Need help?", "Reply to this email and we’ll help you find another time. If you meant to keep the appointment, contact us as soon as you can.")}
      ${giftDealCallout()}
    `,
    `Your ${appointment} Every Detail appointment has been cancelled`,
  );

  return sendEmail({
    to: booking.email,
    subject: copy.subject,
    html,
    replyTo: process.env.INTERNAL_NOTIFY_EMAIL || "hello@everydetail.co",
  });
}

