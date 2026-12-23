import { useState } from "preact/hooks";
import WorkingDaysCalc from "@bt/ui/WorkingDaysCalc.tsx";
import { GULF_WEEKEND, gulfHolidaysBetween, type GulfCountry } from "@bt/tools/gulf-holidays";
import { getT, type Lang } from "../i18n";
import { Toggle } from "./form";

export default function GulfWorkingDaysCalc({ lang = "ar" }: { lang?: Lang }) {
  const L = getT(lang).work;
  const [country, setCountry] = useState<GulfCountry>("sa");
  return (
    <WorkingDaysCalc
      country={country}
      lang={lang}
      L={L}
      weekend={GULF_WEEKEND[country]}
      holidaysFor={(a, b) => gulfHolidaysBetween(country, a, b)}
      top={
        <Toggle
          class="sm:col-span-2"
          legend={L.country}
          value={country}
          onChange={setCountry}
          options={[
            { value: "sa", label: L.sa },
            { value: "ae", label: L.ae },
          ]}
        />
      }
    />
  );
}
