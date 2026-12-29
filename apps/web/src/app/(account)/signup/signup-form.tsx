"use client";

import { authClient } from "../../../auth-client";
import { Button, FormError, GoalPicker, TextField } from "../../../components";
import { useTexts } from "../../../texts/use-texts";
import { useAccountForm } from "../use-account-form";

export function SignupForm() {
  const t = useTexts();
  const { errors, sending, form } = useAccountForm(
    { name: "noName", email: "noEmail", password: "noNewPassword" },
    (values) => authClient.signUp.email({
      name: String(values.get("name")).trim(),
      email: String(values.get("email")),
      password: String(values.get("password")),
      callbackURL: "/confirm-email", // Where the link in the email leads.
      dailyGoal: Number(values.get("goal")),
      // Nobody ticked "Keep me logged in" here. A spread, because Better Auth's type leaves it out. Home saves the time zone.
      ...{ rememberMe: false },
    }),
  );
  return (
    <form {...form}>
      <TextField label={t.name} name="name" required autoComplete="name" maxLength={40} placeholder={t.account.yourName} error={errors.name} />
      <TextField label={t.email} name="email" required type="email" autoComplete="email" placeholder={t.account.emailExample} error={errors.email} />
      <TextField label={t.password} name="password" required type="password" autoComplete="new-password" placeholder={t.account.passwordRule} error={errors.password} />
      <GoalPicker />
      <FormError>{errors.form}</FormError>
      <Button type="submit" loading={sending}>{t.account.signup}</Button>
    </form>
  );
}
