import type { Metadata } from "next";
import { auth } from "../../../auth";
import { AccountPage, FormError, LoginArt } from "../../../components";
import { GoogleLogin } from "../google-login";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in to Lilac" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { password, error } = await searchParams; // Better Auth adds the error when a login with Google fails.
  return (
    <AccountPage
      art={<LoginArt />}
      title="Welcome back"
      intro={password === "saved" ? "Your new password is saved. Log in with it." : "Log in to pick up your cards where you left them."}
      question="New here?"
      link="Create an account"
      href="/signup"
    >
      {error && (
        <FormError>
          {error === "access_denied" ? "You cancelled the login with Google. Try again, or use your email."
            : error === "account_not_linked" ? "This email already has an account, but the email isn't confirmed yet, so you can't use Google. Log in with your password or reset it first. Then open the link we emailed you to confirm your email."
            : "The login with Google didn't work. Try again, or use your email."}
        </FormError>
      )}
      {auth.options.socialProviders.google && <GoogleLogin>Sign in with Google</GoogleLogin>}
      <LoginForm />
    </AccountPage>
  );
}
