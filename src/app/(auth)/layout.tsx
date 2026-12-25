import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { MonthSun } from "@/components/month-sun";
import { today } from "@/domain/dates";
import { getCompany, logoUrl } from "@/server/services/settings";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const company = await getCompany();
  const logo = logoUrl(company);
  return (
    <div className="grid min-h-dvh max-lg:grid-rows-[auto_1fr] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="flex flex-col bg-indigo px-6 py-6 text-surface lg:m-3 lg:gap-12 lg:overflow-hidden lg:rounded-xl lg:p-12">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt={company.name} className="max-h-11 max-w-48 self-start rounded-md bg-surface object-contain p-2" />
        ) : (
          <Logo tone="white" className="self-start text-2xl" />
        )}
        <div className="hidden lg:block">
          <p className="figure max-w-[12ch] text-4xl leading-[1.1] tracking-[-0.03em] text-balance xl:text-5xl">Votre mois, jour après jour.</p>
          <p className="mt-5 text-lg text-balance text-surface/80">Comptes rendus d’activité, congés et missions.</p>
        </div>
        <div className="relative -mx-12 -mb-12 hidden min-h-0 flex-1 lg:block">
          <MonthSun today={today()} className="absolute inset-0 size-full" />
        </div>
      </div>
      <main className="mx-auto grid w-full max-w-[480px] content-start px-4 py-8 sm:px-6 sm:py-12 lg:content-center"><div className="card rounded-xl p-6 sm:p-8">{children}</div></main>
    </div>
  );
}
