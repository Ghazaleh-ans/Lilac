import { useState, type FormEvent } from "react";
import type { Texts } from "../../texts";
import { useTexts } from "../../texts/use-texts";

type Field = "name" | "email" | "password" | "form";
// Not the texts themselves, so a message changes with the language too.
type Errors = Partial<Record<Field, keyof Texts["accountErrors"]>>;

const messages: Record<string, Errors> = {
  INVALID_EMAIL: { email: "notAnEmail" },
  INVALID_EMAIL_OR_PASSWORD: { password: "wrongLogin" },
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: { email: "emailTaken" },
  PASSWORD_TOO_SHORT: { password: "passwordShort" },
  INVALID_TOKEN: { form: "linkBroken" },
  PASSWORD_TOO_LONG: { password: "passwordLong" },
};

/** `ask` has the message for each field that is left empty. `next` is the page that opens when it worked. */
export function useAccountForm(ask: Errors, send: (values: FormData) => Promise<{ error: { status: number; code?: string } | null }>, next = "/") {
  const t = useTexts();
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const show = (found: Errors) => {
      setErrors(found);
      form.querySelector<HTMLElement>(`[name="${Object.keys(found)[0]}"]`)?.focus();
    };
    const empty = Object.entries(ask).filter(([field]) => !String(values.get(field)).trim());
    if (empty.length) return show(Object.fromEntries(empty));

    setErrors({});
    setSending(true);
    const { error } = await send(values);
    // Loads the page again, so it's drawn for the person who just logged in.
    if (!error) return location.replace(next);
    setSending(false);
    show(messages[error.code ?? ""] ?? {
      form: error.status === 429 ? "tooMany" : "notWorked",
    });
  }

  // "post" keeps the password out of the address if the form is sent before the page is ready.
  const inWords = Object.fromEntries(Object.entries(errors).map(([field, error]) => [field, t.accountErrors[error]])) as Partial<Record<Field, string>>;
  return { errors: inWords, sending, form: { onSubmit, method: "post", noValidate: true, className: "flex flex-col gap-5" } as const };
}
