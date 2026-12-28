"use client";

import { useState } from "react";
import { authClient } from "../../auth-client";
import { Button, Notice } from "../../components";

const messages = {
  ready: "Confirm your email with the link we sent to",
  sent: "We sent a new link to",
  failed: "The link wasn't sent. Wait a minute and try again. Your email is",
};

export function ConfirmBanner({ email }: { email: string }) {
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
    <aside aria-label="Confirm your email" className="mx-auto max-w-app px-4 pt-6 wide:px-10">
      <Notice action={<Button kind="text" className="-mx-2.5" loading={sending} onClick={send}>Send the link again</Button>}>
        {messages[message]} <strong>{email}</strong>.
      </Notice>
    </aside>
  );
}
