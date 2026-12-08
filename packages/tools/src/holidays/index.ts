/**
 * National holidays (Mexico, Brazil) and working days between dates.
 * Mexico: Ley Federal del Trabajo, art. 74. Brazil: Leis 662/1949, 6.802/1980, 9.093/1995, 14.759/2023;
 * Carnival and Corpus Christi are optional days (pontos facultativos), not national holidays.
 */
const DAY = 86_400_000;

export interface Holiday {
  /** ISO date, YYYY-MM-DD. */
  date: string;
  name: { local: string; en: string };
  /** Optional days: not holidays by law, but many employers close. */
  optional?: boolean;
}

const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const utc = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);
export const parseIso = (s: string) => {
  const t = Date.parse(`${s}T00:00:00Z`);
  if (Number.isNaN(t)) throw new RangeError(`Invalid date: ${s}`);
  return t;
};

/** The nth weekday (0 = Sunday) of a month. */
function nthWeekday(y: number, m: number, weekday: number, n: number) {
  const first = new Date(utc(y, m, 1)).getUTCDay();
  return utc(y, m, 1 + ((weekday - first + 7) % 7) + 7 * (n - 1));
}

/** Easter Sunday, Gregorian calendar (anonymous computus). */
export function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return utc(y, Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1);
}

/** Federal election days (art. 74 IX). Add each one when the INE calendar sets it. */
const MX_ELECTIONS: Record<number, string> = { 2027: "2027-06-06" };

export function mxHolidays(y: number): Holiday[] {
  const list: Holiday[] = [
    { date: iso(utc(y, 1, 1)), name: { local: "Año Nuevo", en: "New Year's Day" } },
    { date: iso(nthWeekday(y, 2, 1, 1)), name: { local: "Día de la Constitución", en: "Constitution Day" } },
    { date: iso(nthWeekday(y, 3, 1, 3)), name: { local: "Natalicio de Benito Juárez", en: "Benito Juárez's birthday" } },
    { date: iso(utc(y, 5, 1)), name: { local: "Día del Trabajo", en: "Labour Day" } },
    { date: iso(utc(y, 9, 16)), name: { local: "Día de la Independencia", en: "Independence Day" } },
    { date: iso(nthWeekday(y, 11, 1, 3)), name: { local: "Día de la Revolución", en: "Revolution Day" } },
    { date: iso(utc(y, 12, 25)), name: { local: "Navidad", en: "Christmas Day" } },
  ];
  // 1 October every six years, when the President takes office (2024, 2030…).
  if (y >= 2024 && (y - 2024) % 6 === 0) list.push({ date: iso(utc(y, 10, 1)), name: { local: "Transmisión del Poder Ejecutivo", en: "Presidential inauguration" } });
  if (MX_ELECTIONS[y]) list.push({ date: MX_ELECTIONS[y], name: { local: "Jornada electoral", en: "Election day" } });
  return list.sort((a, b) => a.date.localeCompare(b.date));
}

export function brHolidays(y: number): Holiday[] {
  const e = easter(y);
  const list: Holiday[] = [
    { date: iso(utc(y, 1, 1)), name: { local: "Confraternização Universal", en: "New Year's Day" } },
    { date: iso(e - 48 * DAY), name: { local: "Carnaval", en: "Carnival" }, optional: true },
    { date: iso(e - 47 * DAY), name: { local: "Carnaval", en: "Carnival" }, optional: true },
    { date: iso(e - 2 * DAY), name: { local: "Paixão de Cristo", en: "Good Friday" } },
    { date: iso(utc(y, 4, 21)), name: { local: "Tiradentes", en: "Tiradentes" } },
    { date: iso(utc(y, 5, 1)), name: { local: "Dia do Trabalho", en: "Labour Day" } },
    { date: iso(e + 60 * DAY), name: { local: "Corpus Christi", en: "Corpus Christi" }, optional: true },
    { date: iso(utc(y, 9, 7)), name: { local: "Independência do Brasil", en: "Independence Day" } },
    { date: iso(utc(y, 10, 12)), name: { local: "Nossa Senhora Aparecida", en: "Our Lady of Aparecida" } },
    { date: iso(utc(y, 11, 2)), name: { local: "Finados", en: "All Souls' Day" } },
    { date: iso(utc(y, 11, 15)), name: { local: "Proclamação da República", en: "Proclamation of the Republic" } },
    { date: iso(utc(y, 11, 20)), name: { local: "Dia Nacional de Zumbi e da Consciência Negra", en: "Black Consciousness Day" } },
    { date: iso(utc(y, 12, 25)), name: { local: "Natal", en: "Christmas Day" } },
  ];
  return list.sort((a, b) => a.date.localeCompare(b.date));
}

export interface WorkingDaysOptions {
  holidays?: Holiday[];
  /** Weekend days, 0 = Sunday … 6 = Saturday. Default Saturday and Sunday. */
  weekend?: number[];
  /** Count the start date (default true) and the end date (default true). */
  includeStart?: boolean;
  includeEnd?: boolean;
}

export interface WorkingDaysResult {
  calendarDays: number;
  weekendDays: number;
  /** Holidays that fell on a working day in the range. */
  holidays: Holiday[];
  workingDays: number;
}

/** Working days between two dates (in either order). */
export function workingDays(startIso: string, endIso: string, opts: WorkingDaysOptions = {}): WorkingDaysResult {
  const { holidays = [], weekend = [0, 6], includeStart = true, includeEnd = true } = opts;
  let a = parseIso(startIso), b = parseIso(endIso);
  if (b < a) [a, b] = [b, a];
  if (!includeStart) a += DAY;
  if (!includeEnd) b -= DAY;
  const byDate = new Map(holidays.map((h) => [h.date, h]));
  let calendarDays = 0, weekendDays = 0, workDays = 0;
  const hit: Holiday[] = [];
  for (let t = a; t <= b; t += DAY) {
    calendarDays++;
    if (weekend.includes(new Date(t).getUTCDay())) weekendDays++;
    else if (byDate.has(iso(t))) hit.push(byDate.get(iso(t))!);
    else workDays++;
  }
  return { calendarDays, weekendDays, holidays: hit, workingDays: workDays };
}

/** The date `n` working days after (or before, if n < 0) a start date; the start itself is not counted. */
export function addWorkingDays(startIso: string, n: number, opts: Omit<WorkingDaysOptions, "includeStart" | "includeEnd"> = {}) {
  const { holidays = [], weekend = [0, 6] } = opts;
  const off = new Set(holidays.map((h) => h.date));
  const step = n < 0 ? -DAY : DAY;
  let t = parseIso(startIso);
  let left = Math.abs(Math.trunc(n));
  while (left > 0) {
    t += step;
    if (!weekend.includes(new Date(t).getUTCDay()) && !off.has(iso(t))) left--;
  }
  return iso(t);
}

/** Holidays for every year a range touches. */
export function holidaysBetween(country: "mx" | "br", startIso: string, endIso: string, withOptional = false) {
  const y1 = Math.min(parseIso(startIso), parseIso(endIso));
  const y2 = Math.max(parseIso(startIso), parseIso(endIso));
  const out: Holiday[] = [];
  for (let y = new Date(y1).getUTCFullYear(); y <= new Date(y2).getUTCFullYear() + 1; y++) {
    for (const h of country === "mx" ? mxHolidays(y) : brHolidays(y)) if (withOptional || !h.optional) out.push(h);
  }
  return out;
}
