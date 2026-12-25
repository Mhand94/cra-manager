import { cn } from "cn";
import Link from "next/link";
import { Children, type ReactNode } from "react";
import type { Icon } from "@/components/icons";
import { Initials } from "@/components/kit/core";
import { Badge } from "@/components/ui/badge";

/**
 * Briques de l'accueil « chiffres puis graphique » : la bande de chiffres clés
 * et les listes courtes qui accompagnent le graphique. Le choix du mois est dans `nav.tsx`.
 */

const TONES = { todo: "cream", late: "rose", done: "mint", plain: "sand" } as const;
/**
 * À poser sur un bloc dont le contenu dépend du mois : atténué pendant qu'un autre mois se charge (voir `HomeNav`),
 * et seulement si l'attente dépasse 200 ms. Reste ici, côté serveur : exportée d'un fichier client, ce ne serait plus une chaîne.
 */
export const WAITING = "transition-opacity group-data-[pending]/home:opacity-50 group-data-[pending]/home:delay-200";

export type KpiTone = keyof typeof TONES;

const COLS = { 1: "@4xl:grid-cols-1", 2: "@4xl:grid-cols-2", 3: "@4xl:grid-cols-3", 4: "@4xl:grid-cols-4" } as const;

/**
 * Bande des chiffres clés : une seule carte, une case par chiffre, séparées par un filet.
 * Les chiffres décrivent le même mois : ils tiennent dans un même objet, pas dans quatre cartes.
 * Le filet est le fond qui passe entre les cases. Sur téléphone : deux colonnes, une case seule en bas prend la largeur.
 */
export function Kpis({ children, className }: { children: ReactNode; className?: string }) {
  const n = Math.min(4, Math.max(1, Children.count(children))) as keyof typeof COLS;
  return (
    <div className={cn("col-span-full rounded-lg bg-hairline p-px", className)}>
      <div className={cn("grid gap-px overflow-hidden rounded-[calc(var(--radius-lg)-1px)]", n > 1 && "grid-cols-2", COLS[n], "[&>*:last-child:nth-child(odd)]:col-span-2 @4xl:[&>*:last-child:nth-child(odd)]:col-span-1")}>
        {children}
      </div>
    </div>
  );
}

/** Évolution par rapport à la période d'avant : une pastille bleue, flèche et pourcentage. Le pied de la case dit par rapport à quoi. */
export const Delta = ({ icon: Glyph, children }: { icon: Icon; children: ReactNode }) => (
  <span className="tabular mb-0.5 inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-wash px-2.5 text-sm font-semibold text-brand-deep @max-[13rem]:hidden">
    <Glyph className="size-4" strokeWidth={2} aria-hidden />{children}
  </span>
);

/** Les personnes derrière un chiffre : trois pastilles au plus, côte à côte (un chevauchement couperait les initiales). Décor : le pied ou le tableau les nomme. */
function Stack({ names, max = 3 }: { names: string[]; max?: number }) {
  const shown = names.slice(0, names.length > max ? max - 1 : max);
  return (
    <span className="flex shrink-0 gap-1 @max-[13rem]:hidden" aria-hidden>
      {shown.map((n, i) => <Initials key={i} name={n} className="size-7" />)}
      {names.length > shown.length ? <span className="tabular grid h-7 min-w-7 place-items-center rounded-full bg-hairline px-1.5 text-xs font-semibold text-coal">+{names.length - shown.length}</span> : null}
    </span>
  );
}

/**
 * Chiffre clé, une case de la bande. De haut en bas : une icône blanche sur pastille `brand` (le bleu de la bande) et le libellé,
 * le chiffre et son unité, avec à droite les personnes concernées, l'évolution (`aside`) ou, à défaut, la pastille d'état,
 * qui n'existe que si elle dit quelque chose que le libellé ne dit pas (en retard, à jour) ;
 * une jauge quand le chiffre est la part d'un tout ; une ligne qui dit de quoi il s'agit.
 * Toute la case mène à la liste qu'elle compte : elle se teinte au survol et à l'appui.
 */
