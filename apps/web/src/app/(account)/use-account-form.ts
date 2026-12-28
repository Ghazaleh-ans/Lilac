import { useState, type FormEvent } from "react";

type Errors = Partial<Record<"name" | "email" | "password" | "form", string>>;

const messages: Record<string, Errors> = {
  INVALID_EMAIL: { email: "This isn't an email address. Check it for typos." },
  INVALID_EMAIL_OR_PASSWORD: { password: "The email or password is wrong. Check both and try again." },
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: { email: "This email already has an account. Log in instead. If you don't know the password, choose “Forgot your password?” on the Log in page." },
  PASSWORD_TOO_SHORT: { password: "Use at least 8 characters." },
  INVALID_TOKEN: { form: "This link doesn't work anymore. To get a new one, log out if you're logged in, and choose “Forgot your password?” on the Log in page." },
  PASSWORD_TOO_LONG: { password: "Use at most 128 characters." },
};

/** `ask` has the message for each field that is left empty. `next` is the page that opens when it worked. */
export function useAccountForm(ask: Errors, send: (values: FormData) => Promise<{ error: { status: number; code?: string } | null }>, next = "/") {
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
      form: error.status === 429 ? "That was too many tries. Wait 10 seconds and try again." : "That didn't work. Check your connection and try again.",
    });
  }

  // "post" keeps the password out of the address if the form is sent before the page is ready.
  return { errors, sending, form: { onSubmit, method: "post", noValidate: true, className: "flex flex-col gap-5" } as const };
}
