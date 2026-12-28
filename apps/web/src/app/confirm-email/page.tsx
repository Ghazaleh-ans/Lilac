import type { Metadata } from "next";
import Link from "next/link";
import { AccountPage, Button, LoginArt } from "../../components";
import { getUser } from "../../current-user";

export const metadata: Metadata = { title: "Confirm your email for Lilac" };

/** The link in the email opens this page, on any device, so it needs no login. */
export default async function ConfirmEmailPage({ searchParams }: PageProps<"/confirm-email">) {
  const failed = "error" in (await searchParams) && !(await getUser())?.emailVerified;
  return (
    <AccountPage
      art={<LoginArt />}
      title={failed ? "This link doesn't work anymore" : "Your email is confirmed"}
      intro={failed ? "It works only for one hour. To get a new link, open Lilac and choose “Send the link again” at the top." : "Thank you. Everything is ready for your next words."}
    >
      <Button asChild><Link href="/">Open Lilac</Link></Button>
    </AccountPage>
  );
}
