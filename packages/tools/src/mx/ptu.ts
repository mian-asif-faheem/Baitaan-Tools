/**
 * Mexico — PTU (reparto de utilidades), Ley Federal del Trabajo arts. 117–131.
 * The company shares 10% of its taxable income (renta gravable). Half is split by days worked in the
 * year and half by wages earned (art. 123). Each worker's share is capped at three months' wages or the
 * average PTU of the last three years, whichever is better for the worker (art. 127 VIII).
 * ISR: exempt up to 15 days of UMA (LISR art. 93 XIV).
 */
import { MX_2026, type MxRates } from "./rates-2026";

const round2 = (n: number) => Math.round((n + Math.sign(n) * 1e-9) * 100) / 100;
export const PTU_RATE = 0.1;

export interface PtuInput {
  /** The company's taxable income for the year. */
  taxableIncome: number;
  /** Days worked by all participating workers, added up. */
  totalDays: number;
  /** Wages earned by all participating workers in the year. */
  totalWages: number;
  daysWorked: number;
  monthlySalary: number;
  /** PTU received in each of the last three years, if known. */
  averageLast3?: number;
}

export function ptu({ taxableIncome, totalDays, totalWages, daysWorked, monthlySalary, averageLast3 = 0 }: PtuInput, rates: MxRates = MX_2026) {
  if (!(taxableIncome > 0 && totalDays > 0 && totalWages > 0 && monthlySalary > 0)) throw new RangeError("amounts must be positive");
  const days = Math.min(365, Math.max(0, daysWorked));
  const wages = (monthlySalary * 12 * days) / 365;
  if (days > totalDays || wages > totalWages + 0.01) throw new RangeError("the totals must include this worker");
  const fund = round2(taxableIncome * PTU_RATE);
  const byDays = round2((fund / 2 / totalDays) * days);
  const byWages = round2((fund / 2 / totalWages) * wages);
  const uncapped = round2(byDays + byWages);
  const threeMonths = round2(monthlySalary * 3);
  const cap = Math.max(threeMonths, round2(averageLast3));
  const amount = Math.min(uncapped, cap);
  const exemptLimit = round2(rates.uma.daily * 15);
  const exempt = Math.min(amount, exemptLimit);
  return { fund, wages: round2(wages), byDays, byWages, uncapped, threeMonths, cap, capped: uncapped > cap, amount, exempt, taxable: round2(amount - exempt), exemptLimit };
}
