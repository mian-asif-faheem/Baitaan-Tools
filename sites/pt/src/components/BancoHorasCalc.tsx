import { useMemo, useState } from "preact/hooks";
import { bancoDeHoras, hText, hm, type BankDay } from "@bt/tools/br";
import { getT, type Lang } from "../i18n";
import JornadaToggle, { type Divisor } from "./JornadaToggle";
import { NumberField, Note, Result, Rows, fieldClass, money } from "./form";

const week = (): BankDay[] =>
  Array.from({ length: 7 }, (_, i) => ({ start: i < 5 ? "08:00" : "", end: i === 0 ? "18:30" : i < 5 ? "17:24" : "", pause: i < 5 ? 60 : 0, expected: i < 5 }));

/** Hours a day over five days for each weekly total. */
const PER_DAY: Record<Divisor, string> = { "220": "8:48", "210": "8:24", "200": "8:00", "180": "7:12", "150": "6:00" };

/** "8:00", "-2:30" or "" → minutes; null when it can't be read. */
const signed = (s: string) => {
  const v = s.trim().replace("−", "-");
  if (v === "") return 0;
  const m = hm(v.replace(/^-/, ""));
  return m === null ? null : v.startsWith("-") ? -m : m;
};

export default function BancoHorasCalc({ lang = "pt" }: { lang?: Lang }) {
  const L = getT(lang).banco;
  const brl = money(lang);
  const [days, setDays] = useState(week);
  const [target, setTarget] = useState("8:24");
  const [divisor, setDivisor] = useState<Divisor>("210");
  const pick = (d: Divisor) => {
    setDivisor(d);
    setTarget(PER_DAY[d]);
  };
  const [previous, setPrevious] = useState("0:00");
  const [salary, setSalary] = useState("3000");
  const set = (i: number, patch: Partial<BankDay>) => setDays((d) => d.map((x, k) => (k === i ? { ...x, ...patch } : x)));

  const t = hm(target), p = signed(previous);
  const r = useMemo(
    () => (t === null || p === null ? null : bancoDeHoras({ days, target: t, previous: p, monthlySalary: Number(salary) || 0, divisor: Number(divisor) })),
    [days, t, p, salary, divisor],
  );

  return (
    <div class="bt-tool">
      <form class="bt-panel grid gap-6 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        <JornadaToggle lang={lang} value={divisor} onChange={pick} options={["210", "200", "180", "220"]} followDate />
        <label class="flex flex-col">
          <span class="bt-label">{L.target}</span>
          <input class={fieldClass} value={target} onInput={(e) => setTarget(e.currentTarget.value)} />
          <span class="bt-hint mt-1.5">{t === null ? L.badTime : L.targetHint}</span>
        </label>
        <label class="flex flex-col">
          <span class="bt-label">{L.previous}</span>
          <input class={fieldClass} value={previous} onInput={(e) => setPrevious(e.currentTarget.value)} />
          <span class="bt-hint mt-1.5">{p === null ? L.badTime : L.previousHint}</span>
        </label>
        <div class="grid gap-5 sm:col-span-2">
          {days.map((d, i) => (
            <fieldset class="m-0 min-w-0 border-0 border-t border-hair p-0 pt-4">
              <legend class="float-start p-0 text-base font-semibold">{L.days[i]}</legend>
              <bdi class="float-end text-sm tabular-nums text-muted" dir="ltr">{r ? hText(r.rows[i].diff) : ""}</bdi>
              <div class="clear-both grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
                <label class="bt-label flex min-w-0 flex-col">
                  {L.start}
                  <input class={fieldClass} type="time" value={d.start} onInput={(e) => set(i, { start: e.currentTarget.value })} />
                </label>
                <label class="bt-label flex min-w-0 flex-col">
                  {L.end}
                  <input class={fieldClass} type="time" value={d.end} onInput={(e) => set(i, { end: e.currentTarget.value })} />
                </label>
                <label class="bt-label flex min-w-0 flex-col">
                  {L.pause}
                  <input class={fieldClass} type="number" inputMode="numeric" min={0} value={String(d.pause)} onInput={(e) => set(i, { pause: Number(e.currentTarget.value) || 0 })} />
                </label>
                <label class="bt-check self-end sm:col-span-3">
                  <input type="checkbox" checked={d.expected} onChange={(e) => set(i, { expected: e.currentTarget.checked })} />
                  <span class="pt-px">{L.expected}</span>
                </label>
              </div>
            </fieldset>
          ))}
        </div>
        <NumberField class="sm:col-span-2" label={L.salary} value={salary} onInput={setSalary} min={0} />
      </form>
      {r ? (
        <Result label={L.result} value={r.balance} format={hText} sub={`${L.week}: ${hText(r.week)}`}>
          {r.over10 && <p class="mt-3 text-sm">{L.over10}</p>}
          <Rows
            rows={[
              { label: L.worked, value: hText(r.worked), muted: true },
              { label: L.expectedRow, value: hText(r.expected), muted: true },
              { label: L.previousRow, value: hText(p!), muted: true },
              { label: L.result, value: hText(r.balance), strong: true },
              ...(r.payout > 0 ? [{ label: L.payout, value: brl.format(r.payout) }] : []),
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
