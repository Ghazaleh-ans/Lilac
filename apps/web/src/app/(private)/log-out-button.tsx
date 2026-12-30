"use client";

import { useState } from "react";
import { authClient } from "../../auth-client";
import { Button, FormError } from "../../components";
import { useTexts } from "../../texts/use-texts";

export function LogOutButton() {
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
      <Button kind="text" className="-me-2.5 shrink-0 underline" loading={state === "sending"} onClick={logOut}>{t.home.logOut}</Button>
      <div className="basis-full"><FormError>{state === "failed" && t.home.logOutFailed}</FormError></div>
    </>
  );
}
