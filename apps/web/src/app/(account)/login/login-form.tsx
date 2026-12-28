"use client";

import { authClient } from "../../../auth-client";
import { Button, Checkbox, FormError, TextField } from "../../../components";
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
  return (
    <form {...form}>
      <TextField label="Email" name="email" required type="email" autoComplete="email" placeholder="you@example.com" error={errors.email} />
      <TextField label="Password" name="password" required type="password" autoComplete="current-password" placeholder="Your password" error={errors.password} />
      <Checkbox name="remember">Keep me logged in</Checkbox>
      <FormError>{errors.form}</FormError>
      <Button type="submit" loading={sending}>Log in</Button>
    </form>
  );
}
