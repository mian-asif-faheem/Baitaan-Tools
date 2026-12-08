import { useMemo, useState } from "preact/hooks";
import { gosi, type GosiSystem } from "@bt/tools/gulf-payroll";
import { getT, type Lang } from "../i18n";
import { NumberField, Note, Result, Rows, Toggle, money } from "./form";

const today = () => new Date().toISOString().slice(0, 10);

export default function GosiCalc({ lang = "ar" }: { lang?: Lang }) {
  const L = getT(lang).gosi;
  const sar = money("SAR", lang);
  const pct = (r: number) => `${(r * 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}%`;
  const [nat, setNat] = useState<"saudi" | "nonSaudi">("saudi");
  const [system, setSystem] = useState<GosiSystem>("existing");
  const [basic, setBasic] = useState("10000");
  const [housing, setHousing] = useState("2500");
  const [other, setOther] = useState("1000");

  const r = useMemo(() => {
    const b = Number(basic);
    if (!(b > 0)) return null;
    return gosi({ basic: b, housing: Number(housing) || 0, other: Number(other) || 0, saudi: nat === "saudi", system, date: today() });
  }, [nat, system, basic, housing, other]);

  return (
    <div class="bt-tool">
      <form class="bt-panel grid gap-6 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        <Toggle
          class="sm:col-span-2"
          legend={L.nationality}
          value={nat}
          onChange={setNat}
          options={[
            { value: "saudi", label: L.saudi },
            { value: "nonSaudi", label: L.nonSaudi },
          ]}
        />
        {nat === "saudi" && (
          <Toggle
            class="sm:col-span-2"
            legend={L.system}
            value={system}
            onChange={setSystem}
            variant="rows"
            options={[
              { value: "existing", label: L.existing, sub: L.existingSub },
              { value: "new", label: L.new, sub: L.newSub },
            ]}
          />
        )}
        <NumberField label={L.basic} value={basic} onInput={setBasic} min={0} />
        <NumberField label={L.housing} value={housing} onInput={setHousing} min={0} />
        <NumberField class="sm:col-span-2" label={L.other} hint={L.otherHint} value={other} onInput={setOther} min={0} />
        <Note class="sm:col-span-2">{L.housingHint}</Note>
      </form>
      {r ? (
        <Result label={L.result} value={r.employee.total} format={sar.format} sub={`${L.rate}: ${pct(r.employee.rate)}`}>
          {r.capped && <p class="mt-3 text-sm">{L.capped}</p>}
          <Rows
            rows={[
              { label: L.wage, value: sar.format(r.contributoryWage), muted: true },
              ...(r.annuityRate > 0
                ? [
                    { label: `${L.annuities} (${pct(r.annuityRate)})`, value: sar.format(r.employee.annuities) },
                    { label: `${L.saned} (0.75%)`, value: sar.format(r.employee.saned) },
                  ]
                : []),
              { label: L.employeeTotal, value: sar.format(r.employee.total), strong: true },
              { label: `${L.employerTotal} (${pct(r.employer.rate)})`, value: sar.format(r.employer.total), muted: true },
              { label: `${L.hazards} (2%)`, value: sar.format(r.employer.hazards), muted: true },
              { label: L.total, value: sar.format(r.total), muted: true },
              { label: L.net, value: sar.format(r.netPay) },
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
