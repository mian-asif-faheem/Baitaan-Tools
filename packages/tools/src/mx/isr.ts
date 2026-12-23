/**
 * Mexico — ISR withheld on wages (sueldos y salarios), art. 96 LISR.
 * SAT's period tables (Anexo 8 RMF) are the monthly tarifa divided by 30.4 and multiplied by the
 * days of the period, so every period is computed from the monthly table with the factor days ÷ 30.4.
 * Subsidio para el empleo (decree DOF 31 Dec 2025) is scaled the same way.
 */
import { MX_2026, type MxRates } from "./rates-2026";

const round2 = (n: number) => Math.round((n + Math.sign(n) * 1e-9) * 100) / 100;

export type IsrPeriod = "mensual" | "quincenal" | "decenal" | "semanal" | "diario";
export const ISR_PERIOD_DAYS: Record<IsrPeriod, number> = { mensual: 30.4, quincenal: 15, decenal: 10, semanal: 7, diario: 1 };

export interface IsrInput {
  /** Taxable income for the period (gross wage minus exempt items). */
  income: number;
  period?: IsrPeriod;
  /** Use the northern border minimum wage for the minimum-wage exemption. */
  frontera?: boolean;
}

export interface IsrResult {
  period: IsrPeriod;
  days: number;
  income: number;
  /** The tarifa row for this period: lower limit, upper limit (null = no limit), fixed fee, rate. */
  row: { lower: number; upper: number | null; fixed: number; rate: number };
  excess: number;
  marginalTax: number;
  isrBeforeSubsidio: number;
  subsidio: number;
  isr: number;
  /** ISR ÷ income. */
  effectiveRate: number;
  net: number;
  minimumWageExempt: boolean;
}

/** The monthly tarifa scaled to a period of `days` days. */
export function isrTable(days: number, rates: MxRates = MX_2026) {
  const k = days / rates.daysPerMonth;
  const rows = rates.isrMonthly;
  return rows.map((r, i) => ({
    lower: round2(r.lower * k),
    upper: i + 1 < rows.length ? round2((rows[i + 1].lower - 0.01) * k) : null,
    fixed: round2(r.fixed * k),
    rate: r.rate,
  }));
}

export function calculoIsr({ income, period = "mensual", frontera = false }: IsrInput, rates: MxRates = MX_2026): IsrResult {
  if (!(income > 0)) throw new RangeError("income must be positive");
  const days = ISR_PERIOD_DAYS[period];
  const k = days / rates.daysPerMonth;
  const table = isrTable(days, rates);
  let row = table[0];
  for (const r of table) if (income >= r.lower) row = r;
  const minWage = frontera ? rates.minimumWage.frontera : rates.minimumWage.general;
  // A month is paid as daily × 30, × 30.4 or × 365 ÷ 12 (CONASAMI's monthly figure), and a fortnight as half of that.
  const wageDays = period === "mensual" ? 365 / 12 : period === "quincenal" ? 365 / 24 : days;
  const minimumWageExempt = income <= minWage * wageDays + 0.01;
  const excess = round2(Math.max(0, income - row.lower));
  const marginalTax = round2(excess * row.rate);
  const isrBeforeSubsidio = minimumWageExempt ? 0 : round2(row.fixed + marginalTax);
  const subsidio =
    !minimumWageExempt && income <= rates.subsidio.incomeCeiling * k
      ? round2(Math.min(rates.subsidio.monthly * k, isrBeforeSubsidio))
      : 0;
  const isr = round2(isrBeforeSubsidio - subsidio);
  return {
    period,
    days,
    income,
    row,
    excess,
    marginalTax,
    isrBeforeSubsidio,
    subsidio,
    isr,
    effectiveRate: isr / income,
    net: round2(income - isr),
    minimumWageExempt,
  };
}
