import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";

/** The logged-in person, or undefined. */
export const getUser = cache(async () => {
  // A page can't send cookies, so renewing the login here would leave the browser with the old end date.
  const session = await auth.api.getSession({ headers: await headers(), query: { disableRefresh: true } });
  return session?.user;
});

/** The logged-in person. Without a login, it opens Log in instead. */
export const requireUser = async () => (await getUser()) ?? redirect("/login");
