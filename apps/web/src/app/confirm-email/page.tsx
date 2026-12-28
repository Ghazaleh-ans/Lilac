import type { Metadata } from "next";
import Link from "next/link";
import { AccountPage, Button, LoginArt } from "../../components";

export const metadata: Metadata = { title: "Confirm your email for Lilac" };

/** The link in the email opens this page, on any device, so it needs no login. */
export default async function ConfirmEmailPage({ searchParams }: PageProps<"/confirm-email">) {
  const failed = "error" in (await searchParams);
  return (
    <AccountPage
      art={<LoginArt />}
      title={failed ? "This link doesn't work anymore" : "Your email is confirmed"}
      intro={failed ? "It works only for one hour. To get a new link, log in with that email and choose “Send the link again” at the top. If you don't see a reminder there, the email is already confirmed." : "Thank you. Everything is ready for your next words."}
    >
      <Button asChild><Link href="/">Open Lilac</Link></Button>
    </AccountPage>
  );
}
