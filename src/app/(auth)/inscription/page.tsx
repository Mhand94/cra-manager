import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { APP_NAME } from "@/assets/logo";
import { FirstAccountForm } from "@/components/auth-forms";
import { isFirstRun } from "@/server/services/access";

export const metadata: Metadata = { title: "Créer votre compte" };

/** Ouverte tant que l'application n'a aucun compte ; ensuite, on entre sur invitation. */
export default async function FirstAccountPage() {
  await connection();
  if (!(await isFirstRun())) redirect("/connexion");
  return (
    <>
      <h1 className="mb-3 text-2xl">Bienvenue sur {APP_NAME}</h1>
      <p className="mb-6">Créez votre compte administrateur. Vous pourrez ensuite inviter vos salariés.</p>
      <FirstAccountForm />
    </>
  );
}
