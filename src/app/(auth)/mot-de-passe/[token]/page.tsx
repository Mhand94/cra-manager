import type { Metadata } from "next";
import { NewPasswordForm } from "@/components/auth-forms";
import { LinkButton } from "@/components/kit/core";
import { readToken } from "@/server/services/access";

export const metadata: Metadata = { title: "Choisir un mot de passe", referrer: "no-referrer" };

export default async function PasswordPage({ params }: PageProps<"/mot-de-passe/[token]">) {
  const { token } = await params;
  const access = await readToken(token);
  if (!access)
    return (
      <div className="grid gap-4">
        <h1 className="text-2xl">Ce lien n’est plus valable</h1>
        <p>Il a expiré ou a déjà servi. Demandez un nouveau lien, ou une nouvelle invitation à votre administrateur.</p>
        <LinkButton href="/mot-de-passe-oublie" variant="default">Recevoir un nouveau lien</LinkButton>
      </div>
    );
  return (
    <>
      <h1 className="mb-3 text-2xl">{access.kind === "invite" ? `Bienvenue ${access.firstName}` : "Nouveau mot de passe"}</h1>
      <p className="mb-6">Vous vous connecterez avec <strong>{access.email}</strong>.</p>
      <NewPasswordForm token={token} email={access.email} />
    </>
  );
}
