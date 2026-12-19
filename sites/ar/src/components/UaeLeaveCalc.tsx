import { useMemo, useState } from "preact/hooks";
import { uaeLeave } from "@bt/tools/gulf-payroll";
import { getT, type Lang } from "../i18n";
import { NumberField, Note, Result, Rows, Toggle, dayCount, durationText, fieldClass, money, numFmt } from "./form";

const today = () => new Date().toISOString().slice(0, 10);

export default function UaeLeaveCalc({ lang = "ar" }: { lang?: Lang }) {
  const t = getT(lang);
  const L = t.leave;
  const C = t.common;
  const aed = money("AED", lang);
  const num = numFmt(lang);
  const [mode, setMode] = useState<"leave" | "encash">("leave");
  const [basic, setBasic] = useState("8000");
  const [allowances, setAllowances] = useState("4000");
  const [start, setStart] = useState("2023-01-01");
  const [end, setEnd] = useState(today());
  const [taken, setTaken] = useState("0");
  const [days, setDays] = useState("30");

  const r = useMemo(() => {
    const b = Number(basic);
    if (!(b > 0) || !start || !end) return null;
    try {
      return uaeLeave({ basic: b, allowances: Number(allowances) || 0, startDate: start, endDate: end, daysTaken: Number(taken) || 0, leaveDays: Number(days) || 0 });
    } catch {
      return null;
    }
  }, [basic, allowances, start, end, taken, days]);

  const label = mode === "leave" ? L.resultLeave : L.resultEncash;
  return (
    <div class="bt-tool">
      <form class="bt-panel grid gap-6 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        <Toggle
          class="sm:col-span-2"
          legend={L.mode}
          value={mode}
          onChange={setMode}
          options={[
            { value: "leave", label: L.modeLeave },
            { value: "encash", label: L.modeEncash },
          ]}
        />
        <NumberField label={L.basic} value={basic} onInput={setBasic} min={0} />
        <NumberField label={L.allowances} hint={L.allowancesHint} value={allowances} onInput={setAllowances} min={0} />
        <label class="bt-label flex flex-col">
          {C.start}
          <input class={fieldClass} type="date" value={start} onInput={(e) => setStart(e.currentTarget.value)} />
        </label>
        <label class="bt-label flex flex-col">
          {C.end}
          <input class={fieldClass} type="date" value={end} onInput={(e) => setEnd(e.currentTarget.value)} />
        </label>
        {mode === "leave" ? (
          <NumberField class="sm:col-span-2" label={L.leaveDays} value={days} onInput={setDays} min={0} step="1" />
        ) : (
          <NumberField class="sm:col-span-2" label={L.taken} value={taken} onInput={setTaken} min={0} step="1" />
        )}
      </form>
      {r ? (
        <Result
          label={label}
          value={mode === "leave" ? r.leaveSalary : r.encashment}
          format={aed.format}
          sub={`${C.service}: ${durationText(r.service.years, r.service.months, r.service.days, lang)}`}
        >
          {r.accrued === 0 && <p class="mt-3 text-sm">{L.none}</p>}
          <Rows
            rows={[
              { label: L.accrued, value: dayCount(r.accrued, lang), muted: true },
              ...(mode === "encash" ? [{ label: L.unused, value: dayCount(r.unused, lang), muted: true }] : []),
              mode === "leave"
                ? { label: L.dailyFull, value: aed.format(r.dailyFull), muted: true }
                : { label: L.dailyBasic, value: aed.format(r.dailyBasic), muted: true },
              { label, value: aed.format(mode === "leave" ? r.leaveSalary : r.encashment), strong: true },
            ]}
          />
        </Result>
      ) : (
        <Result label={label} amount="—" />
      )}
      <Note>{L.disclaimer}</Note>
    </div>
  );
}
