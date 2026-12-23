/**
 * Private-sector public holidays in Saudi Arabia and the UAE. Islamic dates follow the Umm al-Qura calendar and are
 * confirmed by moon sighting.
 * Saudi Arabia: Labour Law art. 112 and its regulations: Founding Day, Eid al-Fitr (4 days from the day after
 * 29 Ramadan), Eid al-Adha (4 days from Arafah), National Day. Rest days are Friday and usually Saturday.
 * UAE: Cabinet Resolution No. 27 of 2024. Weekend Saturday and Sunday.
 */
import { hijriMonthLength, toGregorian, toHijri } from "../hijri/index";
import { parseIso, type Holiday } from "./index";

const DAY = 86_400_000;
export type GulfCountry = "sa" | "ae";
export const GULF_WEEKEND: Record<GulfCountry, { two: number[]; one: number[] }> = {
  sa: { two: [5, 6], one: [5] },
  ae: { two: [6, 0], one: [0] },
};
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

function run(start: number, days: number, local: string, en: string): Holiday[] {
  return Array.from({ length: days }, (_, i) => ({ date: iso(start + i * DAY), name: { local, en } }));
}

export function gulfHolidays(country: GulfCountry, y: number): Holiday[] {
  const g = (m: number, d: number) => Date.UTC(y, m - 1, d);
  const out: Holiday[] = [];
  const h1 = toHijri(new Date(g(1, 1))).year, h2 = toHijri(new Date(g(12, 31))).year;
  for (let h = h1; h <= h2; h++) {
    const at = (month: number, day: number) => toGregorian({ year: h, month, day }).getTime();
    if (country === "sa") {
      out.push(...run(at(9, 29) + DAY, 4, "عيد الفطر", "Eid al-Fitr"), ...run(at(12, 9), 4, "عيد الأضحى", "Eid al-Adha"));
    } else {
      const full = hijriMonthLength(h, 9) === 30;
      out.push(
        ...run(at(1, 1), 1, "رأس السنة الهجرية", "Islamic New Year"),
        ...run(at(3, 12), 1, "المولد النبوي", "Prophet's Birthday"),
        ...run(at(9, 29) + DAY, full ? 4 : 3, "عيد الفطر", "Eid al-Fitr"),
        ...run(at(12, 9), 1, "وقفة عرفة", "Day of Arafah"),
        ...run(at(12, 10), 3, "عيد الأضحى", "Eid al-Adha"),
      );
    }
  }
  if (country === "sa") out.push(...run(g(2, 22), 1, "يوم التأسيس", "Founding Day"), ...run(g(9, 23), 1, "اليوم الوطني", "National Day"));
  else out.push(...run(g(1, 1), 1, "رأس السنة الميلادية", "New Year's Day"), ...run(g(12, 2), 2, "عيد الاتحاد", "National Day (Eid Al Etihad)"));
  return out.filter((h) => h.date.startsWith(`${y}-`)).sort((a, b) => a.date.localeCompare(b.date));
}

export function gulfHolidaysBetween(country: GulfCountry, a: string, b: string): Holiday[] {
  const ys = [parseIso(a), parseIso(b)].map((t) => new Date(t).getUTCFullYear());
  const out: Holiday[] = [];
  for (let y = Math.min(...ys); y <= Math.max(...ys); y++) out.push(...gulfHolidays(country, y));
  return out;
}
