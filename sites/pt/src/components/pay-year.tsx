import { useEffect, useState } from "preact/hooks";
import { BR_2026, BR_2027 } from "@bt/tools/br";
import { getT, type Lang } from "../i18n";
import { Toggle } from "./form";

export type PayYear = "2026" | "2027";

/** Year whose rates apply. Starts on 2026 (as built) and moves to 2027 once the visitor's calendar does. */
export function usePayYear(lang: Lang) {
  const [year, setYear] = useState<PayYear>("2026");
  useEffect(() => {
    if (new Date().getFullYear() >= 2027) setYear("2027");
  }, []);
  return { year, setYear, rates: year === "2027" ? BR_2027 : BR_2026, note: year === "2027" ? ` ${getT(lang).common.note2027}` : "" };
}

export function YearToggle({ lang, value, onChange, class: cls }: { lang: Lang; value: PayYear; onChange: (y: PayYear) => void; class?: string }) {
  return <Toggle class={cls} legend={getT(lang).common.year} value={value} onChange={onChange} options={[{ value: "2026", label: "2026" }, { value: "2027", label: "2027" }]} />;
}
