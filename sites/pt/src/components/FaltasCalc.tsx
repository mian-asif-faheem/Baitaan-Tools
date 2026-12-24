import { useMemo, useState } from "preact/hooks";
import { faltas } from "@bt/tools/br";
import { usePayYear } from "./pay-year";
import { getT, type Lang } from "../i18n";
import JornadaToggle, { type Divisor } from "./JornadaToggle";
import { NumberField, Note, Result, Rows, money } from "./form";

export default function FaltasCalc({ lang = "pt" }: { lang?: Lang }) {
  const t = getT(lang);
  const L = t.faltas;
  const C = t.common;
  const brl = money(lang);
  const { rates, note } = usePayYear(lang);
  const [salary, setSalary] = useState("3000");
  const [absences, setAbsences] = useState("1");
  const [weeks, setWeeks] = useState("1");
  const [holidays, setHolidays] = useState("0");
  const [late, setLate] = useState("0");
  const [divisor, setDivisor] = useState<Divisor>("210");
  const [previous, setPrevious] = useState("0");
  const [dependents, setDependents] = useState("0");

  const r = useMemo(() => {
    const s = Number(salary);
    if (!(s > 0)) return null;
    const n = (v: string) => Math.max(0, Number(v) || 0);
    return faltas({ monthlySalary: s, absences: n(absences), weeks: n(weeks), holidays: n(holidays), lateHours: n(late), divisor: Number(divisor), previousAbsences: n(previous), dependents: n(dependents) }, rates);
  }, [salary, absences, weeks, holidays, late, divisor, previous, dependents, rates]);

  return (
    <div class="bt-tool">
      <form class="bt-panel grid gap-6 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        <NumberField class="sm:col-span-2" label={C.salary} value={salary} onInput={setSalary} min={0} />
        <NumberField label={L.absences} value={absences} onInput={setAbsences} min={0} max={30} step="1" />
        <NumberField label={L.weeks} hint={L.weeksHint} value={weeks} onInput={setWeeks} min={0} max={5} step="1" />
        <NumberField label={L.holidays} value={holidays} onInput={setHolidays} min={0} step="1" />
        <NumberField label={L.late} value={late} onInput={setLate} min={0} />
        <NumberField label={L.previous} hint={L.previousHint} value={previous} onInput={setPrevious} min={0} step="1" />
        <NumberField label={C.dependents} value={dependents} onInput={setDependents} min={0} step="1" />
        {Number(late) > 0 && <JornadaToggle lang={lang} value={divisor} onChange={setDivisor} options={["210", "200", "180", "220"]} followDate />}
      </form>
      {r ? (
        <Result label={L.result} value={r.total} format={brl.format} sub={L.netLoss.replace("{v}", brl.format(r.netLoss))}>
          {r.losesThirteenth && <p class="mt-3 text-sm">{L.thirteenth}</p>}
          <Rows
            rows={[
              { label: L.absenceRow, value: brl.format(r.absenceCut) },
              { label: `${L.dsrRow} × ${r.weeks}`, value: brl.format(r.dsrCut) },
              ...(r.holidayCut ? [{ label: L.holidayRow, value: brl.format(r.holidayCut) }] : []),
              ...(r.lateCut ? [{ label: L.lateRow, value: brl.format(r.lateCut) }] : []),
              { label: L.result, value: brl.format(r.total), strong: true },
              { label: L.gross, value: brl.format(r.gross), muted: true },
              { label: L.net, value: brl.format(r.net), muted: true },
              { label: L.ferias, value: `${r.feriasDays} ${C.days}`, muted: true },
            ]}
          />
        </Result>
      ) : (
        <Result label={L.result} amount="—" />
      )}
      <Note>{L.disclaimer}{note}</Note>
    </div>
  );
}
