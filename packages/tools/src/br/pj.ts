/**
 * Brazil — CLT vs PJ (service company in the Simples Nacional), yearly take-home pay.
 * Simples: Lei Complementar 123/2006, annexes III and V. Effective rate = (RBT12 × rate − deduction) / RBT12.
 * Fator R (art. 18 § 5-J): payroll of 12 months, including pró-labore, ÷ revenue of 12 months; 28% or more → annex III.
 * Pró-labore: 11% INSS up to the ceiling, and IRRF by the monthly table. The employer INSS is inside the DAS.
 * Profit is free of income tax for the partner up to R$ 50,000 a month from one company; above that, 10% is
 * withheld on the whole payment (Lei 15.270/2025, which Receita Federal also applies to the Simples).
 */
import { BR_2026 } from "./rates-2026";
import { irrf, round2, type BrRates } from "./core";
import { netSalary } from "./index";
import { decimoTerceiro } from "./decimo";
import { ferias } from "./ferias";

type Band = { upTo: number; rate: number; deduct: number };
export const SIMPLES: Record<"III" | "V", Band[]> = {
  III: [
    { upTo: 180_000, rate: 0.06, deduct: 0 },
    { upTo: 360_000, rate: 0.112, deduct: 9_360 },
    { upTo: 720_000, rate: 0.135, deduct: 17_640 },
    { upTo: 1_800_000, rate: 0.16, deduct: 35_640 },
    { upTo: 3_600_000, rate: 0.21, deduct: 125_640 },
    { upTo: 4_800_000, rate: 0.33, deduct: 648_000 },
  ],
  V: [
    { upTo: 180_000, rate: 0.155, deduct: 0 },
    { upTo: 360_000, rate: 0.18, deduct: 4_500 },
    { upTo: 720_000, rate: 0.195, deduct: 9_900 },
    { upTo: 1_800_000, rate: 0.205, deduct: 17_100 },
    { upTo: 3_600_000, rate: 0.23, deduct: 62_100 },
    { upTo: 4_800_000, rate: 0.305, deduct: 540_000 },
  ],
};
export const FATOR_R = 0.28;
export const PROFIT_WITHHOLDING_ABOVE = 50_000;

export function simplesEffectiveRate(revenue12: number, annex: "III" | "V") {
  if (!(revenue12 > 0) || revenue12 > 4_800_000) throw new RangeError("revenue must be up to R$ 4.8 million a year");
  const b = SIMPLES[annex].find((x) => revenue12 <= x.upTo)!;
  return (revenue12 * b.rate - b.deduct) / revenue12;
}

/** fatorR: raise the pró-labore to 28% · minimo: activity subject to Fator R, minimum pró-labore · anexoIII: always annex III. */
export type PjRegime = "fatorR" | "minimo" | "anexoIII";

export interface PjInput {
  /** Amount invoiced in each month worked. */
  monthlyBilling: number;
  /** Months invoiced in the year (11 = one month off). */
  months?: number;
  regime?: PjRegime;
  accountant?: number;
}

export function pjYear({ monthlyBilling, months = 12, regime = "fatorR", accountant = 0 }: PjInput, rates: BrRates = BR_2026) {
  if (!(monthlyBilling > 0)) throw new RangeError("monthlyBilling must be positive");
  const revenue = round2(monthlyBilling * months);
  const min = rates.minimumWage;
  const proLabore = round2(regime === "fatorR" ? Math.max(min, Math.ceil(((revenue * FATOR_R) / 12) * 100 - 1e-6) / 100) : min);
  const annex: "III" | "V" = regime === "anexoIII" || (proLabore * 12) / revenue >= FATOR_R - 1e-9 ? "III" : "V";
  const effectiveRate = simplesEffectiveRate(revenue, annex);
  const das = round2(revenue * effectiveRate);
  const ceiling = rates.inss[rates.inss.length - 1].upTo;
  const inssMonth = round2(Math.min(proLabore, ceiling) * 0.11);
  const irMonth = irrf({ taxable: proLabore, inss: inssMonth }, rates).irrf;
  const inss = round2(inssMonth * 12), ir = round2(irMonth * 12), accounting = round2(accountant * 12);
  const profitMonth = Math.max(0, (revenue - das - accounting - proLabore * 12) / 12);
  const withholding = profitMonth > PROFIT_WITHHOLDING_ABOVE ? round2(profitMonth * 0.1 * 12) : 0;
  return { revenue, annex, effectiveRate, das, proLabore, inss, ir, accounting, withholding, net: round2(revenue - das - inss - ir - accounting - withholding) };
}

export interface CltInput {
  gross: number;
  /** Monthly value of benefits (meal voucher, health plan…) that a PJ would pay out of pocket. */
  benefits?: number;
  dependents?: number;
  includeFgts?: boolean;
}

export function cltYear({ gross, benefits = 0, dependents = 0, includeFgts = true }: CltInput, rates: BrRates = BR_2026) {
  const month = netSalary({ gross, dependents }, rates).net;
  const salaries = round2(month * 11);
  const holiday = ferias({ monthlySalary: gross, dependents }, rates).net;
  const thirteenth = decimoTerceiro({ monthlySalary: gross, monthsWorked: 12, dependents }, rates).net;
  // 8% on 12 salaries, the 13th and the holiday third.
  const fgts = includeFgts ? round2(gross * 0.08 * (13 + 1 / 3)) : 0;
  const perks = round2(benefits * 12);
  return { month, salaries, holiday, thirteenth, fgts, perks, net: round2(salaries + holiday + thirteenth + fgts + perks) };
}

/** Monthly invoice at which the PJ's yearly take-home equals the CLT package. */
export function pjEquivalent(target: number, opts: Omit<PjInput, "monthlyBilling">, rates: BrRates = BR_2026) {
  const months = opts.months ?? 12;
  let lo = 1, hi = 4_800_000 / months;
  if (pjYear({ ...opts, monthlyBilling: hi }, rates).net < target) return null;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (pjYear({ ...opts, monthlyBilling: mid }, rates).net < target) lo = mid;
    else hi = mid;
  }
  return Math.ceil(hi - 0.005);
}
