import { describe, expect, it } from "vitest";
import { calculoIsr, isrMensual, sueldoNeto } from "../src/mx";
import { fgts } from "../src/br";
import { addWorkingDays, brHolidays, holidaysBetween, mxHolidays, workingDays } from "../src/holidays";
import { gosi, gosiAnnuityRate, uaeLeave } from "../src/gulf/payroll";

describe("Mexico ISR", () => {
  it("monthly 15,000 matches the tarifa by hand and the net-salary tool", () => {
    const r = calculoIsr({ income: 15000 });
    expect(r.row.lower).toBe(14644.65);
    expect(r.excess).toBe(355.35);
    expect(r.isr).toBe(1402.82);
    expect(r.isr).toBe(sueldoNeto({ monthlyGross: 15000 }).isr);
  });
  it("applies the subsidio up to the ceiling", () => {
    const r = calculoIsr({ income: 10000 });
    expect(r.isrBeforeSubsidio).toBe(729.02);
    expect(r.subsidio).toBe(535.65);
    expect(r.isr).toBe(193.37);
  });
  it("minimum wage is exempt", () => {
    expect(calculoIsr({ income: 315.04 * 30.4 }).isr).toBe(0);
  });
  it("quincenal equals the monthly tarifa scaled by 15/30.4", () => {
    const k = 15 / 30.4;
    const r = calculoIsr({ income: 7500, period: "quincenal" });
    expect(Math.abs(r.isr - isrMensual(7500 / k) * k)).toBeLessThan(0.05);
  });
});

describe("Brazil FGTS", () => {
  it("12 months at BRL 3,000 without interest", () => {
    const r = fgts({ monthlySalary: 3000, months: 12, withInterest: false });
    expect(r.monthlyDeposit).toBe(240);
    expect(r.yearlyDeposits).toBe(3200);
    expect(r.balance).toBe(3200);
    expect(r.fine).toBe(1280);
    expect(r.totalAvailable).toBe(4480);
  });
  it("interest adds to the balance", () => {
    expect(fgts({ monthlySalary: 3000, months: 60 }).interest).toBeGreaterThan(0);
  });
  it("agreement: 20% fine, 80% of the balance", () => {
    const r = fgts({ monthlySalary: 3000, months: 1, knownBalance: 10000, exit: "acordo" });
    expect(r.fine).toBe(2000);
    expect(r.balanceWithdrawable).toBe(8000);
  });
  it("resignation and saque-aniversário", () => {
    expect(fgts({ monthlySalary: 3000, months: 12, exit: "pedidoDemissao" }).totalAvailable).toBe(0);
    const s = fgts({ monthlySalary: 3000, months: 12, withInterest: false, saqueAniversario: true });
    expect(s.balanceWithdrawable).toBe(0);
    expect(s.fine).toBe(1280);
  });
});

describe("Holidays and working days", () => {
  it("Mexico 2027", () => {
    expect(mxHolidays(2027).map((h) => h.date)).toEqual([
      "2027-01-01", "2027-02-01", "2027-03-15", "2027-05-01", "2027-06-06", "2027-09-16", "2027-11-15", "2027-12-25",
    ]);
    expect(mxHolidays(2030).some((h) => h.date === "2030-10-01")).toBe(true);
  });
  it("Brazil 2027, with Easter on 28 March", () => {
    const b = brHolidays(2027);
    expect(b.filter((h) => !h.optional)).toHaveLength(10);
    expect(b.find((h) => h.name.en === "Good Friday")!.date).toBe("2027-03-26");
    expect(b.find((h) => h.name.en === "Corpus Christi")!.date).toBe("2027-05-27");
  });
  it("January 2027 in Mexico has 20 working days", () => {
    const r = workingDays("2027-01-01", "2027-01-31", { holidays: holidaysBetween("mx", "2027-01-01", "2027-01-31") });
    expect(r.weekendDays).toBe(10);
    expect(r.holidays).toHaveLength(1);
    expect(r.workingDays).toBe(20);
  });
  it("adds working days over Christmas in Brazil", () => {
    expect(addWorkingDays("2027-12-23", 2, { holidays: brHolidays(2027) })).toBe("2027-12-27");
  });
});

describe("Saudi GOSI", () => {
  it("annuity steps for the new system", () => {
    expect(gosiAnnuityRate("new", "2025-06-30")).toBe(0.09);
    expect(gosiAnnuityRate("new", "2026-12-08")).toBe(0.1);
    expect(gosiAnnuityRate("new", "2028-07-01")).toBe(0.11);
    expect(gosiAnnuityRate("existing", "2028-07-01")).toBe(0.09);
  });
  it("Saudi employee, existing system", () => {
    const r = gosi({ basic: 10000, housing: 2500, saudi: true, date: "2026-12-08" });
    expect(r.employee.total).toBe(1218.75);
    expect(r.employer.total).toBe(1468.75);
  });
  it("Saudi employee, new system", () => {
    const r = gosi({ basic: 10000, housing: 2500, saudi: true, system: "new", date: "2026-12-08" });
    expect(r.employee.total).toBe(1343.75);
    expect(r.employer.total).toBe(1593.75);
  });
  it("non-Saudi and the cap", () => {
    const r = gosi({ basic: 10000, housing: 2500, saudi: false, date: "2026-12-08" });
    expect(r.employee.total).toBe(0);
    expect(r.employer.total).toBe(250);
    expect(gosi({ basic: 50000, saudi: true, date: "2026-12-08" }).contributoryWage).toBe(45000);
  });
});

describe("UAE annual leave", () => {
  it("accrual, leave salary and encashment", () => {
    const r = uaeLeave({ basic: 8000, allowances: 4000, startDate: "2024-01-01", endDate: "2026-12-08", daysTaken: 50, leaveDays: 30 });
    expect(r.accrued).toBe(88.08);
    expect(r.unused).toBe(38.08);
    expect(r.leaveSalary).toBe(12000);
    expect(r.encashment).toBe(10154.67);
  });
  it("2 days a month between 6 and 12 months; none before 6", () => {
    expect(uaeLeave({ basic: 6000, startDate: "2026-04-01", endDate: "2026-12-08" }).accrued).toBe(16);
    expect(uaeLeave({ basic: 6000, startDate: "2026-07-01", endDate: "2026-12-08" }).accrued).toBe(0);
  });
});

describe("Rounding to cents", () => {
  it("rounds half up despite binary floats (INSS on the minimum wage)", async () => {
    const { inss } = await import("../src/br");
    expect(inss(1621)).toBe(121.58);
  });
});
