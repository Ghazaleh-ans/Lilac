import type { Metadata } from "next";
import Link from "next/link";
import { AccountPage, Button, LoginArt } from "../../components";
import { getUser } from "../../current-user";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Set a new password for Lilac" };

// Not in (account), because that sends logged-in people to Home, and they can open this link too.
export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;
  if (typeof token !== "string") {
    const loggedIn = await getUser(); // They can't open Log in.
    return (
      <AccountPage
        art={<LoginArt />}
        title="This link doesn't work anymore"
        intro={`It works only once, and only for one hour. To get a new link, ${loggedIn ? "log out first. Then " : ""}type your email on the Log in page and choose “Forgot your password?”`}
      >
        <Button asChild>{loggedIn ? <Link href="/">Open Lilac</Link> : <Link href="/login">Go to Log in</Link>}</Button>
      </AccountPage>
    );
  }
  return (
    <AccountPage
      art={<LoginArt />}
      title="Set a new password"
      intro="This logs you out on all your devices. Then you log in with the new password."
      question="Remember your password?"
      link="Log in"
      href="/login"
    >
      <ResetPasswordForm token={token} />
    </AccountPage>
  );
}
