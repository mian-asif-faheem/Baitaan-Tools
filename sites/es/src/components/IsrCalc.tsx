import { useMemo, useState } from "preact/hooks";
import { calculoIsr, type IsrPeriod } from "@bt/tools/mx";
import { getT, locale, type Lang } from "../i18n";
import { Check, NumberField, Note, Result, Rows, Toggle, money } from "./form";

export default function IsrCalc({ lang = "es" }: { lang?: Lang }) {
  const t = getT(lang);
  const L = t.isr;
  const C = t.common;
  const mxn = money(lang);
  const pct = (r: number) => `${(r * 100).toLocaleString(locale(lang), { maximumFractionDigits: 2 })} %`;
  const [income, setIncome] = useState("15000");
  const [period, setPeriod] = useState<IsrPeriod>("mensual");
  const [frontera, setFrontera] = useState(false);

  const r = useMemo(() => {
    const v = Number(income);
    if (!(v > 0)) return null;
    return calculoIsr({ income: v, period, frontera });
  }, [income, period, frontera]);

  return (
    <div class="bt-tool">
      <form class="bt-panel grid gap-6 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        <Toggle
          class="sm:col-span-2"
          legend={L.period}
          value={period}
          onChange={setPeriod}
          variant="segmented"
          options={[
            { value: "mensual", label: L.mensual },
            { value: "quincenal", label: L.quincenal },
            { value: "semanal", label: L.semanal },
          ]}
        />
        <NumberField class="sm:col-span-2" label={L.income} hint={L.incomeHint} value={income} onInput={setIncome} min={0} />
        <Check class="sm:col-span-2" label={C.frontera} checked={frontera} onChange={setFrontera} />
      </form>
      {r ? (
        <Result label={L.result} value={r.isr} format={mxn.format} sub={`${L.effective}: ${pct(r.effectiveRate)}`}>
          {r.minimumWageExempt && <p class="mt-3 text-sm">{L.minWage}</p>}
          <Rows
            rows={[
              { label: L.lower, value: mxn.format(r.row.lower), muted: true },
              { label: L.excess, value: mxn.format(r.excess), muted: true },
              { label: `${L.rate} (${pct(r.row.rate)})`, value: mxn.format(r.marginalTax), muted: true },
              { label: L.fixed, value: mxn.format(r.row.fixed), muted: true },
              { label: L.isrBefore, value: mxn.format(r.isrBeforeSubsidio) },
              ...(r.subsidio > 0 ? [{ label: L.subsidio, value: mxn.format(-r.subsidio) }] : []),
              { label: L.result, value: mxn.format(r.isr), strong: true },
              { label: L.net, value: mxn.format(r.net) },
            ]}
          />
        </Result>
      ) : (
        <Result label={L.result} amount="—" />
      )}
      <Note>{L.disclaimer}</Note>
    </div>
  );
}
