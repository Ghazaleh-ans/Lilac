"use client";

import { authClient } from "../../auth-client";
import { Button, FormError, TextField } from "../../components";
import { useAccountForm } from "../(account)/use-account-form";

export function ResetPasswordForm({ token }: { token: string }) {
  const { errors, sending, form } = useAccountForm(
    { password: "Choose a password first." },
    (values) => authClient.resetPassword({ newPassword: String(values.get("password")), token }),
    "/login?password=saved",
  );
  return (
    <form {...form}>
      <TextField label="New password" name="password" required type="password" autoComplete="new-password" placeholder="At least 8 characters" error={errors.password} />
      <FormError>{errors.form}</FormError>
      <Button type="submit" loading={sending}>Save password</Button>
    </form>
  );
}
