import type { Metadata } from "next";
import Link from "next/link";
import { AccountPage, Button, LoginArt } from "../../components";
import { getTexts } from "../../current-language";
import { getUser } from "../../current-user";
import { ResetPasswordForm } from "./reset-password-form";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTexts()).account.resetPage });

// Not in (account), because that sends logged-in people to Home, and they can open this link too.
export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const t = await getTexts();
  const { token } = await searchParams;
  if (typeof token !== "string") {
    const loggedIn = await getUser(); // They can't open Log in.
    return (
      <AccountPage
        art={<LoginArt />}
        title={t.account.linkBroken}
        intro={loggedIn ? t.account.resetFailedLoggedIn : t.account.resetFailed}
      >
        <Button asChild>{loggedIn ? <Link href="/">{t.account.openLilac}</Link> : <Link href="/login">{t.account.goToLogin}</Link>}</Button>
      </AccountPage>
    );
  }
  return (
    <AccountPage
      art={<LoginArt />}
      title={t.account.setPassword}
      intro={t.account.setPasswordIntro}
      question={t.account.remember}
      link={t.account.login}
      href="/login"
    >
      <ResetPasswordForm token={token} />
    </AccountPage>
  );
}
