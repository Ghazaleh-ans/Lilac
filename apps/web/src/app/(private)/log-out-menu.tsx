"use client";

import { useState } from "react";
import { authClient } from "../../auth-client";
import { AccountMenu, FormError } from "../../components";
import { useTexts } from "../../texts/use-texts";

export function LogOutMenu({ name }: { name: string }) {
  const t = useTexts();
  const [state, setState] = useState<"ready" | "sending" | "failed">("ready");
  async function logOut() {
    setState("sending");
    const { error } = await authClient.signOut();
    if (error) return setState("failed");
    // Loads the page again, so nothing about this person stays in the browser's memory.
    location.replace("/login");
  }
  return (
    <>
      <AccountMenu name={name} profileHref="/profile" loggingOut={state === "sending"} onLogOut={logOut} />
      <div className="basis-full"><FormError>{state === "failed" && t.home.logOutFailed}</FormError></div>
    </>
  );
}
