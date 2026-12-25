import type { Metadata } from "next";
import { PasswordForm, PhoneForm, TwoFactorCard } from "@/components/profile-forms";
import { AnchorButton, Initials, PageHeader, Section, TextLink } from "@/components/kit/core";
import { formatDate } from "@/domain/dates";
import { describeSchedule } from "@/domain/leave";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "Mon profil" };

export default async function Profile() {
  const user = await requireUser();
  const facts = [
    ["Adresse e-mail", user.email],
    ["Poste", user.jobTitle],
    ...(user.isStaff ? [["Date d’entrée", user.hireDate ? formatDate(user.hireDate) : null], ["Temps de travail", describeSchedule(user.schedule)]] : [["Rôle", "Administrateur"]]),
  ];
  return (
    <>
      <PageHeader title={<span className="flex items-center gap-4"><Initials name={user.name} size="lg" />{user.name}</span>} />
      <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-6">
        <div className="grid gap-4 lg:gap-6">
          <Section title="Mes informations">
            <dl className="mb-6 grid gap-4 sm:grid-cols-2">
              {facts.map(([k, v]) => <div key={k}><dt className="text-sm text-muted-foreground">{k}</dt><dd className="break-words">{v ?? "Non renseigné"}</dd></div>)}
            </dl>
            <PhoneForm phone={user.phone} />
            {user.role === "admin"
              ? <p className="mt-4"><TextLink href={`/gestion/salaries/${user.id}`}>Modifier mes autres informations</TextLink></p>
              : <p className="mt-4 text-sm text-muted-foreground">Une autre information à corriger ? Adressez-vous à l’administrateur.</p>}
          </Section>
          <Section title="Mes données personnelles">
            <p className="mb-4">Téléchargez tout ce que l’application conserve sur vous : identité, comptes rendus, congés et soldes.</p>
            <AnchorButton href={`/api/salaries/${user.id}/export`} download>Télécharger mes données</AnchorButton>
          </Section>
        </div>
        <div className="grid gap-4 lg:gap-6">
          <Section title="Mot de passe"><PasswordForm /></Section>
          <Section title="Double authentification"><TwoFactorCard enabled={Boolean(user.twoFactorEnabled)} /></Section>
        </div>
      </div>
    </>
  );
}
