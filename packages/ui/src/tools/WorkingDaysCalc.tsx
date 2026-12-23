import type { ComponentChildren } from "preact";
import { useMemo, useState } from "preact/hooks";
import { addWorkingDays, holidaysBetween, workingDays, type Holiday } from "@bt/tools/holidays";
import { Check, NumberField, Note, Result, Rows, Toggle, fieldClass } from "../form";

export interface WorkingDaysLabels {
  mode: string;
  modeCount: string;
  modeAdd: string;
  start: string;
  end: string;
  days: string;
  daysHint: string;
  saturdays: string;
  includeStart: string;
  optional?: string;
  resultCount: string;
  resultAdd: string;
  calendar: string;
  weekends: string;
  holidays: string;
  none: string;
  note: string;
}

const today = () => new Date().toISOString().slice(0, 10);
const plusDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Working days between two dates, or a date N working days away, with national holidays. */
export default function WorkingDaysCalc(props: {
  country: "mx" | "br" | "sa" | "ae";
  lang: "es" | "pt" | "ar" | "en";
  L: WorkingDaysLabels;
  /** Holidays for countries outside @bt/tools/holidays (the Gulf ones need the Hijri calendar). */
  holidaysFor?: (start: string, end: string) => Holiday[];
  /** Weekly rest days: the usual two, and the single one when Saturday is worked. */
  weekend?: { two: number[]; one: number[] };
  /** Extra field at the top of the form. */
  top?: ComponentChildren;
}) {
  const { L, country } = props;
  const loc = props.lang === "en" ? "en-GB" : props.lang === "pt" ? "pt-BR" : props.lang === "ar" ? "ar-u-nu-latn" : "es-MX";
  const long = new Intl.DateTimeFormat(loc, { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const short = new Intl.DateTimeFormat(loc, { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const fmt = (iso: string, f = short) => f.format(new Date(`${iso}T00:00:00Z`)).replace(/^(\S+)، /, "$1 ");
  const [mode, setMode] = useState<"count" | "add">("count");
  const [start, setStart] = useState(today());
  const [end, setEnd] = useState(plusDays(today(), 30));
  const [n, setN] = useState("15");
  const [saturdays, setSaturdays] = useState(false);
  const [withStart, setWithStart] = useState(true);
  const [optional, setOptional] = useState(false);
  const week = props.weekend ?? { two: [0, 6], one: [0] };
  const weekend = saturdays ? week.one : week.two;
  const list = (a: string, b: string) => props.holidaysFor?.(a, b) ?? holidaysBetween(country as "mx" | "br", a, b, optional);

  const r = useMemo(() => {
    try {
      if (mode === "count") {
        const holidays = list(start, end);
        return { kind: "count" as const, ...workingDays(start, end, { holidays, weekend, includeStart: withStart }) };
      }
      const days = Math.trunc(Number(n));
      if (!Number.isFinite(days) || Math.abs(days) > 3650) return null;
      const far = plusDays(start, Math.sign(days || 1) * (Math.abs(days) * 2 + 60));
      const holidays = list(start, far);
      const date = addWorkingDays(start, days, { holidays, weekend });
      return { kind: "add" as const, date, ...workingDays(start, date, { holidays, weekend, includeStart: false }) };
    } catch {
      return null;
    }
  }, [mode, start, end, n, saturdays, withStart, optional, country]);

  const name = (h: { name: { local: string; en: string } }) => (props.lang === "en" ? h.name.en : h.name.local);

  return (
    <div class="bt-tool">
      <form class="bt-panel grid gap-6 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        {props.top}
        <Toggle
          class="sm:col-span-2"
          legend={L.mode}
          value={mode}
          onChange={setMode}
          options={[
            { value: "count", label: L.modeCount },
            { value: "add", label: L.modeAdd },
          ]}
        />
        <label class="bt-label flex flex-col">
          {L.start}
          <input class={fieldClass} type="date" value={start} onInput={(e) => setStart(e.currentTarget.value)} />
        </label>
        {mode === "count" ? (
          <label class="bt-label flex flex-col">
            {L.end}
            <input class={fieldClass} type="date" value={end} onInput={(e) => setEnd(e.currentTarget.value)} />
          </label>
        ) : (
          <NumberField label={L.days} hint={L.daysHint} value={n} onInput={setN} step="1" />
        )}
        <Check class="sm:col-span-2" label={L.saturdays} checked={saturdays} onChange={setSaturdays} />
        {mode === "count" && <Check class="sm:col-span-2" label={L.includeStart} checked={withStart} onChange={setWithStart} />}
        {L.optional && <Check class="sm:col-span-2" label={L.optional} checked={optional} onChange={setOptional} />}
      </form>
      {r ? (
        <Result
          label={r.kind === "count" ? L.resultCount : L.resultAdd}
          amount={r.kind === "count" ? String(r.workingDays) : fmt(r.date, long)}
          valueDir="auto"
        >
          <Rows
            rows={[
              { label: L.calendar, value: String(r.calendarDays), muted: true },
              { label: L.weekends, value: String(r.weekendDays), muted: true },
              { label: L.holidays, value: String(r.holidays.length), muted: true },
            ]}
          />
          {r.holidays.length > 0 ? (
            <ul class="m-0 mt-3 list-none space-y-1 p-0 text-sm">
              {r.holidays.map((h) => (
                <li>
                  <bdi>{fmt(h.date)}</bdi> · {name(h)}
                </li>
              ))}
            </ul>
          ) : (
            <p class="mt-3 text-sm text-muted">{L.none}</p>
          )}
        </Result>
      ) : (
        <Result label={mode === "count" ? L.resultCount : L.resultAdd} amount="—" />
      )}
      <Note>{L.note}</Note>
    </div>
  );
}
