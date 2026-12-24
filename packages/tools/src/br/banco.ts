/**
 * Brazil — hour bank (banco de horas), CLT art. 59 §§ 2, 3, 5 and 6.
 * Times are minutes. A shift that ends "before" it starts crossed midnight. At most 10 hours a day.
 * On termination, the positive balance is paid as overtime (at least +50%) on the pay at that date (§ 3).
 */
import { round2 } from "./core";

export interface BankDay {
  start: string;
  end: string;
  /** Break in minutes. */
  pause: number;
  /** A normal working day: its expected hours are owed even if nothing was worked. */
  expected: boolean;
}

/** "08:30" → 510. Empty or invalid → null. */
export function hm(s: string): number | null {
  const m = /^(\d{1,3}):([0-5]\d)$/.exec(s.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** 510 → "8h30", −45 → "−0h45". */
export function hText(min: number) {
  const a = Math.abs(Math.round(min));
  return `${min < 0 && a > 0 ? "−" : ""}${Math.floor(a / 60)}h${String(a % 60).padStart(2, "0")}`;
}

export function workedMinutes(d: Pick<BankDay, "start" | "end" | "pause">) {
  const a = hm(d.start), b = hm(d.end);
  if (a === null || b === null || a === b) return 0;
  return Math.max(0, (b > a ? b - a : b + 1440 - a) - Math.max(0, d.pause || 0));
}

export interface BankInput {
  days: BankDay[];
  /** Expected minutes per working day (480 = 8 h; 528 = 8 h 48 min). */
  target: number;
  /** Balance brought forward, in minutes (may be negative). */
  previous?: number;
  monthlySalary?: number;
  divisor?: number;
  overtimePercent?: number;
}

export function bancoDeHoras({ days, target, previous = 0, monthlySalary = 0, divisor = 210, overtimePercent = 50 }: BankInput) {
  const rows = days.map((d) => {
    const worked = workedMinutes(d);
    return { worked, diff: worked - (d.expected ? target : 0), over10: worked > 600 };
  });
  const worked = rows.reduce((n, r) => n + r.worked, 0);
  const expected = days.filter((d) => d.expected).length * target;
  const balance = previous + worked - expected;
  const hourly = monthlySalary > 0 ? monthlySalary / divisor : 0;
  return { rows, worked, expected, week: worked - expected, balance, over10: rows.some((r) => r.over10), hourly: round2(hourly), payout: balance > 0 ? round2((balance / 60) * hourly * (1 + Math.max(50, overtimePercent) / 100)) : 0 };
}
