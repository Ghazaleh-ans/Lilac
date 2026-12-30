"use client";

import { useState, type MouseEvent } from "react";
import { authClient } from "../../../auth-client";
import { Button, Checkbox, FormError, Notice, TextField } from "../../../components";
import type { Texts } from "../../../texts";
import { useTexts } from "../../../texts/use-texts";
import { useAccountForm } from "../use-account-form";

export function LoginForm() {
  const t = useTexts();
  const { errors, sending, form } = useAccountForm(
    { email: "noEmail", password: "noPassword" },
    (values) => authClient.signIn.email({
      email: String(values.get("email")),
      password: String(values.get("password")),
      rememberMe: values.has("remember"),
    }),
  );
  const [reset, setReset] = useState<{ sending?: boolean; note?: keyof Texts["resetLink"]; error?: keyof Texts["accountErrors"] }>({});
  async function sendResetLink(event: MouseEvent<HTMLButtonElement>) {
    const email = String(new FormData(event.currentTarget.form!).get("email")).trim();
    if (!email) return setReset({ note: "typeEmail" });
    setReset({ sending: true });
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    if (!error) return setReset({ note: "asked" });
    setReset({
      error: error.status === 400 ? "notAnEmail"
        : error.status === 429 ? "tooManyLinks"
        : "linkNotSent",
    });
  }
  return (
    <form {...form}>
      <TextField label={t.email} name="email" required type="email" autoComplete="email" placeholder={t.account.emailExample} error={errors.email} />
      <TextField label={t.password} name="password" required type="password" autoComplete="current-password" placeholder={t.account.yourPassword} error={errors.password} />
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <Checkbox name="remember">{t.account.keepLoggedIn}</Checkbox>
        <Button kind="text" className="-mx-2.5" loading={reset.sending} onClick={sendResetLink}>{t.account.forgot}</Button>
      </div>
      {reset.note && <Notice>{t.resetLink[reset.note]}</Notice>}
      <FormError>{reset.error && t.accountErrors[reset.error]}</FormError>
      <FormError>{errors.form}</FormError>
      <Button type="submit" loading={sending}>{t.account.login}</Button>
    </form>
  );
}
