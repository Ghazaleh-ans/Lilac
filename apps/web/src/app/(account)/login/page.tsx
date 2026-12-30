import type { Metadata } from "next";
import { auth } from "../../../auth";
import { AccountPage, FormError, LoginArt } from "../../../components";
import { getTexts } from "../../../current-language";
import { LanguageChoice } from "../../language-choice";
import { GoogleLogin } from "../google-login";
import { LoginForm } from "./login-form";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTexts()).account.loginPage });

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const t = await getTexts();
  const { password, error } = await searchParams; // Better Auth adds the error when a login with Google fails.
  return (
    <AccountPage
      art={<LoginArt />}
      title={t.account.welcome}
      intro={password === "saved" ? t.account.passwordSaved : t.account.loginIntro}
      question={t.account.newHere}
      link={t.account.createAnAccount}
      href="/signup"
      corner={<LanguageChoice look="pill" />}
    >
      {error && (
        <FormError>
          {error === "access_denied" ? t.accountErrors.googleCancelled
            : error === "account_not_linked" ? t.accountErrors.googleNotLinked
            : t.accountErrors.googleFailed}
        </FormError>
      )}
      {auth.options.socialProviders.google && <GoogleLogin>{t.account.googleLogin}</GoogleLogin>}
      <LoginForm />
    </AccountPage>
  );
}
