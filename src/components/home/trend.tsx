"use client";
import { cn } from "cn";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useId, useState, useTransition, type ReactNode } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, useXAxisScale, XAxis, YAxis } from "recharts";
import { formatNumber, formatRange, type ISODate } from "@/domain/dates";
import { PeriodPicker } from "./period";
import { Panel } from "./panel";
import { ChartLine } from "@/components/icons";

/** Un point de la courbe : un jour, une semaine ou un mois, selon la longueur de la période. */
export interface TrendPoint {
  key: string;
  /** Sous l'axe : « nov. », « 3 nov. ». */
  tick: string;
  /** Dans l'infobulle et le tableau : « Novembre 2026 », « Semaine du 2 au 8 novembre 2026 ». */
  title: string;
  worked: number;
  absent: number;
  /** Semaine ou mois pas encore terminé. */
  open?: boolean;
}
export type TrendUnit = "jour" | "semaine" | "mois";

/** Durée du tracé des courbes, de gauche à droite : à l'arrivée, puis, plus court, quand la période change. */
const DRAW = 550;
const REDRAW = 300;

/**
 * Deux teintes de trait pour une même courbe, coupées net au dernier point terminé :
 * pleine avant (`-plein`), visible seulement après (`-cours`) pour le tronçon en pointillés de la période en cours.
 */
function Split({ id, at }: { id: string; at: string }) {
  const x = useXAxisScale()?.(at);
  if (typeof x !== "number") return null;
  const stop = (on: boolean) => ({ stopColor: "var(--color-brand)", stopOpacity: on ? 1 : 0 });
  return (
    <defs>
      <linearGradient id={`${id}-plein`} gradientUnits="userSpaceOnUse" x1={x} x2={x + 0.5} y1={0} y2={0}><stop offset={0} style={stop(true)} /><stop offset={1} style={stop(false)} /></linearGradient>
      <linearGradient id={`${id}-cours`} gradientUnits="userSpaceOnUse" x1={x} x2={x + 0.5} y1={0} y2={0}><stop offset={0} style={stop(false)} /><stop offset={1} style={stop(true)} /></linearGradient>
    </defs>
  );
}

/** Infobulle : la période, puis une ligne par série (pastille, nom, valeur à droite). */
function Tip({ active, payload }: { active?: boolean; payload?: readonly { payload?: TrendPoint }[] }) {
  const p = payload?.[0]?.payload;
  if (!active || !p) return null;
  const row = (color: string, name: string, value: number) => (
    <p className="flex items-center gap-2 text-sm">
      <span className={cn("size-2 rounded-full", color)} />
      <span className="text-muted-foreground">{name}</span>
      <span className="tabular ml-auto pl-4 font-semibold text-ink">{formatNumber(value)} j</span>
    </p>
  );
  return (
    <div className="grid min-w-40 gap-1 rounded-lg bg-surface px-3 py-2.5 shadow-md ring-1 ring-hairline">
      <p className="text-xs text-muted-foreground">{p.title}{p.open ? ", en cours" : ""}</p>
      {row("bg-brand", "Travaillé", p.worked)}
      {row("bg-sky", "Absence", p.absent)}
    </div>
  );
}

/**
 * Jours saisis sur une période, en aires lissées : le travaillé en bleu, les absences en bleu clair, chacune sur un voile dégradé.
 * Rien d'autre sur le tracé (ni points ni valeurs) : les chiffres viennent au survol, avec un trait vertical en tirets.
 * La période se choisit dans `PeriodPicker` et vit dans l'adresse (`?du=…&au=…`) : le serveur renvoie les points au bon pas.
 * Le dernier point, s'il n'est pas terminé, est relié par un tronçon en pointillés.
 */
/** Un total de la période, une case de la bande sous l'en-tête : son nom (avec la pastille de sa courbe), puis le nombre. */
const Total = ({ mark, label, value }: { mark?: ReactNode; label: string; value: number }) => (
  <div className="min-w-0 bg-surface px-4 py-3 sm:px-5">
    <dt className="flex items-center gap-2 truncate text-sm text-muted-foreground">{mark}{label}</dt>
    <dd className="mt-1 flex items-baseline gap-1.5">
      <span className="figure tabular text-xl leading-none text-ink">{formatNumber(value)}</span>
      <span className="text-sm text-muted-foreground">{value >= 2 ? "jours" : "jour"}</span>
    </dd>
  </div>
);

