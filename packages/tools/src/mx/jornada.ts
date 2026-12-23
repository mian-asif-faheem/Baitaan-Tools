/**
 * Mexico — weekly working hours and overtime, Ley Federal del Trabajo as amended (DOF 1 May 2026).
 * - Ordinary week (art. 59 and second transitory article): 48 h in 2026, 46 in 2027, 44 in 2028, 42 in 2029, 40 from 2030.
 * - Daily maximum (art. 61): 8 h day shift, 7 h night, 7.5 h mixed. Over six days that is 42 h (night) and 45 h (mixed),
 *   so those shifts only shrink once the general limit drops below them.
 * - Double pay (art. 66): up to 9 h a week in 2026 and 2027, 10 in 2028, 11 in 2029, 12 from 2030 (fourth transitory
 *   article); at most 4 h a day on 4 days a week.
 * - Triple pay (art. 68): hours above that, which may not exceed 4 a week.
 * The hourly wage is the daily wage divided by the daily hours of the shift, as payroll does.
 */
const round2 = (n: number) => Math.round((n + Math.sign(n) * 1e-9) * 100) / 100;

export type Shift = "diurna" | "mixta" | "nocturna";
export const JORNADA_YEARS = [2026, 2027, 2028, 2029, 2030] as const;

const WEEK: Record<number, number> = { 2026: 48, 2027: 46, 2028: 44, 2029: 42, 2030: 40 };
const DOUBLE_CAP: Record<number, number> = { 2026: 9, 2027: 9, 2028: 10, 2029: 11, 2030: 12 };
export const SHIFT_DAILY_HOURS: Record<Shift, number> = { diurna: 8, mixta: 7.5, nocturna: 7 };
export const TRIPLE_WEEKLY_LIMIT = 4;

const clampYear = (y: number) => Math.min(2030, Math.max(2026, Math.trunc(y)));

export function jornadaLimits(year: number, shift: Shift = "diurna") {
  const y = clampYear(year);
  return { week: Math.min(WEEK[y], SHIFT_DAILY_HOURS[shift] * 6), doubleCap: DOUBLE_CAP[y], tripleCap: TRIPLE_WEEKLY_LIMIT };
}

export interface JornadaInput {
  dailySalary: number;
  /** Hours actually worked in the week. */
  hoursWorked: number;
  year: number;
  shift?: Shift;
  /** Weekly hours in the contract, if lower than the legal maximum. */
  contractHours?: number;
}

export function jornada({ dailySalary, hoursWorked, year, shift = "diurna", contractHours }: JornadaInput) {
  if (!(dailySalary > 0)) throw new RangeError("dailySalary must be positive");
  if (!(hoursWorked >= 0 && hoursWorked <= 112)) throw new RangeError("hoursWorked must be 0–112");
  const lim = jornadaLimits(year, shift);
  const ordinaryLimit = contractHours && contractHours > 0 ? Math.min(contractHours, lim.week) : lim.week;
  const overtime = Math.max(0, hoursWorked - ordinaryLimit);
  const doubleHours = Math.min(overtime, lim.doubleCap);
  const tripleHours = overtime - doubleHours;
  const hourly = dailySalary / SHIFT_DAILY_HOURS[shift];
  const doublePay = round2(doubleHours * hourly * 2);
  const triplePay = round2(tripleHours * hourly * 3);
  const weeklySalary = round2(dailySalary * 7);
  const overtimePay = round2(doublePay + triplePay);
  return {
    legalWeek: lim.week,
    ordinaryLimit,
    ordinaryHours: Math.min(hoursWorked, ordinaryLimit),
    overtime: round2(overtime),
    doubleHours: round2(doubleHours),
    tripleHours: round2(tripleHours),
    hourly: round2(hourly),
    doublePay,
    triplePay,
    overtimePay,
    weeklySalary,
    weeklyTotal: round2(weeklySalary + overtimePay),
    /** More overtime than the law allows: the hours are still owed, but nobody has to work them. */
    overLegalMax: tripleHours > lim.tripleCap + 1e-9,
  };
}
