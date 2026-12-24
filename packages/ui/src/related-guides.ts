/**
 * Guides on the main domain that go deeper on a tool's subject. Each tool page links to its
 * guides ("Related guide"), which also tells search engines the guides belong with the tools.
 * Keys are tool slugs (the same for the local page and its /en/ twin).
 */
const G = "https://baitaandessigns.com/guides/";
export const GUIDES = {
  severance: { href: G + "severance-pay-mexico-brazil-gulf/", title: "Severance pay in Mexico, Brazil, Saudi Arabia and the UAE" },
  bonus: { href: G + "year-end-bonus-aguinaldo-13th-salary/", title: "Year-end bonus 2026: Mexico's aguinaldo and Brazil's 13th salary" },
  hijri: { href: G + "hijri-calendar-1448/", title: "Hijri calendar 1448 AH (Umm al-Qura)" },
  ramadan: { href: G + "ramadan-2027-dates-working-hours/", title: "Ramadan 2027: dates and working hours in Saudi Arabia and the UAE" },
  eid: { href: G + "eid-2027-holidays-saudi-arabia-uae/", title: "Eid al-Fitr and Eid al-Adha 2027: holidays in Saudi Arabia and the UAE" },
  holidays: { href: G + "public-holidays-2027/", title: "Public holidays 2027 in Mexico, Brazil, Saudi Arabia and the UAE" },
  wage27: { href: G + "minimum-wage-2027-mexico-brazil/", title: "Minimum wage 2027 in Mexico and Brazil" },
  zakat: { href: G + "zakat-1448-nisab-worked-example/", title: "Zakat 1448: nisab, what counts and a worked example" },
  saudiEos: { href: G + "saudi-end-of-service-award/", title: "Saudi end-of-service award, with tables for 1 to 20 years" },
  uaeGratuity: { href: G + "uae-gratuity-explained/", title: "UAE gratuity explained: contracts and the two-year cap" },
} as const;

type Key = keyof typeof GUIDES;
const BY_TOOL: Record<string, Key[]> = {
  "calculadora-finiquito": ["severance"],
  "calculadora-rescisao": ["severance"],
  "nihayat-alkhidma-saudi": ["saudiEos", "severance"],
  "nihayat-alkhidma-uae": ["uaeGratuity", "severance"],
  "calculadora-aguinaldo": ["bonus"],
  "calculadora-13-salario": ["bonus"],
  "kam-baqi-ala-ramadan": ["ramadan", "hijri"],
  "kam-baqi-ala-eid-alfitr": ["eid", "ramadan"],
  "kam-baqi-ala-eid-aladha": ["eid", "hijri"],
  "tahweel-altareekh": ["hijri"],
  "hisab-alumr-bilhijri": ["hijri"],
  "hasibat-azzakat": ["zakat", "ramadan"],
  "alfarq-bayna-tarikhayn": ["holidays"],
  "calculadora-vacaciones": ["holidays"],
  "calculadora-ferias": ["holidays"],
  "calculadora-dias-habiles": ["holidays"],
  "calculadora-dias-uteis": ["holidays"],
  "calculadora-isr": ["bonus"],
  "calculadora-fgts": ["severance"],
  "rateb-alijaza-uae": ["uaeGratuity", "eid"],
  "calculadora-jornada-laboral": ["holidays"],
  "calculadora-ptu": ["bonus"],
  "calculadora-clt-pj": ["bonus", "severance"],
  "calculadora-desconto-faltas": ["holidays"],
  "calculadora-banco-de-horas": ["severance"],
  "calculadora-sueldo-neto": ["wage27"],
  "calculadora-salario-liquido": ["wage27"],
  "hasibat-ayyam-alamal": ["holidays", "eid"],
};

/** Guides for a page path such as "/en/calculadora-finiquito/". */
export function relatedGuides(path: string) {
  const slug = path.replace(/^\/(en\/)?/, "").replace(/\/$/, "");
  return (BY_TOOL[slug] ?? []).map((k) => GUIDES[k]);
}

/** "Related guide" in the page's language; guides are in English, so others say so. */
export function relatedLabel(lang: string | undefined, n: number) {
  const l = (lang ?? "en").slice(0, 2);
  if (l === "es") return n > 1 ? "Guías relacionadas (en inglés)" : "Guía relacionada (en inglés)";
  if (l === "pt") return n > 1 ? "Guias relacionados (em inglês)" : "Guia relacionado (em inglês)";
  if (l === "ar") return n > 1 ? "دليل ذو صلة (بالإنجليزية)" : "دليل ذو صلة (بالإنجليزية)";
  return n > 1 ? "Related guides" : "Related guide";
}
