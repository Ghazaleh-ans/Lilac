"use client";

import { useState } from "react";
import { authClient } from "../../auth-client";
import { Button, Notice } from "../../components";
import { useTexts } from "../../texts/use-texts";

export function ConfirmBanner({ email }: { email: string }) {
  const { title, again, ...messages } = useTexts().confirmBanner;
  const [message, setMessage] = useState<keyof typeof messages>("ready");
  const [sending, setSending] = useState(false);
  async function send() {
    setSending(true);
    const { error } = await authClient.sendVerificationEmail({ email, callbackURL: "/confirm-email" });
    // Confirmed on another device since this page opened.
    if (error?.code === "EMAIL_ALREADY_VERIFIED") return location.reload();
    setSending(false);
    setMessage(error ? "failed" : "sent");
  }
  return (
    <aside aria-label={title} className="mx-auto max-w-app px-4 pt-6 wide:px-10">
      <Notice action={<Button kind="text" className="-mx-2.5" loading={sending} onClick={send}>{again}</Button>}>
        {messages[message][0]}<strong>{email}</strong>{messages[message][1]}
      </Notice>
    </aside>
  );
}
