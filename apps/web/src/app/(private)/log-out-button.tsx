"use client";

import { useState } from "react";
import { authClient } from "../../auth-client";
import { Button, FormError } from "../../components";

export function LogOutButton() {
  const [state, setState] = useState<"ready" | "sending" | "failed">("ready");
  async function logOut() {
    setState("sending");
    const { error } = await authClient.signOut();
    if (error) return setState("failed");
    // Loads the page again, so nothing about this person stays in the browser's memory.
    location.replace("/login");
  }
  return (
    <div className="flex flex-col items-start gap-1.5">
      <Button kind="outline" loading={state === "sending"} onClick={logOut}>Log out</Button>
      <FormError>{state === "failed" && "You're still logged in. Check your connection and try again."}</FormError>
    </div>
  );
}
