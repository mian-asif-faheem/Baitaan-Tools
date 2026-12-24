import { describe, expect, it } from "vitest";
import { MX_2026, MX_2027, calculoIsr, finiquito, jornada, jornadaLimits, mxRatesOn, ptu, sueldoNeto } from "../src/mx";
import { BR_2026, BR_2027, brRatesOn, netSalary, rescisao, bancoDeHoras, cltYear, faltas, fullTimeWeek, hText, horasExtras, hm, pjEquivalent, pjYear, simplesEffectiveRate, workedMinutes } from "../src/br";
import { gulfHolidays, gulfHolidaysBetween, GULF_WEEKEND } from "../src/holidays/gulf";
import { workingDays } from "../src/holidays";

describe("MX jornada 2027", () => {
  it("weekly limits by year and shift", () => {
    expect([2026, 2027, 2028, 2029, 2030].map((y) => jornadaLimits(y).week)).toEqual([48, 46, 44, 42, 40]);
    expect([2026, 2027, 2028, 2029, 2030].map((y) => jornadaLimits(y).doubleCap)).toEqual([9, 9, 10, 11, 12]);
    expect([2026, 2027, 2028, 2029, 2030].map((y) => jornadaLimits(y, "mixta").week)).toEqual([45, 45, 44, 42, 40]);
    expect([2026, 2027, 2028, 2029, 2030].map((y) => jornadaLimits(y, "nocturna").week)).toEqual([42, 42, 42, 42, 40]);
  });
  it("published example: 48 h in 2027 at 315.04 a day = 2 double hours, 157.52", () => {
    const r = jornada({ dailySalary: 315.04, hoursWorked: 48, year: 2027 });
    expect(r.doubleHours).toBe(2);
    expect(r.overtimePay).toBeCloseTo(157.52, 2);
    expect(jornada({ dailySalary: 315.04, hoursWorked: 48, year: 2026 }).overtimePay).toBe(0);
  });
  it("above the double cap is triple, and flags more than 4", () => {
    const r = jornada({ dailySalary: 400, hoursWorked: 58, year: 2027 });
    expect([r.doubleHours, r.tripleHours, r.overLegalMax]).toEqual([9, 3, false]);
    expect(r.overtimePay).toBe(9 * 100 + 3 * 150);
    expect(jornada({ dailySalary: 400, hoursWorked: 60, year: 2027 }).overLegalMax).toBe(true);
  });
  it("a shorter contract starts overtime earlier, a longer one doesn't delay it", () => {
    expect(jornada({ dailySalary: 400, hoursWorked: 45, year: 2027, contractHours: 40 }).overtime).toBe(5);
    expect(jornada({ dailySalary: 400, hoursWorked: 48, year: 2027, contractHours: 48 }).overtime).toBe(2);
  });
});

describe("MX PTU", () => {
  const base = { taxableIncome: 2_000_000, totalDays: 7300, totalWages: 2_880_000, daysWorked: 365, monthlySalary: 12_000 };
  it("equal workers get an equal share", () => {
    const r = ptu(base);
    expect([r.fund, r.byDays, r.byWages, r.amount]).toEqual([200_000, 5000, 5000, 10_000]);
    expect(r.exempt).toBe(1759.65);
  });
  it("caps at three months or the 3-year average, the better one", () => {
    expect(ptu({ ...base, taxableIncome: 20_000_000 }).amount).toBe(36_000);
    expect(ptu({ ...base, taxableIncome: 20_000_000, averageLast3: 50_000 }).amount).toBe(50_000);
  });
  it("rejects totals smaller than the worker", () => {
    expect(() => ptu({ ...base, totalWages: 1000 })).toThrow();
  });
});

