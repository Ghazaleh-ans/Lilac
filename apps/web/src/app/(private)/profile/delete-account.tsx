"use client";

import { useState } from "react";
import { authClient } from "../../../auth-client";
import { Button, ConfirmDialog, FormError, Notice, TextField } from "../../../components";
import { useTexts } from "../../../texts/use-texts";

/** Asks for the password. Someone without one gets a link by email, which opens Profile again with a token. */
export function DeleteAccount({ hasPassword, token: fromLink }: { hasPassword: boolean; token?: string }) {
  const t = useTexts();
  const [token, setToken] = useState(fromLink);
  const [asking, setAsking] = useState(!!token);
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);
  const [linkSent, setLinkSent] = useState(false);
  const [error, setError] = useState("");
  const needsPassword = hasPassword && !token;
  const needsLink = !hasPassword && !token;

  function toggle(open: boolean) {
    if (sending) return; // It can't be stopped anymore.
    setAsking(open);
    setPassword("");
    setError("");
  }

  async function destroy() {
    if (needsPassword && !password) return setError(t.accountErrors.noPassword);
    setError("");
    setSending(true);
    const { error } = await authClient.deleteUser(needsPassword ? { password } : { token });
    // Loads the page again, so nothing about this person stays in the browser's memory.
    if (!error && !needsLink) return location.replace("/login");
    setSending(false);
    if (!error) {
      setLinkSent(true);
      return setAsking(false);
    }
    const linkBroken = token && error.status === 404;
    if (linkBroken) setToken(undefined); // So the dialog asks for the password or offers a new link.
    setError(error.status === 429 ? t.accountErrors.tooMany
      : needsLink ? t.accountErrors.linkNotSent
      : needsPassword && error.status === 400 ? t.deleteAccount.wrongPassword
      : linkBroken ? t.deleteAccount.linkBroken
      : t.deleteAccount.unsure);
  }

  return (
    <div className="flex flex-col items-start gap-2.5 border-t border-lavender pt-6">
      <ConfirmDialog
        trigger={<Button kind="danger-outline">{t.deleteAccount.delete}</Button>}
        open={asking}
        onOpenChange={toggle}
        title={t.deleteAccount.ask}
        field={needsPassword
          ? <TextField label={t.password} type="password" autoComplete="current-password" required value={password} error={error} onChange={(e) => { setPassword(e.target.value); setError(""); }} />
          : <FormError>{error}</FormError>}
        keep={t.deleteAccount.keep}
        confirm={needsLink ? t.deleteAccount.sendLink : t.deleteAccount.delete}
        onConfirm={destroy}
        loading={sending}
      >
        {t.deleteAccount.whatGoes}{needsLink && ` ${t.deleteAccount.linkFirst}`}
      </ConfirmDialog>
      {linkSent && <Notice>{t.deleteAccount.linkSent}</Notice>}
    </div>
  );
}
