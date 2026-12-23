import { useMemo, useState } from "preact/hooks";
import { ptu } from "@bt/tools/mx";
import { getT, type Lang } from "../i18n";
import { NumberField, Note, Result, Rows, money } from "./form";

export default function PtuCalc({ lang = "es" }: { lang?: Lang }) {
  const L = getT(lang).ptu;
  const mxn = money(lang);
  const [income, setIncome] = useState("2000000");
  const [totalDays, setTotalDays] = useState("7300");
  const [totalWages, setTotalWages] = useState("2880000");
  const [days, setDays] = useState("365");
  const [salary, setSalary] = useState("12000");
  const [average, setAverage] = useState("");

  const r = useMemo(() => {
    const [i, d, w, s] = [income, totalDays, totalWages, salary].map(Number);
    if (!(i > 0 && d > 0 && w > 0 && s > 0) || days === "") return null;
    try {
      return ptu({ taxableIncome: i, totalDays: d, totalWages: w, daysWorked: Number(days), monthlySalary: s, averageLast3: Number(average) || 0 });
    } catch {
      return "error" as const;
    }
  }, [income, totalDays, totalWages, days, salary, average]);

  return (
    <div class="bt-tool">
      <form class="bt-panel grid gap-6 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        <NumberField class="sm:col-span-2" label={L.income} hint={L.incomeHint} value={income} onInput={setIncome} min={0} />
        <NumberField label={L.totalDays} hint={L.totalDaysHint} value={totalDays} onInput={setTotalDays} min={0} step="1" />
        <NumberField label={L.totalWages} value={totalWages} onInput={setTotalWages} min={0} />
        <NumberField label={L.days} value={days} onInput={setDays} min={0} max={365} step="1" />
        <NumberField label={L.salary} value={salary} onInput={setSalary} min={0} />
        <NumberField class="sm:col-span-2" label={L.average} hint={L.averageHint} value={average} onInput={setAverage} min={0} />
      </form>
      {r && r !== "error" ? (
        <Result label={L.result} value={r.amount} format={mxn.format} sub={`${L.fund}: ${mxn.format(r.fund)}`}>
          {r.capped && <p class="mt-3 text-sm">{L.capped}</p>}
          <Rows
            rows={[
              { label: L.byDays, value: mxn.format(r.byDays) },
              { label: L.byWages, value: mxn.format(r.byWages) },
              { label: L.uncapped, value: mxn.format(r.uncapped), muted: true },
              { label: L.cap, value: mxn.format(r.cap), muted: true },
              { label: L.result, value: mxn.format(r.amount), strong: true },
              { label: L.exempt, value: mxn.format(r.exempt), muted: true },
              { label: L.taxable, value: mxn.format(r.taxable), muted: true },
            ]}
          />
        </Result>
      ) : (
        <Result label={L.result} amount="—">{r === "error" && <p class="mt-3 text-sm">{L.error}</p>}</Result>
      )}
      <Note>{L.disclaimer}</Note>
    </div>
  );
}
