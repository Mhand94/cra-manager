import { cn } from "cn";
import { APP_NAME, LOGO } from "@/assets/logo";

/** `color` : pictogramme indigo et nom à l'encre, sur fond clair. `white` : tout en blanc, sur la bande de nuit. */
type Tone = "color" | "white";

/** Logo par défaut : le pictogramme et le nom de l'application. Sa taille suit celle du texte (`text-…`). */
export function Logo({ tone = "color", className }: { tone?: Tone; className?: string }) {
  return (
    <span
      role="img"
      aria-label={APP_NAME}
      className={cn("inline-flex shrink-0 items-center gap-[0.4em] font-display leading-none font-semibold tracking-[-0.02em] whitespace-nowrap", tone === "white" ? "text-surface" : "text-ink", className)}
    >
      <LogoMark tone={tone} className="size-[1.5em]" />
      <span aria-hidden>{APP_NAME}</span>
    </span>
  );
}

/** Pictogramme seul, pour les petits espaces. */
export function LogoMark({ tone = "color", className }: { tone?: Tone; className?: string }) {
  return (
    <svg viewBox={LOGO.mark.viewBox} aria-hidden className={cn("shrink-0", className)}>
      <path d={LOGO.mark.path} fill={tone === "white" ? "#ffffff" : LOGO.color} fillRule="evenodd" />
    </svg>
  );
}
