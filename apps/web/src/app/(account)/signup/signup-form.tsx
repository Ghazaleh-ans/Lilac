"use client";

import { authClient } from "../../../auth-client";
import { Button, FormError, GoalPicker, TextField } from "../../../components";
import { useAccountForm } from "../use-account-form";

export function SignupForm() {
  const { errors, sending, form } = useAccountForm(
    { name: "Enter your name first.", email: "Enter your email first.", password: "Choose a password first." },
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
      <TextField label="Name" name="name" required autoComplete="name" maxLength={40} placeholder="What should we call you?" error={errors.name} />
      <TextField label="Email" name="email" required type="email" autoComplete="email" placeholder="you@example.com" error={errors.email} />
      <TextField label="Password" name="password" required type="password" autoComplete="new-password" placeholder="At least 8 characters" error={errors.password} />
      <GoalPicker />
      <FormError>{errors.form}</FormError>
      <Button type="submit" loading={sending}>Create account</Button>
    </form>
  );
}
