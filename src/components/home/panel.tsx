import { cn } from "cn";
import type { ReactNode } from "react";
import type { Icon } from "@/components/icons";

/**
 * Carte de l'accueil à en-tête, pour le graphique et la liste d'en face : une icône blanche sur pastille `brand`,
 * le titre (avec un compte s'il y a de quoi faire), une précision dessous, une action à droite.
 * Le contenu vient dessous, bord à bord : chaque bloc pose ses propres marges et ses filets.
 * Sans directive client : sert aussi bien à la page (serveur) qu'au graphique (client).
 */
export function Panel({ icon: Glyph, title, count, description, live, action, children, className }: {
  icon: Icon; title: string; count?: number; description?: ReactNode; live?: boolean; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section className={cn("flex min-w-0 flex-col overflow-hidden rounded-lg border border-hairline bg-surface", className)}>
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-brand text-surface" aria-hidden><Glyph className="size-5" strokeWidth={1.75} /></span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-base">{title}</h2>
              {count ? <span className="tabular grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-wash px-1.5 text-xs font-semibold text-brand-deep" aria-hidden>{count}</span> : null}
            </div>
            {description ? <p className="text-sm text-pretty text-muted-foreground first-letter:uppercase" aria-live={live ? "polite" : undefined}>{description}</p> : null}
          </div>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

/** Second groupe dans une carte : son titre sur un bandeau `canvas`, d'un bord à l'autre, puis son contenu. */
export const Band = ({ title, children }: { title: string; children: ReactNode }) => (
  <>
    <h3 className="border-y border-hairline bg-canvas px-4 py-2 text-sm font-medium text-coal sm:px-5">{title}</h3>
    {children}
  </>
);
