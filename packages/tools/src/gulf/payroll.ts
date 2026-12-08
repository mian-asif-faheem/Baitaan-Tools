/**
 * Gulf payroll: Saudi GOSI contributions and UAE annual leave pay.
 */
import { round2, serviceLength } from "./index";

/* ───────────── Saudi Arabia: GOSI ─────────────
 * Contributory wage = basic wage + housing allowance, capped at SAR 45,000 a month.
 * Saudi employees: annuities (pension) + SANED 0.75% from each side, occupational hazards 2% from the employer.
 * Non-Saudi employees: occupational hazards 2%, employer only.
 * Existing system (first registered before 3 July 2024): annuities 9% each side.
 * New Social Insurance Law (first registered from 3 July 2024): annuities rise 0.5 points each 1 July,
 * from 9% to 11% in 2028.
 */
export const GOSI = { cap: 45_000, saned: 0.0075, hazards: 0.02 } as const;

export type GosiSystem = "existing" | "new";

/** Annuity rate for each side on a given date. */
export function gosiAnnuityRate(system: GosiSystem, dateIso: string): number {
  if (system === "existing") return 0.09;
  const steps: [string, number][] = [
    ["2028-07-01", 0.11],
    ["2027-07-01", 0.105],
    ["2026-07-01", 0.1],
    ["2025-07-01", 0.095],
  ];
  for (const [from, rate] of steps) if (dateIso >= from) return rate;
  return 0.09;
}

export interface GosiInput {
  basic: number;
  housing?: number;
  /** Other allowances: not contributory, only shown in the net pay. */
  other?: number;
  saudi: boolean;
  system?: GosiSystem;
  /** Date the rates apply to (YYYY-MM-DD). */
  date: string;
}

export interface GosiResult {
  contributoryWage: number;
  capped: boolean;
  annuityRate: number;
  employee: { annuities: number; saned: number; total: number; rate: number };
  employer: { annuities: number; saned: number; hazards: number; total: number; rate: number };
  total: number;
  grossPay: number;
  netPay: number;
}

export function gosi({ basic, housing = 0, other = 0, saudi, system = "existing", date }: GosiInput): GosiResult {
  if (!(basic > 0)) throw new RangeError("basic must be positive");
  const raw = basic + Math.max(0, housing);
  const wage = Math.min(raw, GOSI.cap);
  const annuityRate = saudi ? gosiAnnuityRate(system, date) : 0;
  const saned = saudi ? GOSI.saned : 0;
  const employee = {
    annuities: round2(wage * annuityRate),
    saned: round2(wage * saned),
    total: 0,
    rate: annuityRate + saned,
  };
  employee.total = round2(employee.annuities + employee.saned);
  const employer = {
    annuities: employee.annuities,
    saned: employee.saned,
    hazards: round2(wage * GOSI.hazards),
    total: 0,
    rate: annuityRate + saned + GOSI.hazards,
  };
  employer.total = round2(employer.annuities + employer.saned + employer.hazards);
  const grossPay = round2(raw + Math.max(0, other));
  return {
    contributoryWage: round2(wage),
    capped: raw > GOSI.cap,
    annuityRate,
    employee,
    employer,
    total: round2(employee.total + employer.total),
    grossPay,
    netPay: round2(grossPay - employee.total),
  };
}

/* ───────────── UAE: annual leave (Federal Decree-Law No. 33 of 2021, art. 29) ─────────────
 * 2 days a month after 6 months of service, 30 days a year after the first year; the final,
 * incomplete year is earned in proportion. Leave is paid at the full wage (basic + allowances);
 * unused days paid out on leaving are paid on the basic wage (Cabinet Resolution No. 1 of 2022, art. 19).
 * Daily rate = monthly ÷ 30, as for the gratuity.
 */
export interface UaeLeaveInput {
  basic: number;
  allowances?: number;
  startDate: string;
  endDate: string;
  /** Leave days already taken in the period counted. */
  daysTaken?: number;
  /** Days of leave being taken now (for the leave salary). */
  leaveDays?: number;
}

export interface UaeLeaveResult {
  service: ReturnType<typeof serviceLength>;
  accrued: number;
  unused: number;
  dailyFull: number;
  dailyBasic: number;
  leaveSalary: number;
  encashment: number;
}

export function uaeLeave({ basic, allowances = 0, startDate, endDate, daysTaken = 0, leaveDays = 0 }: UaeLeaveInput): UaeLeaveResult {
  if (!(basic > 0)) throw new RangeError("basic must be positive");
  const service = serviceLength(startDate, endDate);
  const totalMonths = service.years * 12 + service.months;
  let accrued = 0;
  if (totalMonths >= 12) accrued = 30 * service.years + 2.5 * service.months + (30 / 365) * service.days;
  else if (totalMonths >= 6) accrued = 2 * totalMonths;
  accrued = round2(accrued);
  const unused = round2(Math.max(0, accrued - Math.max(0, daysTaken)));
  const dailyFull = round2((basic + Math.max(0, allowances)) / 30);
  const dailyBasic = round2(basic / 30);
  return {
    service,
    accrued,
    unused,
    dailyFull,
    dailyBasic,
    leaveSalary: round2(((basic + Math.max(0, allowances)) / 30) * Math.max(0, leaveDays)),
    encashment: round2((basic / 30) * unused),
  };
}
