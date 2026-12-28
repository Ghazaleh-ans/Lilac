import type { Metadata } from "next";
import { auth } from "../../../auth";
import { AccountPage, SignupArt } from "../../../components";
import { GoogleLogin } from "../google-login";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Create a Lilac account" };

export default function SignupPage() {
  return (
    <AccountPage art={<SignupArt />} title="Create your account" question="Already have an account?" link="Log in" href="/login">
      {auth.options.socialProviders.google && <GoogleLogin>Sign up with Google</GoogleLogin>}
      <SignupForm />
    </AccountPage>
  );
}
