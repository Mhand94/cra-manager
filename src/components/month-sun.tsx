import { cn } from "cn";
import { daysOfMonth, monthOf, startOfWeek, weekday, yearOf, type ISODate } from "@/domain/dates";
import { legalHolidays } from "@/domain/holidays";

const SIZE = 640;
const CORE = 124;
const GAP = 12;
const ROUND = 8;

/** Portion d'anneau centrée sur l'angle bas droit. L'écart entre deux jours reste constant du centre vers le bord. */
function ray(r0: number, r1: number, day: number) {
  const inner = r0 + ROUND;
  const outer = r1 - ROUND;
  const inset = (r: number) => Math.asin((GAP / 2 + ROUND) / r);
  const at = (r: number, a: number) => `${(SIZE - r * Math.cos(a)).toFixed(2)} ${(SIZE - r * Math.sin(a)).toFixed(2)}`;
  const from = (Math.PI / 10) * day;
  const to = from + Math.PI / 10;
  return `M${at(inner, from + inset(inner))}L${at(outer, from + inset(outer))}A${outer} ${outer} 0 0 1 ${at(outer, to - inset(outer))}L${at(inner, to - inset(inner))}A${inner} ${inner} 0 0 0 ${at(inner, from + inset(inner))}Z`;
}

/**
 * Le mois en soleil levant : un anneau par semaine, un rayon par jour, du lundi au vendredi.
 * Blanc : jour passé ; rose : aujourd'hui ; bleu ciel : férié. Les couleurs viennent de la palette d'autocollants. Décor : rien à lire pour un lecteur d'écran.
 */
export function MonthSun({ today, className }: { today: ISODate; className?: string }) {
  const days = daysOfMonth(monthOf(today)).filter((d) => weekday(d) < 5);
  const weeks = [...new Set(days.map(startOfWeek))];
  const holidays = legalHolidays(yearOf(today));
  const pitch = (SIZE - CORE) / weeks.length;
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} preserveAspectRatio="xMaxYMax meet" aria-hidden className={cn("overflow-visible", className)}>
      {days.map((d, i) => {
        const r0 = CORE + GAP + weeks.indexOf(startOfWeek(d)) * pitch;
        const path = ray(r0, r0 + pitch - GAP, weekday(d));
        const lit = d === today ? "fill-pink stroke-pink" : holidays.has(d) ? "fill-sky stroke-sky" : d < today ? "fill-surface stroke-surface" : null;
        const shape = { d: path, strokeWidth: ROUND * 2, strokeLinejoin: "round" as const };
        return (
          <g key={d}>
            {/* L'opacité porte sur le tracé entier : le contour arrondi ne se voit pas par-dessus le fond. */}
            <path {...shape} className="fill-surface stroke-surface opacity-20" />
            {lit ? <path {...shape} className={cn("ray", lit)} style={{ animationDelay: `${300 + i * 45}ms` }} /> : null}
          </g>
        );
      })}
      {/* Disque entier, coupé par le panneau : aucun liseré au bord. */}
      <circle cx={SIZE} cy={SIZE} r={CORE} className="ray fill-purple" />
    </svg>
  );
}
