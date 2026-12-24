/**
 * Brazil: full-time weekly limit and the monthly divisor for the hourly rate, by date.
 * EC 141/2026 and Decreto 13.173/2026: 44 h (220) to 15 Dec 2026, 42 h (210) from 16 Dec 2026, 40 h (200) from 16 Dec 2027.
 * Portaria MTE 2.041/2026, arts. 11 and 12: the two weekly rest days are together worth one day's pay, so an absence
 * loses one, and the overtime reflex on them is one sixth of the overtime.
 */
export const EC141_START = "2026-12-16";
export const EC141_FINAL = "2027-12-16";
export type FullTimeDivisor = 220 | 210 | 200;
export function fullTimeWeek(iso: string): { hours: 44 | 42 | 40; divisor: FullTimeDivisor } {
  if (iso < EC141_START) return { hours: 44, divisor: 220 };
  if (iso < EC141_FINAL) return { hours: 42, divisor: 210 };
  return { hours: 40, divisor: 200 };
}
