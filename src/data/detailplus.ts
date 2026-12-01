import type { VehicleId } from "@/data/services";

/**
 * Detail+ price sheet. Edit numbers here and the plan builder, the server
 * check and the emails all follow.
 *
 * Tasks are priced per vehicle (sedan, smallSUV, smallTruck, largeSUV, minivan, largeTruck).
 * The Maintenance tasks (wash, wheels, windows, vacuum, dash, mats) are priced about 5% under the
 * one-time Maintenance Detail, so a Detail+ visit is always the cheaper way to keep a car clean.
 * Tasks marked extra are not in any package yet: confirm the prices before launch.
 */
export type DetailPlusTaskGroup = "exterior" | "interior" | "reset" | "extras";

export type DetailPlusTask = {
  id: string;
  label: string;
  note: string;
  group: DetailPlusTaskGroup;
  /** Prices in USD for: sedan, smallSUV, smallTruck, largeSUV, minivan, largeTruck. */
  prices: [number, number, number, number, number, number];
};

export const detailPlusVehicleOrder: VehicleId[] = ["sedan", "smallSUV", "smallTruck", "largeSUV", "minivan", "largeTruck"];

export const detailPlusTasks: DetailPlusTask[] = [
  { id: "wash", label: "Hand wash and dry", note: "Full exterior wash, hand dried.", group: "exterior", prices: [43, 48, 51, 54, 57, 60] },
  { id: "wheels", label: "Wheels and tires", note: "Wheels, tires and wheel wells cleaned.", group: "exterior", prices: [24, 27, 29, 30, 31, 33] },
  { id: "windows", label: "Windows", note: "Inside and outside glass.", group: "exterior", prices: [19, 22, 23, 24, 26, 27] },
  { id: "sealant", label: "Spray sealant protection", note: "Paint protection that keeps the shine and makes the next wash easier.", group: "exterior", prices: [40, 38, 38, 40, 43, 43] },
  { id: "jambs", label: "Door jambs", note: "Jambs and sills wiped clean. Extra: confirm price.", group: "extras", prices: [15, 15, 20, 20, 20, 20] },
  { id: "vacuum", label: "Interior vacuum", note: "Seats, carpets and floors.", group: "interior", prices: [29, 32, 34, 36, 38, 40] },
  { id: "dash", label: "Dash, console, doors and cupholders", note: "Wiped and cleaned.", group: "interior", prices: [19, 22, 23, 24, 26, 27] },
  { id: "mats", label: "Floor mats", note: "Mats pulled out and cleaned.", group: "interior", prices: [10, 10, 11, 12, 12, 13] },
  { id: "seats", label: "Seat and upholstery clean", note: "Deeper clean of seats and upholstery.", group: "interior", prices: [40, 38, 38, 40, 44, 44] },
  { id: "interior", label: "Full interior deep clean", note: "Extra time and detail brushwork throughout the cabin.", group: "interior", prices: [30, 29, 29, 30, 33, 33] },
  { id: "trunk", label: "Trunk and cargo area", note: "Vacuumed and wiped. Extra: confirm price.", group: "extras", prices: [15, 15, 20, 20, 20, 20] },
  { id: "petHair", label: "Pet hair removal", note: "Extra time on embedded hair. Extra: confirm price.", group: "extras", prices: [30, 35, 35, 40, 40, 40] },
  { id: "extract", label: "Carpet and upholstery extraction", note: "Hot-water extraction for stains and buildup.", group: "reset", prices: [60, 64, 66, 73, 73, 73] },
  { id: "clay", label: "Paint decontamination and clay", note: "Removes bonded grime the wash leaves behind.", group: "reset", prices: [50, 54, 55, 61, 61, 61] },
  { id: "crevices", label: "Every crevice, seam and vent", note: "The slow, detailed work.", group: "reset", prices: [30, 32, 34, 36, 36, 36] },
];

export const detailPlusGroups: { id: DetailPlusTaskGroup; label: string }[] = [
  { id: "exterior", label: "Exterior" },
  { id: "interior", label: "Interior" },
  { id: "reset", label: "Deep clean" },
  { id: "extras", label: "Extras" },
];

