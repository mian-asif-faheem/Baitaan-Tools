/**
 * Brazil — FGTS (Lei 8.036/1990).
 * The employer deposits 8% of the monthly pay (2% for apprentices) into the worker's FGTS account,
 * also on the 13th salary and on holiday pay with its one-third bonus (art. 15).
 * The account earns 3% a year plus TR (art. 13); TR has been close to zero, so the projection uses
 * 3% a year, credited monthly, and leaves out TR and the yearly profit distribution.
 * On dismissal without just cause the employer pays a 40% fine on the deposits of that contract
 * (art. 18 §1); on termination by agreement (CLT art. 484-A) the fine is 20% and 80% of the balance
 * can be withdrawn.
 */
const round2 = (n: number) => Math.round((n + Math.sign(n) * 1e-9) * 100) / 100;

export type FgtsExit = "semJustaCausa" | "acordo" | "pedidoDemissao" | "justaCausa";

export interface FgtsInput {
  monthlySalary: number;
  /** Whole months worked in this job. */
  months: number;
  /** Apprentice contracts: 2% instead of 8%. */
  apprentice?: boolean;
  /** Count the deposits on the 13th salary and on holiday pay + 1/3 (default true). */
  includeBonuses?: boolean;
  /** Add 3% a year, credited monthly (default true). */
  withInterest?: boolean;
  /** If known (from the FGTS app), the balance of this job's account: used instead of the projection. */
  knownBalance?: number;
  exit?: FgtsExit;
  /** Worker opted for saque-aniversário: on dismissal only the fine can be withdrawn. */
  saqueAniversario?: boolean;
}

export interface FgtsResult {
  rate: number;
  monthlyDeposit: number;
  /** Deposits over a full year, with the 13th and the holiday bonus when included. */
  yearlyDeposits: number;
  deposits: number;
  interest: number;
  balance: number;
  usedKnownBalance: boolean;
  fineRate: number;
  fine: number;
  /** How much of the balance can be withdrawn on leaving. */
  balanceWithdrawable: number;
  /** Balance withdrawable + fine. */
  totalAvailable: number;
}

export const FGTS_MONTHLY_RATE = Math.pow(1.03, 1 / 12) - 1;

export function fgts(
  {
    monthlySalary,
    months,
    apprentice = false,
    includeBonuses = true,
    withInterest = true,
    knownBalance,
    exit = "semJustaCausa",
    saqueAniversario = false,
  }: FgtsInput,
): FgtsResult {
  if (!(monthlySalary > 0)) throw new RangeError("monthlySalary must be positive");
  const n = Math.max(0, Math.floor(months));
  const rate = apprentice ? 0.02 : 0.08;
  const monthlyDeposit = round2(monthlySalary * rate);
  // 13th salary (one month's pay) and the holiday one-third bonus, spread over the year.
  const yearlyExtra = includeBonuses ? monthlySalary * rate * (1 + 1 / 3) : 0;
  const perMonth = monthlyDeposit + yearlyExtra / 12;
  const yearlyDeposits = round2(monthlyDeposit * 12 + yearlyExtra);
  let projected = 0;
  for (let i = 0; i < n; i++) projected = projected * (withInterest ? 1 + FGTS_MONTHLY_RATE : 1) + perMonth;
  const deposits = round2(perMonth * n);
  const usedKnownBalance = knownBalance !== undefined && knownBalance > 0;
  const balance = round2(usedKnownBalance ? knownBalance! : projected);
  const fineRate = exit === "semJustaCausa" ? 0.4 : exit === "acordo" ? 0.2 : 0;
  const fine = round2(balance * fineRate);
  let share = exit === "semJustaCausa" ? 1 : exit === "acordo" ? 0.8 : 0;
  if (saqueAniversario) share = 0;
  const balanceWithdrawable = round2(balance * share);
  return {
    rate,
    monthlyDeposit,
    yearlyDeposits,
    deposits: usedKnownBalance ? balance : deposits,
    interest: usedKnownBalance ? 0 : round2(projected - perMonth * n),
    balance,
    usedKnownBalance,
    fineRate,
    fine,
    balanceWithdrawable,
    totalAvailable: round2(balanceWithdrawable + fine),
  };
}
