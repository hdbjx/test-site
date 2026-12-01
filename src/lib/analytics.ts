/**
 * Analytics events. GA4 loads only when NEXT_PUBLIC_GA_ID is set (see components/Analytics.tsx).
 * Every conversion in the site calls track() with one of these names — mark the
 * ones you care about as key events in GA4 (Admin → Events).
 */

export type EventName =
  | "book_click" // any Book button: { location, vehicle?, service? }
  | "vehicle_select" // { vehicle, location }
  | "service_select" // { service, vehicle?, location }
  | "booking_submit" // booking request sent: { vehicle, service }
  | "booking_add_vehicle" // second vehicle added to a booking: { count }
  | "booking_last_detailed" // "when was it last detailed" answered on /book: { answer }
  | "addon_select" // add-on toggled during booking: { addon, action, service, location }
  | "post_booking_addon" // add-on attached from booking confirmation: { addon, service, price }
  | "quote_start" // first interaction with the quote form
  | "quote_submit" // quote sent: { interest }
  | "quote_price_reveal" // personalized quote price revealed after lead capture
  | "phone_click" // { location }
  | "text_click" // { location }
  | "area_check" // service-area address checked: { location, zone, miles, nearest }
  | "detailplus_start" // plan builder interaction
  | "detailplus_submit" // Detail+ request sent
  | "paint_inquiry" // any paint/ceramic quote click or submit
  | "gift_card_submit" // gift card request created: { amount }
  | "hiring_click" // join-the-team link: { location }
  | "chat_open" // website chat opened: { path }
  | "chat_message"; // chat message sent: { path, turn }

type Params = Record<string, string | number | undefined>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export function track(name: EventName, params: Params = {}) {
  if (typeof window === "undefined") return;
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined));
  if (window.gtag) window.gtag("event", name, clean);
  else if (process.env.NODE_ENV === "development") console.info("[track]", name, clean);
}
