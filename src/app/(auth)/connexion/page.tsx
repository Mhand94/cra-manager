import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { Notice } from "@/components/kit/core";
import { isFirstRun } from "@/server/services/access";
import { getUser } from "@/server/session";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage({ searchParams }: PageProps<"/connexion">) {
  if (await getUser()) redirect("/accueil");
  if (await isFirstRun()) redirect("/inscription");
  const { motif } = await searchParams;
  return (
    <>
      <h1 className="mb-6 text-2xl">Connexion</h1>
      {motif === "inactivite" ? (
        <div className="mb-6"><Notice title="Vous avez été déconnecté">La session se ferme après 30 minutes sans activité.</Notice></div>
      ) : null}
      <LoginForm />
    </>
  );
}
