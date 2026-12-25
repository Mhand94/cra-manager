import { Skeleton } from "@/components/ui/skeleton";

/**
 * Même ossature que l'accueil, aux mêmes hauteurs et sur la même grille (voir `page.tsx`),
 * pour que rien ne saute quand le contenu arrive : le bonjour, la bande de chiffres clés, le graphique et sa liste, le tableau.
 */
export default function Loading() {
  return (
    <div role="status" aria-label="Chargement">
      <Skeleton className="mb-2 h-10 w-64" />
      <Skeleton className="mb-4 h-6 w-40 sm:mb-6 lg:mb-8" />
      {/* Sur téléphone, le choix du mois passe sous le bonjour. */}
      <Skeleton className="mb-6 h-9.5 sm:hidden" />
      <div className="@container">
        <div className="grid grid-cols-1 gap-4 @5xl:grid-cols-12 @5xl:gap-5">
          <Skeleton className="col-span-full h-98 rounded-lg sm:h-72 @4xl:h-36" />
          <Skeleton className="h-147 rounded-lg sm:h-118 @5xl:col-span-8" />
          <Skeleton className="h-109 rounded-lg @5xl:col-span-4 @5xl:h-118" />
          <Skeleton className="col-span-full h-137 rounded-lg sm:h-118" />
        </div>
      </div>
    </div>
  );
}