export function Kpi({ icon: Glyph, label, badge, tone = "plain", value, unit, faces, aside, meter, foot, href }: {
  icon: Icon; label: string; badge?: string; tone?: KpiTone; value: ReactNode; unit?: string;
  faces?: string[]; aside?: ReactNode; meter?: { value: number; max: number }; foot: ReactNode; href: string;
}) {
  // La pastille d'état se place à droite du chiffre ; si des personnes ou une évolution y sont déjà, elle monte à côté du libellé.
  const right = faces?.length ? <Stack names={faces} /> : aside;
  const state = (className: string) => (badge ? <Badge variant={TONES[tone]} className={className}>{badge}</Badge> : null);
  return (
    <Link href={href} className="group @container flex min-w-0 flex-col gap-2 bg-surface p-4 outline-none transition-colors duration-150 ease-out hover:bg-canvas focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-hairline sm:px-5">
      <span className="flex min-h-7 items-center justify-between gap-2">
        {/* Case étroite : l'icône passe au-dessus du libellé, qui reste entier. */}
        <span className="flex min-w-0 flex-col items-start gap-2 @[13rem]:flex-row @[13rem]:items-center">
          <span className="grid size-7 shrink-0 place-items-center rounded-md bg-brand text-surface transition-colors duration-150 ease-out group-hover:bg-brand-deep" aria-hidden><Glyph className="size-4" strokeWidth={1.75} /></span>
          <span className="max-w-full truncate text-sm font-medium text-coal">{label}</span>
        </span>
        {right ? state("hidden shrink-0 @[13rem]:inline-flex") : null}
      </span>
      <span className="flex items-end justify-between gap-2">
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          {/* Un mot (« Demain ») reste plus petit qu'un nombre. */}
          <span className={cn("figure tabular leading-none whitespace-nowrap text-ink", typeof value === "string" ? "text-xl @[11rem]:text-2xl" : "text-2xl @[11rem]:text-3xl")}>{value}</span>
          {unit ? <span className="text-sm text-muted-foreground">{unit}</span> : null}
        </span>
        {right ?? state("mb-1 hidden shrink-0 @[13rem]:inline-flex")}
      </span>
      {/* Case étroite : la pastille passe sous le chiffre, pour que les chiffres restent alignés d'une case à l'autre. */}
      {state("self-start @[13rem]:hidden")}
      {meter && meter.max > 0 ? (
        <span className="mt-1 block h-1 w-full overflow-hidden rounded-full bg-hairline group-active:bg-line" aria-hidden>
          <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.max(0, Math.min(100, (meter.value / meter.max) * 100))}%` }} />
        </span>
      ) : null}
      <span className="mt-auto line-clamp-2 pt-0.5 text-sm text-pretty text-muted-foreground [&_svg]:mr-1 [&_svg]:inline [&_svg]:size-4 [&_svg]:align-[-3px]">{foot}</span>
    </Link>
  );
}

export interface Line { key: string; href: string; lead: ReactNode; title: string; detail: string; end?: string; note?: string }

/**
 * Liste courte à côté du graphique, d'un bord à l'autre de la carte : chaque ligne ouvre ce qu'elle nomme.
 * À droite, l'essentiel (les dates, l'état) et dessous une précision (dans combien de temps).
 */
export function Lines({ items, label }: { items: Line[]; label: string }) {
  return (
    <ul aria-label={label} className="divide-y divide-hairline border-t border-hairline">
      {items.map((i) => (
        <li key={i.key}>
          <Link href={i.href} className="group flex min-h-16 items-center gap-3 px-4 py-2.5 outline-none transition-colors duration-150 ease-out hover:bg-canvas focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-hairline sm:px-5">
            {i.lead}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{i.title}</span>
              <span className="block truncate text-xs text-muted-foreground">{i.detail}</span>
            </span>
            {i.end || i.note ? (
              <span className="shrink-0 text-right">
                {i.end ? <span className="tabular block text-sm font-medium text-ink">{i.end}</span> : null}
                {i.note ? <span className="block text-xs text-muted-foreground">{i.note}</span> : null}
              </span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Soldes de congés : ce qu'il reste, sur une jauge qui se vide à mesure que les jours sont pris. */
export function Balances({ items }: { items: { key: string; label: string; remaining: number; granted: number; text: string }[] }) {
  return (
    <ul className="grid gap-3.5 px-4 py-4 sm:px-5">
      {items.map((b) => (
        <li key={b.key}>
          <span className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-medium">{b.label}</span>
            <span className="tabular shrink-0 text-muted-foreground">{b.text}</span>
          </span>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-hairline" aria-hidden>
            <span className="block h-full rounded-full bg-brand" style={{ width: `${b.granted > 0 ? Math.min(100, Math.max(0, (b.remaining / b.granted) * 100)) : 0}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Feuillet de calendrier, à la place d'une pastille quand la ligne parle d'un jour. */
export const Leaf = ({ top, main }: { top: string; main: ReactNode }) => (
  <span className="grid size-9 shrink-0 content-center justify-items-center gap-0.5 rounded-md bg-wash leading-none" aria-hidden>
    <span className="text-[10px] font-medium text-brand-deep">{top}</span>
    <span className="tabular text-sm font-semibold text-brand-deep">{main}</span>
  </span>
);

/** Quand il n'y a rien à lister : une phrase, dans un aplat calme qui tient la hauteur de la carte. */
export const Quiet = ({ children }: { children: ReactNode }) => (
  <p className="mx-4 mb-4 grid min-h-24 flex-1 place-items-center rounded-md bg-canvas p-4 text-center text-sm text-pretty text-muted-foreground sm:mx-5 sm:mb-5">{children}</p>
);
