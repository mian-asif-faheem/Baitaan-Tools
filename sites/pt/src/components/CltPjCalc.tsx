import { useMemo, useState } from "preact/hooks";
import { cltYear, pjEquivalent, pjYear, type PjRegime } from "@bt/tools/br";
import { usePayYear, YearToggle } from "./pay-year";
import { getT, locale, type Lang } from "../i18n";
import { Check, NumberField, Note, Result, Rows, Toggle, money } from "./form";

export default function CltPjCalc({ lang = "pt" }: { lang?: Lang }) {
  const L = getT(lang).pj;
  const brl = money(lang);
  const { rates, note, year, setYear } = usePayYear(lang);
  const pct = (n: number) => n.toLocaleString(locale(lang), { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 2 });
  const [gross, setGross] = useState("6000");
  const [benefits, setBenefits] = useState("800");
  const [billing, setBilling] = useState("9000");
  const [months, setMonths] = useState("12");
  const [accountant, setAccountant] = useState("300");
  const [regime, setRegime] = useState<PjRegime>("fatorR");
  const [fgts, setFgts] = useState(true);

  const r = useMemo(() => {
    const g = Number(gross), b = Number(billing), m = Math.trunc(Number(months));
    if (!(g > 0) || !(m >= 1 && m <= 12)) return null;
    try {
      const clt = cltYear({ gross: g, benefits: Math.max(0, Number(benefits) || 0), includeFgts: fgts }, rates);
      const opts = { months: m, regime, accountant: Math.max(0, Number(accountant) || 0) };
      const pj = b > 0 && b * m <= 4_800_000 ? pjYear({ ...opts, monthlyBilling: b }, rates) : null;
      return { clt, pj, b, equal: pjEquivalent(clt.net, opts, rates) };
    } catch {
      return null;
    }
  }, [gross, benefits, billing, months, accountant, regime, fgts, rates]);

  const diff = r?.pj ? r.pj.net - r.clt.net : 0;
  const sub = r?.pj
    ? L.sub.replace("{b}", brl.format(r.b)).replace("{d}", (diff >= 0 ? L.more : L.less).replace("{v}", brl.format(Math.abs(diff))))
    : undefined;
  return (
    <div class="bt-tool">
      <form class="bt-panel grid gap-6 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        <YearToggle class="sm:col-span-2" lang={lang} value={year} onChange={setYear} />
        <NumberField label={L.clt} value={gross} onInput={setGross} min={0} />
        <NumberField label={L.benefits} hint={L.benefitsHint} value={benefits} onInput={setBenefits} min={0} />
        <NumberField label={L.billing} value={billing} onInput={setBilling} min={0} />
        <NumberField label={L.months} hint={L.monthsHint} value={months} onInput={setMonths} min={1} max={12} step="1" />
        <NumberField class="sm:col-span-2" label={L.accountant} value={accountant} onInput={setAccountant} min={0} />
        <Toggle
          class="sm:col-span-2"
          legend={L.regime}
          value={regime}
          onChange={setRegime}
          variant="rows"
          options={[
            { value: "fatorR", label: L.fatorR, sub: L.fatorRSub },
            { value: "minimo", label: L.minimo, sub: L.minimoSub },
            { value: "anexoIII", label: L.anexoIII, sub: L.anexoIIISub },
          ]}
        />
        <Check class="sm:col-span-2" label={L.fgts} checked={fgts} onChange={setFgts} />
      </form>
      {r ? (
        <Result label={L.result} {...(r.equal === null ? { amount: L.resultNone, valueDir: "auto" as const } : { value: r.equal, format: brl.format })} sub={sub}>
          <p class="mt-4 mb-1 text-sm font-semibold">{L.cltTitle}</p>
          <Rows
            rows={[
              { label: L.salaries, value: brl.format(r.clt.salaries), muted: true },
              { label: L.holiday, value: brl.format(r.clt.holiday), muted: true },
              { label: L.thirteenth, value: brl.format(r.clt.thirteenth), muted: true },
              ...(fgts ? [{ label: L.fgtsRow, value: brl.format(r.clt.fgts), muted: true }] : []),
              { label: L.perks, value: brl.format(r.clt.perks), muted: true },
              { label: L.cltTotal, value: brl.format(r.clt.net), strong: true },
            ]}
          />
          {r.pj && (
            <>
              <p class="mt-5 mb-1 text-sm font-semibold">{L.pjTitle}</p>
              <Rows
                rows={[
                  { label: L.revenue, value: brl.format(r.pj.revenue), muted: true },
                  { label: L.das.replace("{a}", r.pj.annex).replace("{r}", pct(r.pj.effectiveRate)), value: brl.format(-r.pj.das), muted: true },
                  { label: L.inss, value: brl.format(-r.pj.inss), muted: true },
                  { label: L.ir, value: brl.format(r.pj.ir ? -r.pj.ir : 0), muted: true },
                  { label: L.accounting, value: brl.format(r.pj.accounting ? -r.pj.accounting : 0), muted: true },
                  ...(r.pj.withholding ? [{ label: L.withholding, value: brl.format(-r.pj.withholding), muted: true }] : []),
                  { label: L.pjTotal, value: brl.format(r.pj.net), strong: true },
                ]}
              />
            </>
          )}
        </Result>
      ) : (
        <Result label={L.result} amount="—" />
      )}
      <Note>{L.disclaimer}{note}</Note>
    </div>
  );
}
