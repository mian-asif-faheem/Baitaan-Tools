import { useMemo, useState } from "preact/hooks";
import { ferias } from "@bt/tools/br";
import { usePayYear } from "./pay-year";
import { getT, type Lang } from "../i18n";
import { Check, NumberField, Result, Rows, money, Note } from "./form";


export default function FeriasCalc({ lang = "pt" }: { lang?: Lang }) {
  const t = getT(lang);
  const L = t.ferias;
  const C = t.common;
  const brl = money(lang);
  const { rates, note } = usePayYear(lang);
  const [salary, setSalary] = useState("3000");
  const [extras, setExtras] = useState("0");
  const [absences, setAbsences] = useState("0");
  const [sold, setSold] = useState("0");
  const [deps, setDeps] = useState("0");
  const [reduction, setReduction] = useState(true);

  const r = useMemo(() => {
    const s = Number(salary);
    if (!(s > 0)) return null;
    return ferias({
      monthlySalary: s,
      averageExtras: Math.max(0, Number(extras) || 0),
      absences: Math.max(0, Number(absences) || 0),
      daysSold: Math.max(0, Number(sold) || 0),
      dependents: Math.max(0, Math.floor(Number(deps) || 0)),
      applyReduction: reduction,
    }, rates);
  }, [salary, extras, absences, sold, deps, reduction, rates]);

  return (
    <div class="bt-tool">
    <form class="bt-panel grid gap-6 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
      <NumberField class="sm:col-span-2" label={C.salary} value={salary} onInput={setSalary} min={0} />
      <NumberField label={L.absences} value={absences} onInput={setAbsences} min={0} step="1" />
      <NumberField label={L.sold} hint={L.soldHint} value={sold} onInput={setSold} min={0} max={10} step="1" />
      <NumberField label={C.extras} hint={C.extrasHint} value={extras} onInput={setExtras} min={0} />
      <NumberField label={C.dependents} value={deps} onInput={setDeps} min={0} step="1" />
      <Check class="sm:col-span-2" label={L.reduction} checked={reduction} onChange={setReduction} />

      </form>
      {r ? (
        <Result class="sm:col-span-2" label={L.result} value={r.net} format={brl.format}>
          <span class="bt-result__sub">
            {L.entitled} {r.entitlement} {C.days}
            {r.daysSold > 0 && ` · ${L.split.replace("{rest}", String(r.restDays)).replace("{sold}", String(r.daysSold))}`}
          </span>
          {r.entitlement > 0 && (
            <Rows
              rows={[
                { label: `${L.lines.feriasPay} · ${r.restDays} ${C.days}`, value: brl.format(r.feriasPay) },
                { label: L.lines.tercoFerias, value: brl.format(r.tercoFerias) },
                ...(r.abono > 0
                  ? [
                      { label: `${L.lines.abono} · ${r.daysSold} ${C.days}`, value: brl.format(r.abono) },
                      { label: L.lines.tercoAbono, value: brl.format(r.tercoAbono) },
                    ]
                  : []),
                { label: C.gross, value: brl.format(r.gross), strong: true },
                { label: C.inss, value: brl.format(-r.inss || 0) },
                { label: C.irTable, value: brl.format(r.irTable), muted: true },
                ...(r.irReduction > 0 ? [{ label: C.irReduction, value: brl.format(-r.irReduction || 0), muted: true }] : []),
                { label: C.irrf, value: brl.format(-r.irrf || 0) },
                { label: L.result, value: brl.format(r.net), strong: true },
              ]}
            />
          )}
        </Result>
      ) : (
        <Result class="sm:col-span-2" label={L.result} amount="—" />
      )}
      <Note>{L.disclaimer}{note}</Note>
    </div>
  );
}
