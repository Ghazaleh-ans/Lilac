"use client";

import { useRef, useState } from "react";
import { authClient } from "../../auth-client";
import { FormError, GoogleButton, OrDivider } from "../../components";
import type { Texts } from "../../texts";
import { useTexts } from "../../texts/use-texts";

/** Opens Google's page. It creates the account if there is none, so Log in and Sign up both use it. */
export function GoogleLogin({ children }: { children: string }) {
  const t = useTexts();
  const [problem, setProblem] = useState<keyof Texts["accountErrors"]>();
  const pending = useRef(false);
  async function openGoogle() {
    // Two requests at once could mix up their states, and then the login would be refused after Google.
    if (pending.current) return;
    pending.current = true;
    setProblem(undefined);
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: "/" });
    pending.current = false; // Also when it worked: the browser's Back button can bring this page back as it was.
    if (error) setProblem(error.status === 429 ? "tooMany" : "googleNotOpen");
  }
  return (
    <div className="flex flex-col gap-5">
      <GoogleButton onClick={openGoogle}>{children}</GoogleButton>
      <FormError>{problem && t.accountErrors[problem]}</FormError>
      <OrDivider>{t.account.orEmail}</OrDivider>
    </div>
  );
}
