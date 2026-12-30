import type { ReactNode } from "react";
import { getDeviceLanguage, getNewChoice } from "../../current-language";
import { requireUser } from "../../current-user";
import { ConfirmBanner } from "./confirm-banner";
import { DeviceTimeZone } from "./device-time-zone";
import { MatchLanguage } from "./match-language";

export default async function PrivateLayout({ children }: { children: ReactNode }) {
  const { email, emailVerified, language } = await requireUser();
  const onDevice = await getDeviceLanguage();
  const newChoice = await getNewChoice();
  return (
    <>
      <DeviceTimeZone />
      {(newChoice || (language ?? undefined) !== onDevice) && <MatchLanguage />}
      {!emailVerified && <ConfirmBanner email={email} />}
      {children}
    </>
  );
}
