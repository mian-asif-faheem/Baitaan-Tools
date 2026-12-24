import type { BrRates } from "./core";
import { BR_2026 } from "./rates-2026";
/**
 * Brazil 2027. Minimum wage: Decreto 13.219/2026, in force 1 Jan 2027. The first INSS band always ends at the
 * minimum wage (EC 103/2019, art. 28), so it moves with it.
 * Still the last published figures, to replace in January: the other INSS bands and the ceiling (Portaria
 * Interministerial MPS/MF, after the December INPC), and the IRRF table if it changes.
 */
export const BR_2027: BrRates = {
  ...BR_2026,
  year: 2027,
  minimumWage: 1743.0,
  inss: BR_2026.inss.map((b, i) => (i === 0 ? { ...b, upTo: 1743.0 } : { ...b })),
};

/** The rates in force on a date (yyyy-mm-dd). */
export const brRatesOn = (iso: string): BrRates => (iso >= "2027-01-01" ? BR_2027 : BR_2026);