describe("BR CLT vs PJ", () => {
  it("Simples effective rates", () => {
    expect(simplesEffectiveRate(120_000, "III")).toBeCloseTo(0.06);
    expect(simplesEffectiveRate(240_000, "III")).toBeCloseTo((240_000 * 0.112 - 9360) / 240_000);
    expect(simplesEffectiveRate(180_000, "V")).toBeCloseTo(0.155);
    // The bands join without a jump.
    for (const a of ["III", "V"] as const) for (const x of [180_000, 360_000, 720_000, 1_800_000]) {
      expect(simplesEffectiveRate(x, a)).toBeCloseTo(simplesEffectiveRate(x + 0.01, a), 4);
    }
  });
  it("Fator R decides the annex", () => {
    expect(pjYear({ monthlyBilling: 10_000 }).annex).toBe("III");
    expect(pjYear({ monthlyBilling: 10_000 }).proLabore).toBe(2800);
    expect(pjYear({ monthlyBilling: 10_000, regime: "minimo" }).annex).toBe("V");
    expect(pjYear({ monthlyBilling: 5_000, regime: "minimo" }).annex).toBe("III"); // 1,621 is over 28%
  });
  it("adds up by hand: R$ 10,000 with Fator R", () => {
    const r = pjYear({ monthlyBilling: 10_000 });
    expect(r.das).toBe(7200);
    expect(r.inss).toBe(3696);
    expect(r.ir).toBe(0);
    expect(r.net).toBe(109_104);
  });
  it("withholds 10% of the whole profit only above R$ 50,000 a month", () => {
    expect(pjYear({ monthlyBilling: 80_000 }).withholding).toBe(0);
    const r = pjYear({ monthlyBilling: 100_000 });
    const profit = r.revenue - r.das - r.proLabore * 12;
    expect(profit / 12).toBeGreaterThan(50_000);
    expect(r.withholding).toBeCloseTo(profit * 0.1, 1);
  });
  it("the equivalent invoice gives the same yearly net", () => {
    const c = cltYear({ gross: 6000, benefits: 800 });
    const m = pjEquivalent(c.net, { accountant: 300 })!;
    expect(pjYear({ monthlyBilling: m, accountant: 300 }).net).toBeGreaterThanOrEqual(c.net);
    expect(pjYear({ monthlyBilling: m - 2, accountant: 300 }).net).toBeLessThan(c.net);
  });
});

describe("BR faltas", () => {
  it("one absence costs the day and the DSR", () => {
    const r = faltas({ monthlySalary: 3000, absences: 1, weeks: 1 });
    expect([r.absenceCut, r.dsrCut, r.total]).toEqual([100, 100, 200]);
  });
  it("two in one week lose one DSR; in two weeks, two", () => {
    expect(faltas({ monthlySalary: 3000, absences: 2, weeks: 1 }).total).toBe(300);
    expect(faltas({ monthlySalary: 3000, absences: 2, weeks: 2 }).total).toBe(400);
    expect(faltas({ monthlySalary: 3000, absences: 1, weeks: 1, holidays: 1 }).total).toBe(300);
  });
  it("never takes more than the salary; affects holidays and 13th", () => {
    expect(faltas({ monthlySalary: 3000, absences: 30, weeks: 5, holidays: 2 }).total).toBe(3000);
    expect(faltas({ monthlySalary: 3000, absences: 2, weeks: 1, previousAbsences: 4 }).feriasDays).toBe(24);
    expect(faltas({ monthlySalary: 3000, absences: 15, weeks: 3 }).losesThirteenth).toBe(false);
    expect(faltas({ monthlySalary: 3000, absences: 16, weeks: 4 }).losesThirteenth).toBe(true);
  });
});

describe("BR banco de horas", () => {
  it("parses and formats", () => {
    expect([hm("08:30"), hm(""), hText(510), hText(-45)]).toEqual([510, null, "8h30", "−0h45"]);
    expect(workedMinutes({ start: "22:00", end: "06:00", pause: 60 })).toBe(420);
  });
  it("credits, debits and pays out", () => {
    const d = (start: string, end: string, expected = true) => ({ start, end, pause: 60, expected });
    const r = bancoDeHoras({ days: [d("08:00", "18:30"), d("08:00", "17:00"), d("", ""), d("09:00", "13:00", false)], target: 480, previous: 600, monthlySalary: 2200, divisor: 220 });
    expect(r.rows.map((x) => x.diff)).toEqual([90, 0, -480, 180]);
    expect(r.balance).toBe(600 - 210);
    expect(r.payout).toBe(97.5); // 6.5 h × 10 × 1.5
  });
});

describe("Gulf working days", () => {
  it("Saudi private sector 2027: 10 days off, 4 occasions", () => {
    const h = gulfHolidays("sa", 2027);
    expect(h.length).toBe(10);
    expect(h.map((x) => x.date)).toContain("2027-03-09");
    expect(h[h.length - 1].date).toBe("2027-09-23");
  });
  it("UAE 2027 lists every occasion once", () => {
    const h = gulfHolidays("ae", 2027);
    expect(new Set(h.map((x) => x.date)).size).toBe(h.length);
    expect(new Set(h.map((x) => x.name.en)).size).toBe(7);
  });
  it("a plain week has five working days in both countries", () => {
    for (const c of ["sa", "ae"] as const)
      expect(workingDays("2027-01-10", "2027-01-16", { weekend: GULF_WEEKEND[c].two, holidays: gulfHolidaysBetween(c, "2027-01-10", "2027-01-16") }).workingDays).toBe(5);
  });
});

