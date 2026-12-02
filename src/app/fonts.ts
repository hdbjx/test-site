import localFont from "next/font/local";

// Self-hosted (SIL Open Font License). Londrina Solid is the hand-lettered headline face that
// echoes the logo; Barlow is the body face globals.css already asked for but never loaded.
export const londrina = localFont({
  src: [{ path: "./fonts/londrina-solid-latin-900-normal.woff2", weight: "900", style: "normal" }],
  variable: "--font-londrina",
  display: "swap",
  fallback: ["Impact", "Arial Narrow", "sans-serif"],
});

export const barlow = localFont({
  src: [
    { path: "./fonts/barlow-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "./fonts/barlow-latin-400-italic.woff2", weight: "400", style: "italic" },
    { path: "./fonts/barlow-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "./fonts/barlow-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "./fonts/barlow-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-barlow",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});
