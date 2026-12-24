import { useEffect } from "preact/hooks";
import { fullTimeWeek } from "@bt/tools/br";
import { getT, type Lang } from "../i18n";
import { Toggle } from "./form";

export type Divisor = "220" | "210" | "200" | "180" | "150";
export const JORNADAS: Divisor[] = ["210", "200", "180", "150"];

/** Weekly hours. 44 h is only for work done to 15 Dec 2026. When 40 h becomes the limit, a full-time default moves to it. */
export default function JornadaToggle(props: { lang: Lang; value: Divisor; onChange: (d: Divisor) => void; options: Divisor[]; followDate?: boolean }) {
  const L = getT(props.lang).horas;
  useEffect(() => {
    if (props.followDate && fullTimeWeek(new Date().toISOString().slice(0, 10)).divisor === 200) props.onChange("200");
  }, []);
  const label: Record<Divisor, string> = { "220": L.j44, "210": L.j42, "200": L.j40, "180": L.j36, "150": L.j30 };
  return (
    <Toggle class="sm:col-span-2" legend={L.jornada} value={props.value} onChange={props.onChange} options={props.options.map((v) => ({ value: v, label: label[v] }))} />
  );
}
