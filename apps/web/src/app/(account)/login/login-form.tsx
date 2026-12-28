"use client";

import { useState, type MouseEvent } from "react";
import { authClient } from "../../../auth-client";
import { Button, Checkbox, FormError, Notice, TextField } from "../../../components";
import { useAccountForm } from "../use-account-form";

export function LoginForm() {
  const { errors, sending, form } = useAccountForm(
    { email: "Enter your email first.", password: "Enter your password first." },
    (values) => authClient.signIn.email({
      email: String(values.get("email")),
      password: String(values.get("password")),
      rememberMe: values.has("remember"),
    }),
  );
  const [reset, setReset] = useState<{ sending?: boolean; note?: string; error?: string }>({});
  async function sendResetLink(event: MouseEvent<HTMLButtonElement>) {
    const email = String(new FormData(event.currentTarget.form!).get("email")).trim();
    if (!email) return setReset({ note: "Type your email above and we'll send you a link to set a new password." });
    setReset({ sending: true });
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    if (!error) return setReset({ note: "We got your request. If this email has an account, a link to set a new password should arrive soon. If nothing comes, check your spam folder or try again." });
    setReset({
      error: error.status === 400 ? "This isn't an email address. Check it for typos."
        : error.status === 429 ? "That was too many tries. Wait a minute and try again."
        : "The link wasn't sent. Check your connection and try again.",
    });
  }
  return (
    <form {...form}>
      <TextField label="Email" name="email" required type="email" autoComplete="email" placeholder="you@example.com" error={errors.email} />
      <TextField label="Password" name="password" required type="password" autoComplete="current-password" placeholder="Your password" error={errors.password} />
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <Checkbox name="remember">Keep me logged in</Checkbox>
        <Button kind="text" className="-mx-2.5" loading={reset.sending} onClick={sendResetLink}>Forgot your password?</Button>
      </div>
      {reset.note && <Notice>{reset.note}</Notice>}
      <FormError>{reset.error}</FormError>
      <FormError>{errors.form}</FormError>
      <Button type="submit" loading={sending}>Log in</Button>
    </form>
  );
}
