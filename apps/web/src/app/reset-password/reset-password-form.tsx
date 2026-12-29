"use client";

import { authClient } from "../../auth-client";
import { Button, FormError, TextField } from "../../components";
import { useTexts } from "../../texts/use-texts";
import { useAccountForm } from "../(account)/use-account-form";

export function ResetPasswordForm({ token }: { token: string }) {
  const t = useTexts();
  const { errors, sending, form } = useAccountForm(
    { password: "noNewPassword" },
    (values) => authClient.resetPassword({ newPassword: String(values.get("password")), token }),
    "/login?password=saved",
  );
  return (
    <form {...form}>
      <TextField label={t.account.newPassword} name="password" required type="password" autoComplete="new-password" placeholder={t.account.passwordRule} error={errors.password} />
      <FormError>{errors.form}</FormError>
      <Button type="submit" loading={sending}>{t.account.savePassword}</Button>
    </form>
  );
}
