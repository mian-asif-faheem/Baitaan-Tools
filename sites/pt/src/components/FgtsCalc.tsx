import { useMemo, useState } from "preact/hooks";
import { fgts, type FgtsExit } from "@bt/tools/br";
import { getT, type Lang } from "../i18n";
import { Check, NumberField, Note, Result, Rows, Toggle, money } from "./form";

export default function FgtsCalc({ lang = "pt" }: { lang?: Lang }) {
  const t = getT(lang);
  const L = t.fgts;
  const brl = money(lang);
  const [salary, setSalary] = useState("3000");
  const [months, setMonths] = useState("36");
  const [balance, setBalance] = useState("");
  const [exit, setExit] = useState<FgtsExit>("semJustaCausa");
  const [apprentice, setApprentice] = useState(false);
  const [aniversario, setAniversario] = useState(false);

  const r = useMemo(() => {
    const s = Number(salary);
    const m = Number(months);
    if (!(s > 0) || !(m >= 0)) return null;
    const b = Number(balance);
    return fgts({ monthlySalary: s, months: m, apprentice, knownBalance: b > 0 ? b : undefined, exit, saqueAniversario: aniversario });
  }, [salary, months, balance, exit, apprentice, aniversario]);

  return (
    <div class="bt-tool">
      <form class="bt-panel grid gap-6 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        <NumberField label={L.salary} value={salary} onInput={setSalary} min={0} />
        <NumberField label={L.months} hint={L.monthsHint} value={months} onInput={setMonths} min={0} step="1" />
        <NumberField class="sm:col-span-2" label={L.balance} hint={L.balanceHint} value={balance} onInput={setBalance} min={0} />
        <Toggle
          class="sm:col-span-2"
          legend={L.exit}
          value={exit}
          onChange={setExit}
          variant="rows"
          options={[
            { value: "semJustaCausa", label: L.semJustaCausa, sub: L.semJustaCausaSub },
            { value: "acordo", label: L.acordo, sub: L.acordoSub },
            { value: "pedidoDemissao", label: L.pedidoDemissao, sub: L.noWithdrawSub },
            { value: "justaCausa", label: L.justaCausa, sub: L.noWithdrawSub },
          ]}
        />
        <Check class="sm:col-span-2" label={L.aniversario} checked={aniversario} onChange={setAniversario} />
        <Check class="sm:col-span-2" label={L.apprentice} checked={apprentice} onChange={setApprentice} />
      </form>
      {r ? (
        <Result label={L.result} value={r.totalAvailable} format={brl.format} sub={`${L.monthly}: ${brl.format(r.monthlyDeposit)}`}>
          <Rows
            rows={[
              ...(r.usedKnownBalance
                ? []
                : [
                    { label: L.deposits, value: brl.format(r.deposits), muted: true },
                    { label: L.interest, value: brl.format(r.interest), muted: true },
                  ]),
              { label: r.usedKnownBalance ? L.balanceUsed : L.balanceProjected, value: brl.format(r.balance) },
              { label: `${L.fine} (${Math.round(r.fineRate * 100)}%)`, value: brl.format(r.fine) },
              { label: L.withdrawBalance, value: brl.format(r.balanceWithdrawable) },
              { label: L.result, value: brl.format(r.totalAvailable), strong: true },
            ]}
          />
          {aniversario && (exit === "semJustaCausa" || exit === "acordo") && <p class="mt-3 text-sm">{L.aniversarioNote}</p>}
        </Result>
      ) : (
        <Result label={L.result} amount="—" />
      )}
      <Note>{L.disclaimer}</Note>
    </div>
  );
}
