import { useEffect } from "preact/hooks";
import { getT, type Lang } from "../i18n";
import { Toggle } from "./form";

export type PayYear = "2026" | "2027";

/** Which year's rates to use. Starts on 2026 (as built) and moves to 2027 once the visitor's calendar does. */
export default function YearToggle(props: { lang: Lang; value: PayYear; onChange: (y: PayYear) => void }) {
  useEffect(() => {
    if (new Date().getFullYear() >= 2027) props.onChange("2027");
  }, []);
  return (
    <Toggle
      class="sm:col-span-2"
      legend={getT(props.lang).common.year}
      value={props.value}
      onChange={props.onChange}
      options={[
        { value: "2026", label: "2026" },
        { value: "2027", label: "2027" },
      ]}
    />
  );
}
