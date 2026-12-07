/**
 * Arthavera 2026 font stack.
 *
 * | Token          | Font                         | Source              | Use                                   |
 * |----------------|------------------------------|---------------------|---------------------------------------|
 * | font-display   | EFCO Brookshire              | local (app/fonts)   | Logo "ARTHAVERA", hero title only     |
 * | font-script    | New Romantics                | local (app/fonts)   | Taglines ("Take the Throne…")         |
 * | font-heading   | Cinzel Decorative            | Google              | Section titles h2–h3                  |
 * | font-serif     | Alegreya                     | Google              | MAIN font: body text, paragraphs      |
 * | font-label     | Alegreya SC                  | Google              | Buttons, labels, nav, badges          |
 *
 * Alegreya is a calligraphic, old-style serif — feels medieval yet built for long-form reading.
 * Alegreya SC (small caps) gives buttons/labels a carved, regal look while staying legible.
 */
import localFont from "next/font/local";
import { Alegreya, Alegreya_SC, Cinzel_Decorative } from "next/font/google";

export const fontDisplay = localFont({
  src: "./fonts/EFCOBrookshire-Regular.ttf",
  variable: "--font-brookshire",
  display: "swap",
  fallback: ["Cinzel Decorative", "Georgia", "serif"],
});
export const fontScript = localFont({
  src: "./fonts/NewRomantics-Regular.ttf",
  variable: "--font-romantics",
  display: "swap",
  fallback: ["Georgia", "serif"],
});
export const fontHeading = Cinzel_Decorative({ variable: "--font-oilvare", subsets: ["latin"], weight: ["400", "700", "900"], display: "swap" });
export const fontSerif = Alegreya({ variable: "--font-alegreya", subsets: ["latin"], weight: ["400", "500", "700", "800"], style: ["normal", "italic"], display: "swap" });
export const fontLabel = Alegreya_SC({ variable: "--font-alegreya-sc", subsets: ["latin"], weight: ["500", "700"], display: "swap" });

export const fontVariables = [fontDisplay, fontScript, fontHeading, fontSerif, fontLabel].map((f) => f.variable).join(" ");
