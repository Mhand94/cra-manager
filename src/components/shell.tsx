"use client";

import { cn } from "cn";
import { APP_NAME } from "@/assets/logo";
import { Logo, LogoMark } from "@/components/logo";
import { Beach, Building, CalendarDays, CalendarTeam, ChevronDown, ChevronLeft, ClipboardCheck, Home, LogOut, Luggage, Menu, Settings, User, Users, type Icon } from "@/components/icons";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem,
  SidebarProvider, useSidebar,
} from "@/components/ui/sidebar";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { formatMonthTitle } from "@/domain/dates";
import { keepAliveAction, signOutAction } from "@/server/actions";
import { Button, Initials } from "./kit/core";
import { Dialog, DialogActions } from "./kit/dialog";
import { Search, type SearchEntry } from "./search";

interface Item {
  href: string;
  label: string;
  short?: string;
  icon: Icon;
  count?: number;
}

export interface ShellProps {
  user: { name: string; admin: boolean; staff: boolean; tracksCra: boolean };
  company: { name: string; logo: string | null };
  counts: { cra: number; leave: number };
  /** Fiches que la recherche peut ouvrir. Vide pour un salarié. */
  directory: { people: { id: string; name: string; staff: boolean }[]; clients: { id: string; name: string }[] };
  idleMinutes: number;
  children: ReactNode;
}

function navigation({ user, counts }: Pick<ShellProps, "user" | "counts">) {
  const home: Item = { href: "/accueil", label: "Accueil", icon: Home };
  const calendar: Item = { href: "/calendrier", label: "Calendrier", icon: CalendarTeam };
  const own: Item[] = [
    ...(user.tracksCra ? [{ href: "/cra", label: "Mon CRA", short: "CRA", icon: CalendarDays }] : []),
    ...(user.staff ? [{ href: "/conges", label: "Mes congés", short: "Congés", icon: Luggage }] : []),
  ];
  if (!user.admin) return { groups: [{ items: [home] }, { title: "Mon espace", items: own }, { title: "Équipe", items: [calendar] }], foot: [], tabs: [home, ...own, calendar] };
  const review: Item[] = [
    { href: "/gestion/cra", label: "CRA", icon: ClipboardCheck, count: counts.cra },
    { href: "/gestion/conges", label: "Congés", icon: Beach, count: counts.leave },
  ];
  const manage: Item[] = [
    { href: "/gestion/clients", label: "Clients et missions", icon: Building },
    { href: "/gestion/salaries", label: "Salariés", icon: Users },
  ];
  return {
    groups: [{ items: [home, calendar] }, { title: "Équipe", items: [...review, ...manage] }, ...(own.length ? [{ title: "Mon espace", items: own }] : [])],
    foot: [{ href: "/gestion/parametres", label: "Paramètres", icon: Settings }] satisfies Item[],
    tabs: [home, ...review, calendar],
  };
}

/**
 * Cadre de l'application : barre latérale et barre du haut blanches, séparées du reste par un filet
 * (recherche à gauche, files d'attente et compte à droite), puis le contenu en cartes blanches sur le papier chaud.
 */
export function Shell(props: ShellProps & { sidebarOpen: boolean }) {
  const { children, idleMinutes, sidebarOpen } = props;
  return (
    <TooltipProvider delayDuration={200}>
      <SidebarProvider defaultOpen={sidebarOpen} className="max-lg:flex-col">
        <a href="#contenu" className="sr-only z-50 rounded-md bg-surface px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
          Aller au contenu
        </a>
        <AppSidebar {...props} />
        <SidebarInset className="min-w-0">
          <TopBar {...props} />
          {/* 40 px de marge de chaque côté ; 24 sur tablette, 16 sur téléphone. */}
          <main id="contenu" tabIndex={-1} className="w-full flex-1 px-4 pt-6 pb-28 focus:outline-none sm:px-6 lg:px-10 lg:pt-8 lg:pb-10">
            <Crumbs {...props} />
            {children}
          </main>
        </SidebarInset>
        <MobileTabs {...props} />
        <IdleGuard minutes={idleMinutes} />
      </SidebarProvider>
    </TooltipProvider>
  );
}

const useActive = () => {
  const path = usePathname();
  return (href: string) => path === href || path.startsWith(`${href}/`);
};

