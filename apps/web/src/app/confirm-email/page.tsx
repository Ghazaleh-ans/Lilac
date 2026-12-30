import type { Metadata } from "next";
import Link from "next/link";
import { AccountPage, Button, LoginArt } from "../../components";
import { getTexts } from "../../current-language";

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await getTexts()).account.confirmPage });

/** The link in the email opens this page, on any device, so it needs no login. */
export default async function ConfirmEmailPage({ searchParams }: PageProps<"/confirm-email">) {
  const t = await getTexts();
  const failed = "error" in (await searchParams);
  return (
    <AccountPage
      art={<LoginArt />}
      title={failed ? t.account.linkBroken : t.account.confirmed}
      intro={failed ? t.account.confirmFailed : t.account.confirmedIntro}
    >
      <Button asChild><Link href="/">{t.account.openLilac}</Link></Button>
    </AccountPage>
  );
}
