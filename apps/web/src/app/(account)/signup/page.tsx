import type { Metadata } from "next";
import { auth } from "../../../auth";
import { AccountPage, SignupArt } from "../../../components";
import { getTexts } from "../../../current-language";
import { LanguageChoice } from "../../language-choice";
import { GoogleLogin } from "../google-login";
import { SignupForm } from "./signup-form";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTexts()).account.signupPage });

export default async function SignupPage() {
  const t = await getTexts();
  return (
    <AccountPage art={<SignupArt />} title={t.account.createYourAccount} question={t.account.haveAccount} link={t.account.login} href="/login" corner={<LanguageChoice look="pill" />}>
      {auth.options.socialProviders.google && <GoogleLogin>{t.account.googleSignup}</GoogleLogin>}
      <SignupForm />
    </AccountPage>
  );
}