function Brand({ company, className }: Pick<ShellProps, "company"> & { className?: string }) {
  return (
    <Link href="/accueil" className={cn("flex h-12 min-w-0 items-center rounded-md px-2", className)} aria-label={`${company.logo ? company.name : APP_NAME}, accueil`}>
      {company.logo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={company.logo} alt={company.name} className="max-h-8 max-w-36 object-contain" />
      ) : (
        <Logo className="text-lg" />
      )}
    </Link>
  );
}

function NavItem({ item }: { item: Item }) {
  const on = useActive()(item.href);
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={on} tooltip={item.count ? `${item.label} (${item.count})` : item.label} className={NAV}>
        <Link href={item.href} onClick={() => setOpenMobile(false)} aria-current={on ? "page" : undefined}>
          <item.icon strokeWidth={1.75} aria-hidden />
          <span className="flex-1 truncate">{item.label}{item.count ? <span className="sr-only">, {item.count} à traiter</span> : null}</span>
        </Link>
      </SidebarMenuButton>
      {item.count ? (
        <>
          <SidebarMenuBadge className="top-1/2! right-2.5 -translate-y-1/2 rounded-4xl bg-brand px-1.5 font-semibold text-surface!" aria-hidden>{item.count}</SidebarMenuBadge>
          <span className="absolute top-1 right-1 hidden size-2.5 rounded-full bg-brand ring-2 ring-sidebar group-data-[collapsible=icon]:block" aria-hidden />
        </>
      ) : null}
    </SidebarMenuItem>
  );
}

const GUTTER = "px-4 group-data-[collapsible=icon]:px-3";
/** Ligne du menu : la page ouverte prend le bleu, sur son fond très pâle. */
const NAV = "rounded-sm font-medium text-coal data-active:bg-wash data-active:font-semibold data-active:text-brand-deep data-active:hover:bg-wash";

