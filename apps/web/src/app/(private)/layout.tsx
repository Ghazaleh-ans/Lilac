import type { ReactNode } from "react";
import { requireUser } from "../../current-user";
import { ConfirmBanner } from "./confirm-banner";
import { DeviceTimeZone } from "./device-time-zone";

export default async function PrivateLayout({ children }: { children: ReactNode }) {
  const { email, emailVerified } = await requireUser();
  return (
    <>
      <DeviceTimeZone />
      {!emailVerified && <ConfirmBanner email={email} />}
      {children}
    </>
  );
}
