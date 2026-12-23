import { MX_2026, type MxRates } from "./rates-2026";
/**
 * Mexico 2027. Only the minimum wage has changed so far: CONASAMI resolution, DOF 21 Dec 2026, in force 1 Jan 2027.
 * Still on the last published figures, to check in January:
 * - ISR tarifa: Anexo 8 RMF 2027 (expected unchanged: inflation since the last update is under the 10% of art. 152 LISR).
 * - UMA: INEGI publishes it in January, in force 1 Feb 2027.
 * - Subsidio para el empleo: decree of 31 Dec 2025 until a new one is published.
 */
export const MX_2027: MxRates = {
  ...MX_2026,
  year: 2027,
  minimumWage: { general: 348.12, frontera: 462.91 },
};

/** The rates in force on a date (yyyy-mm-dd). */
export const mxRatesOn = (iso: string): MxRates => (iso >= "2027-01-01" ? MX_2027 : MX_2026);