describe("MX minimum wage 2027", () => {
  it("changes on 1 January 2027 and nothing else does yet", () => {
    expect(mxRatesOn("2026-12-31").minimumWage).toEqual({ general: 315.04, frontera: 440.87 });
    expect(mxRatesOn("2027-01-01").minimumWage).toEqual({ general: 348.12, frontera: 462.91 });
    expect(MX_2027.isrMonthly).toEqual(MX_2026.isrMonthly);
    expect(MX_2027.uma).toEqual(MX_2026.uma);
  });
  it("finiquito caps the seniority premium by the last day's wage", () => {
    const f = (startDate: string, endDate: string, frontera = false) =>
      finiquito({ dailySalary: 2000, startDate, endDate, motivo: "despidoJustificado", frontera }).liquidacion[0];
    const a = f("2026-01-01", "2026-12-31"), b = f("2026-01-02", "2027-01-01"), c = f("2026-01-02", "2027-01-01", true);
    expect(a.amount).toBeCloseTo(12 * 630.08, 2);
    expect(b.amount).toBeCloseTo(12 * 696.24, 2);
    expect(c.amount).toBeCloseTo(12 * 925.82, 2);
  });
  it("every way of writing a minimum-wage month is exempt, and a peso more isn't", () => {
    for (const [r, w] of [[MX_2026, 315.04], [MX_2027, 348.12]] as const) {
      for (const m of [w * 30, w * 30.4, Math.round(((w * 365) / 12) * 100) / 100]) {
        expect(sueldoNeto({ monthlyGross: m }, r).net).toBeCloseTo(m, 2);
        expect(calculoIsr({ income: m }, r).isr).toBe(0);
      }
      expect(sueldoNeto({ monthlyGross: (w * 365) / 12 + 1 }, r).minimumWageExempt).toBe(false);
    }
    expect(calculoIsr({ income: 10_588.65 }, MX_2027).isr).toBe(0);
    expect(calculoIsr({ income: 5294.32, period: "quincenal" }, MX_2027).isr).toBe(0);
    expect(calculoIsr({ income: 10_588.65 }, MX_2026).isr).toBeGreaterThan(0);
  });
});

describe("BR shorter week (EC 141/2026)", () => {
  it("44, 42 and 40 hours by date", () => {
    expect(["2026-12-15", "2026-12-16", "2027-12-15", "2027-12-16"].map((d) => fullTimeWeek(d).divisor)).toEqual([220, 210, 210, 200]);
  });
  it("hourly minimum matches the decrees: 7.37, 7.72, 8.30, 8.72", () => {
    const h = (s: number, d: number) => horasExtras({ monthlySalary: s, divisor: d }).hourly;
    expect([h(1621, 220), h(1621, 210), h(1743, 210), h(1743, 200)]).toEqual([7.37, 7.72, 8.3, 8.72]);
  });
  it("overtime reflex on the rest days is one sixth", () => {
    const r = horasExtras({ monthlySalary: 2100, hours50: 10, hours100: 4 });
    expect([r.hourly, r.he50, r.he100, r.dsr, r.total]).toEqual([10, 150, 80, 38.33, 268.33]);
  });
  it("a full-time hour late costs 1/210", () => {
    expect(faltas({ monthlySalary: 2100, absences: 0, weeks: 0, lateHours: 2 }).lateCut).toBe(20);
  });
});

describe("BR minimum wage 2027", () => {
  it("applies from 1 January 2027", () => {
    expect([brRatesOn("2026-12-31").minimumWage, brRatesOn("2027-01-01").minimumWage]).toEqual([1621, 1743]);
    expect(BR_2027.inss.slice(1)).toEqual(BR_2026.inss.slice(1));
  });
  it("published net: 1,743 → 1,612.27 in 2027 and 1,610.44 by the 2026 table", () => {
    expect(netSalary({ gross: 1743 }, BR_2027).net).toBe(1612.27);
    expect(netSalary({ gross: 1743 }).net).toBe(1610.44);
    expect(netSalary({ gross: 5000 }, BR_2027).irrf).toBe(0);
  });
  it("PJ minimum pró-labore and termination pay follow the year", () => {
    expect(pjYear({ monthlyBilling: 10000, regime: "minimo" }, BR_2027).proLabore).toBe(1743);
    const d = (endDate: string) => rescisao({ monthlySalary: 3000, startDate: "2024-01-01", endDate, tipo: "justaCausa" }).deductions[0].amount;
    expect(d("2026-12-31") - d("2027-01-31")).toBeCloseTo(1.83, 2);
  });
});