function AppSidebar(props: ShellProps) {
  const { groups, foot } = navigation(props);
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className={cn("h-14 justify-center py-0 lg:h-16", GUTTER)}>
        <Brand company={props.company} className="group-data-[collapsible=icon]:hidden" />
        <Link href="/accueil" aria-label={`${APP_NAME}, accueil`} className="hidden size-10 place-items-center rounded-full group-data-[collapsible=icon]:grid">
          <LogoMark className="size-5" />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Navigation principale">
          {groups.map((g, i) => (
            <SidebarGroup key={i} className={cn("py-2", GUTTER)}>
              {"title" in g && g.title ? <SidebarGroupLabel className="px-2.5 text-xs font-semibold tracking-[0.01em] text-muted-foreground">{g.title}</SidebarGroupLabel> : null}
              <SidebarMenu>
                {g.items.map((item) => <NavItem key={item.href} item={item} />)}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      {/* Toujours visible : seule la liste au-dessus défile. */}
      <SidebarFooter className={cn("border-t border-sidebar-border py-3", GUTTER)}>
        <nav aria-label="Réglages et déconnexion" className="w-full">
          <SidebarMenu>
            {foot.map((item) => <NavItem key={item.href} item={item} />)}
            <SidebarMenuItem>
              <form action={signOutAction}>
                <SidebarMenuButton type="submit" tooltip="Se déconnecter" className={NAV}>
                  <LogOut strokeWidth={1.75} aria-hidden />
                  <span>Se déconnecter</span>
                </SidebarMenuButton>
              </form>
            </SidebarMenuItem>
          </SidebarMenu>
        </nav>
      </SidebarFooter>
    </Sidebar>
  );
}

/** Où l'on est : groupe, écran, puis fiche ouverte. L'écran devient un lien de retour quand une fiche est ouverte. */
function trail(path: string, props: ShellProps): { label: string; href?: string }[] {
  if (path.startsWith("/profil")) return [{ label: "Mon profil" }];
  const { groups, foot } = navigation(props);
  for (const g of [...groups, { items: foot }]) {
    const item = g.items.find((i) => path === i.href || path.startsWith(`${i.href}/`));
    if (!item) continue;
    const month = /\/(\d{4}-\d{2})$/.exec(path)?.[1];
    const detail =
      path === item.href ? null
      : month ? formatMonthTitle(month)
      : path.endsWith("/nouveau") ? "Nouveau salarié"
      : item.href === "/gestion/clients" ? "Fiche client" : "Fiche";
    return [
      ...("title" in g && g.title ? [{ label: g.title }] : []),
      { label: item.label, href: detail ? (month && item.href === "/gestion/cra" ? `${item.href}?mois=${month}` : item.href) : undefined },
      ...(detail ? [{ label: detail }] : []),
    ];
  }
  return [];
}

/** Fil d'Ariane, en tête de page : seulement quand une fiche est ouverte. Une page de premier niveau a déjà son titre et le menu. */
function Crumbs(props: ShellProps) {
  const crumbs = trail(usePathname(), props);
  if (!crumbs.some((c) => c.href)) return null;
  return (
    <Breadcrumb aria-label="Fil d’Ariane" className="mb-4 min-w-0 max-lg:hidden">
      <BreadcrumbList className="flex-nowrap">
        {crumbs.map((c, i) => (
          <Fragment key={c.label}>
            {i ? <BreadcrumbSeparator /> : null}
            <BreadcrumbItem className={cn("whitespace-nowrap", i === crumbs.length - 1 && "font-semibold text-ink")}>
              {c.href ? <BreadcrumbLink asChild><Link href={c.href}>{c.label}</Link></BreadcrumbLink> : c.label}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

/** Bouton rond à cheval sur le bord du menu : il le réduit à ses icônes, ou le déplie. */
function Collapse() {
  const { state, toggleSidebar } = useSidebar();
  const closed = state === "collapsed";
  return (
    <button
      type="button" onClick={toggleSidebar} aria-expanded={!closed} aria-label={closed ? "Déplier le menu" : "Réduire le menu"} title="Ctrl+B"
      className="absolute top-1/2 left-0 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border bg-surface text-stone shadow-sm transition-colors hover:text-ink max-lg:hidden"
    >
      <ChevronLeft className={cn("size-4 transition-transform duration-200", closed && "rotate-180")} strokeWidth={2} aria-hidden />
    </button>
  );
}

/** Ce que la recherche sait ouvrir : les pages du menu, puis les fiches de l'administrateur. */
function useEntries(props: ShellProps): SearchEntry[] {
  const { user, counts, directory } = props;
  return useMemo(() => {
    const { groups, foot } = navigation({ user, counts });
    return [
      ...[...groups.flatMap((g) => g.items), ...foot].map((i) => ({ href: i.href, label: i.label, group: "Pages", icon: i.icon })),
      { href: "/profil", label: "Mon profil", group: "Pages", icon: User },
      ...directory.people.map((p) => ({ href: `/gestion/salaries/${p.id}`, label: p.name, group: p.staff ? "Salariés" : "Administrateurs", icon: User })),
      ...directory.clients.map((c) => ({ href: `/gestion/clients/${c.id}`, label: c.name, group: "Clients", icon: Building })),
    ];
  }, [user, counts, directory]);
}

/** Raccourci vers une file d'attente de l'administrateur, avec son compteur. */
function Queue({ href, label, icon: Icon, count }: { href: string; label: string; icon: Icon; count: number }) {
  const text = count ? `${label} : ${count} à traiter` : `${label} : rien à traiter`;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Link href={href} aria-label={text} className="relative grid size-10 place-items-center rounded-md text-coal transition-colors hover:bg-canvas hover:text-ink">
          <Icon className="size-5.5" aria-hidden />
          {count ? <span className="tabular absolute top-0 right-0 min-w-4.5 rounded-full bg-brand px-1 text-center text-xs leading-4.5 font-semibold text-surface ring-2 ring-surface" aria-hidden>{count}</span> : null}
        </Link>
      </TooltipTrigger>
      <TooltipContent side="bottom">{text}</TooltipContent>
    </Tooltip>
  );
}

/** Barre du haut, blanche et fixe : recherche à gauche, files d'attente et compte à droite. */
function TopBar(props: ShellProps) {
  const { setOpenMobile } = useSidebar();
  const entries = useEntries(props);
  const { user, counts } = props;
  return (
    <header className="z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-surface px-2 sm:px-4 lg:sticky lg:top-0 lg:h-16 lg:px-10">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpenMobile(true)} aria-label="Ouvrir le menu"><Menu className="size-5.5" aria-hidden /></Button>
      <Brand company={props.company} className="lg:hidden" />
      <Collapse />
      <Search entries={entries} className="w-full max-w-88 max-lg:hidden" />
      <div className="ml-auto flex shrink-0 items-center gap-1 lg:gap-2">
        {user.admin ? (
          <div className="flex items-center gap-1 max-lg:hidden">
            <Queue href="/gestion/cra?statut=submitted" label="CRA à valider" icon={ClipboardCheck} count={counts.cra} />
            <Queue href="/gestion/conges" label="Demandes de congé" icon={Beach} count={counts.leave} />
          </div>
        ) : null}
        <Account user={user} />
      </div>
    </header>
  );
}

function Account({ user }: Pick<ShellProps, "user">) {
  const router = useRouter();
  const [, start] = useTransition();
  const role = user.admin ? "Administrateur" : "Salarié";
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button" aria-label={`Mon compte, ${user.name}`}
          className="group flex h-11 shrink-0 items-center gap-2.5 rounded-md p-1 text-left transition-colors hover:bg-accent data-open:bg-accent sm:pr-2.5"
        >
          <Initials name={user.name} className="size-8 *:bg-coal *:text-surface" />
          <span className="leading-tight max-sm:hidden">
            <span className="block text-sm font-semibold">{user.name}</span>
            <span className="block text-xs text-muted-foreground">{role}</span>
          </span>
          <ChevronDown className="size-4 text-muted-foreground transition-transform group-data-open:rotate-180 max-sm:hidden" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} collisionPadding={8} className="w-60">
        <DropdownMenuLabel className="sm:hidden">
          <span className="block text-sm font-semibold text-ink">{user.name}</span>
          <span className="block font-normal text-muted-foreground">{role}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="sm:hidden" />
        <DropdownMenuItem onSelect={() => router.push("/profil")}><User aria-hidden /> Mon profil</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => start(() => signOutAction())}><LogOut aria-hidden /> Se déconnecter</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileTabs(props: ShellProps) {
  const active = useActive();
  const { tabs } = navigation(props);
  return (
    <nav aria-label="Navigation rapide" className="fixed inset-x-0 bottom-0 z-30 border-t bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="grid auto-cols-fr grid-flow-col">
        {tabs.map((t) => (
          <li key={t.href}>
            <Link
              href={t.href}
              aria-current={active(t.href) ? "page" : undefined}
              className={cn("relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold", active(t.href) ? "text-ink" : "text-muted-foreground")}
            >
              {active(t.href) ? <span className="absolute top-0 h-[3px] w-9 rounded-b-full bg-brand" aria-hidden /> : null}
              <t.icon className="size-5" strokeWidth={1.75} aria-hidden />
              {t.short ?? t.label}
              {t.count ? (
                <span className="tabular absolute top-1 left-[calc(50%+8px)] min-w-4 rounded-full bg-brand px-1 text-center text-xs leading-4 font-semibold text-surface">
                  {t.count}<span className="sr-only"> à traiter</span>
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Prévient deux minutes avant la déconnexion ; le serveur reste seul juge. */
function IdleGuard({ minutes }: { minutes: number }) {
  const [warn, setWarn] = useState(false);
  const last = useRef(0);
  const synced = useRef(0);
  const [pending, start] = useTransition();

  useEffect(() => {
    last.current = synced.current = Date.now();
    const touch = () => {
      last.current = Date.now();
      // Lire ou cliquer sans charger de page compte aussi comme de l'activité.
      if (last.current - synced.current > 5 * 60_000) {
        synced.current = last.current;
        void keepAliveAction();
      }
    };
    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }));
    const timer = setInterval(() => {
      const idle = Date.now() - last.current;
      if (idle > minutes * 60_000) window.location.assign("/connexion?motif=inactivite");
      else setWarn(idle > (minutes - 2) * 60_000);
    }, 10_000);
    return () => {
      clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, touch));
    };
  }, [minutes]);

  const stay = () =>
    start(async () => {
      if (!(await keepAliveAction())) return window.location.assign("/connexion?motif=inactivite");
      last.current = synced.current = Date.now();
      setWarn(false);
    });
  return (
    <Dialog open={warn} onOpenChange={(o) => !o && stay()} title="Toujours là ?" description="Sans activité, vous serez déconnecté dans moins de deux minutes.">
      <DialogActions>
        <Button variant="default" pending={pending} onClick={stay}>Rester connecté</Button>
      </DialogActions>
    </Dialog>
  );
}