export function Trend({ title, points, unit, from, to, today, custom, className }: {
  title: string; points: TrendPoint[]; unit: TrendUnit; from: ISODate; to: ISODate; today: ISODate; custom: boolean; className?: string;
}) {
  const id = `voile-${useId().replace(/[^a-z0-9]/gi, "")}`;
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const apply = (range: { from: ISODate; to: ISODate } | null) => {
    const next = new URLSearchParams(params);
    if (range) (next.set("du", range.from), next.set("au", range.to));
    else (next.delete("du"), next.delete("au"));
    start(() => router.push(next.size ? `${path}?${next}` : path, { scroll: false }));
  };

  const period = `${from} ${to}`;
  const [arrival] = useState(period);
  const last = points.length - 1;
  const partial = last > 0 && Boolean(points[last]!.open);
  const worked = points.reduce((n, p) => n + p.worked, 0);
  const absent = points.reduce((n, p) => n + p.absent, 0);
  // La moyenne ne compte que les périodes terminées : un mois en cours la tirerait vers le bas.
  const closed = points.filter((p) => !p.open);
  const ticks = new Map(points.map((p) => [p.key, p.tick]));
  const tick = ({ x, y, payload }: { x?: number | string; y?: number | string; payload?: { value: string } }) => (
    <text x={x} y={Number(y) + 16} textAnchor="middle" className="fill-stone text-xs">{payload ? ticks.get(payload.value) : ""}</text>
  );
  const veil = (name: string, color: string, top: number) => (
    <linearGradient id={`${id}-${name}`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" style={{ stopColor: color, stopOpacity: top }} />
      <stop offset="100%" style={{ stopColor: color, stopOpacity: 0 }} />
    </linearGradient>
  );
  const reveal = { type: "monotone", animationDuration: period === arrival ? DRAW : REDRAW, animationEasing: "ease-out", dot: false, activeDot: false, legendType: "none", strokeWidth: 2, strokeLinecap: "round" } as const;
  const active = (color: string) => ({ r: 4.5, fill: color, stroke: "var(--color-surface)", strokeWidth: 2 });

  return (
    <Panel
      icon={ChartLine} className={className} title={title} description={formatRange(from, to)} live
      action={<PeriodPicker from={from} to={to} today={today} custom={custom} onApply={apply} />}
    >
      {/* Les totaux de la période, en bande sous l'en-tête : ils servent aussi de légende, la pastille de chacun est la couleur de sa courbe. */}
      <dl className={cn("grid grid-cols-2 gap-px border-y border-hairline bg-hairline", closed.length > 1 && "sm:grid-cols-3 max-sm:[&>*:last-child]:col-span-2")}>
        <Total mark={<span className="size-2 rounded-full bg-brand" aria-hidden />} label="Travaillé" value={worked} />
        <Total mark={<span className="size-2 rounded-full bg-sky" aria-hidden />} label="Absences" value={absent} />
        {closed.length > 1 ? <Total label={`Moyenne par ${unit}`} value={Math.round((closed.reduce((n, p) => n + p.worked, 0) / closed.length) * 10) / 10} /> : null}
      </dl>
      {partial ? <p className="mx-4 mt-3 -mb-1 flex items-center justify-end gap-2 text-xs text-muted-foreground sm:mx-5"><span className="w-4 border-t-2 border-dotted border-brand" aria-hidden />{unit === "semaine" ? "Semaine" : "Mois"} en cours</p> : null}
      {points.length ? (
        // Le graphique prend la hauteur que la carte voisine lui laisse, jamais moins de 256 px.
        <div className={cn("relative m-4 min-h-64 min-w-0 flex-1 transition-opacity sm:m-5", pending && "opacity-50 delay-200")} aria-hidden>
          <div className="absolute inset-0">
            <ResponsiveContainer width="100%" height="100%">
              {/* La clé rejoue le tracé quand la période change. */}
              <AreaChart key={period} data={points} margin={{ top: 8, right: 16, bottom: 0, left: 0 }} accessibilityLayer={false}>
                <defs>
                  {veil("travail", "var(--color-brand)", 0.24)}
                  {veil("absence", "var(--color-sky)", 0.22)}
                </defs>
                {partial ? <Split id={id} at={points[last - 1]!.key} /> : null}
                <CartesianGrid vertical={false} stroke="var(--color-hairline)" />
                <XAxis dataKey="key" axisLine={false} tickLine={false} tick={tick} height={28} minTickGap={12} />
                <YAxis width={40} axisLine={false} tickLine={false} tickCount={5} tick={{ fontSize: 12, fill: "var(--color-stone)" }} tickFormatter={(v: number) => formatNumber(v)} />
                <Tooltip content={<Tip />} cursor={{ stroke: "var(--color-ash)", strokeWidth: 1, strokeDasharray: "4 4" }} isAnimationActive={false} offset={14} />
                <Area {...reveal} dataKey="worked" stroke="none" fill={`url(#${id}-travail)`} fillOpacity={1} />
                <Area {...reveal} dataKey="absent" stroke="var(--color-sky)" fill={`url(#${id}-absence)`} fillOpacity={1} activeDot={active("var(--color-sky)")} />
                {/* La même courbe deux fois quand le dernier point n'est pas terminé : pleine jusqu'à l'avant-dernier, en pointillés ensuite. */}
                <Area {...reveal} dataKey="worked" fill="none" stroke={partial ? `url(#${id}-plein)` : "var(--color-brand)"} activeDot={active("var(--color-brand)")} />
                {partial ? <Area {...reveal} dataKey="worked" fill="none" stroke={`url(#${id}-cours)`} strokeDasharray="1 6" /> : null}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <p className="m-4 grid min-h-64 flex-1 place-items-center rounded-md bg-canvas p-4 text-center sm:m-5 text-sm text-muted-foreground">Aucun jour saisi sur cette période.</p>
      )}
      {/* Les mêmes chiffres en tableau, pour qui ne voit pas le graphique. */}
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <thead><tr><th scope="col">Période</th><th scope="col">Jours travaillés</th><th scope="col">Jours d’absence</th></tr></thead>
          <tbody>
            {points.map((p) => <tr key={p.key}><th scope="row">{p.title}</th><td>{formatNumber(p.worked)}</td><td>{formatNumber(p.absent)}</td></tr>)}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
