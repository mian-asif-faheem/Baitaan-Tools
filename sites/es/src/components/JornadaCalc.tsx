import { useMemo, useState } from "preact/hooks";
import { JORNADA_YEARS, jornada, monthlyToDaily, type Shift } from "@bt/tools/mx";
import { getT, type Lang } from "../i18n";
import { NumberField, Note, Result, Rows, Toggle, fieldClass, money } from "./form";

export default function JornadaCalc({ lang = "es" }: { lang?: Lang }) {
  const t = getT(lang);
  const L = t.jornada;
  const C = t.common;
  const mxn = money(lang);
  const [type, setType] = useState<"monthly" | "daily">("monthly");
  const [salary, setSalary] = useState("12000");
  const [hours, setHours] = useState("48");
  const [contract, setContract] = useState("");
  const [year, setYear] = useState(2027);
  const [shift, setShift] = useState<Shift>("diurna");

  const r = useMemo(() => {
    const s = Number(salary), h = Number(hours);
    if (!(s > 0) || hours === "" || !(h >= 0 && h <= 112)) return null;
    const input = { dailySalary: type === "monthly" ? monthlyToDaily(s) : s, hoursWorked: h, shift, contractHours: Number(contract) || undefined };
    return { now: jornada({ ...input, year }), before: jornada({ ...input, year: 2026 }) };
  }, [type, salary, hours, contract, year, shift]);

  return (
    <div class="bt-tool">
      <form class="bt-panel grid gap-6 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        <Toggle
          class="sm:col-span-2"
          legend={C.salaryType}
          value={type}
          onChange={setType}
          options={[
            { value: "monthly", label: C.monthly },
            { value: "daily", label: C.daily },
          ]}
        />
        <NumberField label={C.salaryMxn} value={salary} onInput={setSalary} min={0} />
        <NumberField label={L.hours} hint={L.hoursHint} value={hours} onInput={setHours} min={0} max={112} />
        <label class="bt-label flex flex-col">
          {L.year}
          <select class={fieldClass} value={String(year)} onChange={(e) => setYear(Number(e.currentTarget.value))}>
            {JORNADA_YEARS.map((y) => (
              <option value={String(y)}>{y}</option>
            ))}
          </select>
        </label>
        <NumberField label={L.contract} hint={L.contractHint} value={contract} onInput={setContract} min={0} max={48} />
        <Toggle
          class="sm:col-span-2"
          legend={L.shift}
          value={shift}
          onChange={setShift}
          options={[
            { value: "diurna", label: L.diurna },
            { value: "mixta", label: L.mixta },
            { value: "nocturna", label: L.nocturna },
          ]}
        />
      </form>
      {r ? (
        <Result
          label={L.result}
          value={r.now.overtimePay}
          format={mxn.format}
          sub={L.resultSub.replace("{y}", String(year)).replace("{h}", String(r.now.legalWeek))}
        >
          {r.now.overtime === 0 && <p class="mt-3 text-sm">{L.noExtra}</p>}
          {r.now.overLegalMax && <p class="mt-3 text-sm">{L.over}</p>}
          <Rows
            rows={[
              { label: L.ordinary, value: `${r.now.ordinaryHours} h`, muted: true },
              { label: L.hourly, value: mxn.format(r.now.hourly), muted: true },
              { label: `${L.double} (${r.now.doubleHours} h)`, value: mxn.format(r.now.doublePay) },
              { label: `${L.triple} (${r.now.tripleHours} h)`, value: mxn.format(r.now.triplePay) },
              { label: L.salary, value: mxn.format(r.now.weeklySalary) },
              { label: L.total, value: mxn.format(r.now.weeklyTotal), strong: true },
              ...(year !== 2026 ? [{ label: L.compare, value: mxn.format(r.before.overtimePay), muted: true }] : []),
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
