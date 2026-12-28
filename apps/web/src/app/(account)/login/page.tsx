import type { Metadata } from "next";
import { AccountPage, LoginArt } from "../../../components";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in to Lilac" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { password } = await searchParams;
  return (
    <AccountPage
      art={<LoginArt />}
      title="Welcome back"
      intro={password === "saved" ? "Your new password is saved. Log in with it." : "Log in to pick up your cards where you left them."}
      question="New here?"
      link="Create an account"
      href="/signup"
    >
      <LoginForm />
    </AccountPage>
  );
}