/** One-tap starting points for the task checklist. */
export const detailPlusPresets = [
  { id: "maintenance", label: "Maintenance set", tasks: ["wash", "wheels", "windows", "vacuum", "dash", "mats"] },
  { id: "premium", label: "Premium set", tasks: ["wash", "wheels", "windows", "vacuum", "dash", "mats", "seats", "interior", "sealant"] },
  { id: "inside", label: "Inside only", tasks: ["vacuum", "dash", "mats", "windows", "seats", "interior"] },
  { id: "outside", label: "Outside only", tasks: ["wash", "wheels", "windows", "sealant"] },
] as const;

/** Lowest price for any one visit. Covers travel and setup. */
export const detailPlusMinimum = 90;

/**
 * Weekly through every three months. discount is the share taken off the visit total:
 * cars visited more often arrive cleaner, so the visit takes less work.
 */
export const frequencies = [
  { id: "weekly", label: "Every week", short: "Weekly", weeks: 1, discount: 0.23, hint: "Always fresh" },
  { id: "biweekly", label: "Every 2 weeks", short: "2 weeks", weeks: 2, discount: 0.18, hint: "Highest-frequency care" },
  { id: "3weeks", label: "Every 3 weeks", short: "3 weeks", weeks: 3, discount: 0.15, hint: "Steady upkeep" },
  { id: "monthly", label: "Every 4 weeks", short: "Monthly", weeks: 4, discount: 0.13, hint: "Most popular rhythm" },
  { id: "6weeks", label: "Every 6 weeks", short: "6 weeks", weeks: 6, discount: 0.1, hint: "Lower-frequency upkeep" },
  { id: "2months", label: "Every 2 months", short: "2 months", weeks: 8, discount: 0.08, hint: "Seasonal reset" },
  { id: "quarterly", label: "Every 3 months", short: "3 months", weeks: 13, discount: 0.06, hint: "Quarterly refresh" },
] as const;

export type DetailPlusFrequencyId = (typeof frequencies)[number]["id"];

export const detailPlusBenefits = [
  {
    title: "One flat rate, every visit",
    body: "Your price is set when you join and stays the same visit to visit, whatever the car looks like that day.",
  },
  {
    title: "Detail+ Insurance",
    body: "New messes between visits are covered. A spill, a muddy week, a dog that shed everywhere: if it's part of your plan, we handle it on that visit with no add-on charge.",
  },
  {
    title: "Scheduling runs itself",
    body: "Visits recur on your schedule and you get a reminder before each one. No texting back and forth to rebook.",
  },
  {
    title: "No contracts",
    body: "Change your frequency, pause, or cancel whenever you need to.",
  },
  {
    title: "The same trained crew",
    body: "Every visit is done by Every Detail's own trained technicians.",
  },
];

export const detailPlusSteps = [
  { title: "Start with a Maintenance Detail", body: "Wash, wheels, windows, vacuum, dash and mats. Add anything else you want." },
  { title: "Pick how often", body: "Every week up to every 3 months. The more often we come, the less each visit costs." },
  { title: "We keep showing up", body: "Same crew, same price, a reminder before each visit. Pause or cancel whenever." },
];

/**
 * What every Detail+ visit starts from (the plan builder's base). Everything else in
 * detailPlusTasks is an optional extra. Extras that don't fit a base are hidden for it.
 */
export const detailPlusBases = [
  { id: "full", label: "Inside and out", name: "Maintenance Detail", tasks: ["wash", "wheels", "windows", "vacuum", "dash", "mats"] },
  { id: "outside", label: "Outside only", name: "Maintenance, outside only", tasks: ["wash", "wheels", "windows"] },
  { id: "inside", label: "Inside only", name: "Maintenance, inside only", tasks: ["vacuum", "dash", "mats", "windows"] },
] as const;
export type DetailPlusBaseId = (typeof detailPlusBases)[number]["id"];
/** Extras that only make sense on the outside / inside of the car. */
export const detailPlusOutsideExtras = ["sealant", "jambs", "clay"];
export const detailPlusInsideExtras = ["seats", "interior", "petHair", "trunk", "extract", "crevices"];

export const detailPlusGuarantee = "Detail+ Insurance: new messes between visits are covered. If it's part of your plan, we handle it on the next visit with no add-on charge.";
