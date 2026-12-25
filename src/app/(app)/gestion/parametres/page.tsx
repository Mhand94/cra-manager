import type { Metadata } from "next";
import { CompanyForm, Holidays, LeaveTypeButton } from "@/components/admin-forms";
import { PageHeader, Section, Tabs, Tag } from "@/components/kit/core";
import { today, yearOf } from "@/domain/dates";
import { getCompany, listHolidays, listLeaveTypes, logoUrl } from "@/server/services/settings";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { title: "Paramètres" };

export default async function Settings({ searchParams }: PageProps<"/gestion/parametres">) {
  await requireAdmin();
  const now = yearOf(today());
  const asked = Number((await searchParams).annee);
  const years = [now, now + 1, now + 2];
  const year = years.includes(asked) ? asked : now;
  const [company, holidays, types] = await Promise.all([getCompany(), listHolidays(year), listLeaveTypes()]);
  return (
    <>
      <PageHeader title="Paramètres" />
      <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-6">
        <CompanyForm company={{ ...company, logo: logoUrl(company) }} />
        <div className="grid gap-4 lg:gap-6">
          <Section title="Types d’absence" action={<LeaveTypeButton />}>
            <ul className="divide-y divide-border">
              {types.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                  <div>
                    <p className="flex flex-wrap items-center gap-2 font-semibold">{t.label}{t.active ? null : <Tag tone="sand">Désactivé</Tag>}</p>
                    <p className="text-sm text-muted-foreground">{t.isAbsence ? "Bloque le CRA" : "Ne bloque pas le CRA"}{t.tracksBalance ? ", solde suivi" : ""}</p>
                  </div>
                  <LeaveTypeButton type={t} />
                </li>
              ))}
            </ul>
          </Section>
          <Section title="Jours fériés" action={<Tabs label="Année" items={years.map((y) => ({ href: `/gestion/parametres?annee=${y}`, label: String(y), active: y === year }))} />}>
            <Holidays rows={holidays} />
          </Section>
        </div>
      </div>
    </>
  );
}
