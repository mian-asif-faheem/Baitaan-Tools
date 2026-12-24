/**
 * Brazil — pay lost for unjustified absences.
 * Day's pay = monthly salary ÷ 30. An unjustified absence also loses the paid weekly rest (DSR) of that week, and the
 * pay for a holiday in it (Lei 605/1949, arts. 6 and 7). One DSR per week, however many days were missed in it,
 * also with the two weekly rest days of EC 141/2026 (Portaria MTE 2.041/2026, art. 12).
 * Holidays: art. 130 CLT scale by absences in the 12-month period. 13th salary: a month counts with 15 or more
 * days worked (Lei 4.090/1962 art. 1 § 2).
 */
import { round2, type BrRates } from "./core";
import { BR_2026 } from "./rates-2026";
import { feriasDays } from "./ferias";
import { netSalary } from "./index";

export interface FaltasInput {
  monthlySalary: number;
  absences: number;
  /** Different weeks with at least one absence. */
  weeks: number;
  /** Public holidays in those weeks. */
  holidays?: number;
  /** Hours lost to lateness or leaving early (salary ÷ divisor each). */
  lateHours?: number;
  divisor?: number;
  /** Unjustified absences already in this 12-month holiday period, before these. */
  previousAbsences?: number;
  dependents?: number;
}

export function faltas({ monthlySalary, absences, weeks, holidays = 0, lateHours = 0, divisor = 210, previousAbsences = 0, dependents = 0 }: FaltasInput, rates: BrRates = BR_2026) {
  if (!(monthlySalary > 0)) throw new RangeError("monthlySalary must be positive");
  const n = Math.min(30, Math.max(0, Math.floor(absences)));
  const w = Math.min(n, 5, Math.max(n > 0 ? 1 : 0, Math.floor(weeks)));
  const h = n > 0 ? Math.max(0, Math.floor(holidays)) : 0;
  const daily = monthlySalary / 30;
  const daysLost = Math.min(30, n + w + h);
  const absenceCut = round2(daily * n);
  const dsrCut = round2(daily * Math.min(w, 30 - n));
  const holidayCut = round2(daily * Math.max(0, daysLost - n - w));
  const lateCut = round2((monthlySalary / divisor) * Math.max(0, lateHours));
  const total = Math.min(monthlySalary, round2(absenceCut + dsrCut + holidayCut + lateCut));
  const gross = round2(monthlySalary - total);
  const usual = netSalary({ gross: monthlySalary, dependents }, rates).net;
  const net = gross > 0 ? netSalary({ gross, dependents }, rates).net : 0;
  const allAbsences = n + Math.max(0, Math.floor(previousAbsences));
  return { daily: round2(daily), weeks: w, absenceCut, dsrCut, holidayCut, lateCut, total, gross, usual, net, netLoss: round2(usual - net), allAbsences, feriasDays: feriasDays(allAbsences), losesThirteenth: 30 - n < 15 };
}
