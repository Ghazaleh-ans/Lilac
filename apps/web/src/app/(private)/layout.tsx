import type { ReactNode } from "react";
import { getDeviceLanguage } from "../../current-language";
import { requireUser } from "../../current-user";
import { ConfirmBanner } from "./confirm-banner";
import { DeviceTimeZone } from "./device-time-zone";
import { MatchLanguage } from "./match-language";

export default async function PrivateLayout({ children }: { children: ReactNode }) {
  const { email, emailVerified, language } = await requireUser();
  const onDevice = await getDeviceLanguage();
  return (
    <>
      <DeviceTimeZone />
      {(language ?? undefined) !== onDevice && <MatchLanguage />}
      {!emailVerified && <ConfirmBanner email={email} />}
      {/* The language's corner starts below the banner. */}
      <div className="relative">{children}</div>
    </>
  );
}
