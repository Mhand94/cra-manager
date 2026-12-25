"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { changePasswordAction, disableTwoFactorAction, updatePhoneAction } from "@/server/actions";
import { PASSWORD_MIN } from "@/domain/password";
import { TwoFactorSetup } from "./auth-forms";
import { Button } from "./kit/core";
import { Dialog, DialogActions } from "./kit/dialog";
import { FormError, Input, Password } from "./kit/form";

type Failure = { error: string; field?: string } | null;

export function PhoneForm({ phone }: { phone: string | null }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const value = String(new FormData(e.currentTarget).get("phone"));
        start(async () => {
          const r = await updatePhoneAction({ phone: value });
          setError(r.ok ? null : r.error);
          if (r.ok) toast.success("Téléphone enregistré");
        });
      }}
    >
      <Input label="Téléphone" name="phone" type="tel" autoComplete="tel" defaultValue={phone ?? ""} error={error} className="min-w-60 flex-1" />
      <Button type="submit" pending={pending}>Enregistrer</Button>
    </form>
  );
}

export function PasswordForm() {
  const [failure, setFailure] = useState<Failure>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const target = e.currentTarget;
        const form = new FormData(target);
        start(async () => {
          const r = await changePasswordAction({ current: String(form.get("current")), next: String(form.get("next")) });
          setFailure(r.ok ? null : r);
          if (!r.ok) return;
          target.reset();
          toast.success("Mot de passe modifié. Vos autres appareils sont déconnectés.");
        });
      }}
    >
      <Password label="Mot de passe actuel" name="current" autoComplete="current-password" required error={failure?.field === "current" ? failure.error : null} />
      <Password label="Nouveau mot de passe" name="next" autoComplete="new-password" required minLength={PASSWORD_MIN} hint={`${PASSWORD_MIN} caractères au moins.`} error={failure?.field === "password" ? failure.error : null} />
      <FormError>{failure && !["current", "password"].includes(failure.field ?? "") ? failure.error : null}</FormError>
      <Button type="submit" className="justify-self-start" pending={pending}>Changer le mot de passe</Button>
    </form>
  );
}

export function TwoFactorCard({ enabled }: { enabled: boolean }) {
  const [open, setOpen] = useState(false);
  // Figé à l'ouverture : `enabled` change dès l'activation, alors que les codes de secours sont encore à l'écran.
  const [disabling, setDisabling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="grid gap-3">
      <p>
        {enabled
          ? "Activée. Un code de votre téléphone est demandé à chaque connexion."
          : "Facultative et désactivée. Ajoutez un code de votre téléphone à chaque connexion pour mieux protéger votre compte."}
      </p>
      <Button className="justify-self-start" variant={enabled ? "destructive" : "outline"} onClick={() => (setDisabling(enabled), setError(null), setOpen(true))}>{enabled ? "Désactiver" : "Activer"}</Button>
      <Dialog open={open} onOpenChange={setOpen} title={disabling ? "Désactiver la double authentification" : "Double authentification"}>
        {disabling ? (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const password = String(new FormData(e.currentTarget).get("password"));
              start(async () => {
                const r = await disableTwoFactorAction({ password });
                setError(r.ok ? null : r.error);
                if (r.ok) (setOpen(false), toast.success("Double authentification désactivée"));
              });
            }}
          >
            <Password label="Confirmez votre mot de passe" name="password" autoComplete="current-password" required autoFocus error={error} />
            <DialogActions>
              <Button onClick={() => setOpen(false)}>Annuler</Button>
              <Button type="submit" variant="dark" pending={pending}>Désactiver</Button>
            </DialogActions>
          </form>
        ) : (
          <TwoFactorSetup onDone={() => setOpen(false)} />
        )}
      </Dialog>
    </div>
  );
}
