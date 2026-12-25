import type { Metadata } from "next";
import { ResetRequestForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function ForgotPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl">Mot de passe oublié</h1>
      <ResetRequestForm />
    </>
  );
}
