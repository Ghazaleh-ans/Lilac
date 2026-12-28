"use client";

import { useRef, useState } from "react";
import { authClient } from "../../auth-client";
import { FormError, GoogleButton, OrDivider } from "../../components";

/** Opens Google's page. It creates the account if there is none, so Log in and Sign up both use it. */
export function GoogleLogin({ children }: { children: string }) {
  const [message, setMessage] = useState<string>();
  const pending = useRef(false);
  async function openGoogle() {
    // Two requests at once could mix up their states, and then the login would be refused after Google.
    if (pending.current) return;
    pending.current = true;
    setMessage(undefined);
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: "/" });
    pending.current = false; // Also when it worked: the browser's Back button can bring this page back as it was.
    if (error) setMessage(error.status === 429 ? "That was too many tries. Wait 10 seconds and try again." : "Google didn't open. Check your connection and try again.");
  }
  return (
    <div className="flex flex-col gap-5">
      <GoogleButton onClick={openGoogle}>{children}</GoogleButton>
      <FormError>{message}</FormError>
      <OrDivider />
    </div>
  );
}
