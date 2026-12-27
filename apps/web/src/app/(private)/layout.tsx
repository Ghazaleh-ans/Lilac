import type { ReactNode } from "react";
import { requireUser } from "../../current-user";
import { DeviceTimeZone } from "./device-time-zone";

export default async function PrivateLayout({ children }: { children: ReactNode }) {
  await requireUser();
  return (
    <>
      <DeviceTimeZone />
      {children}
    </>
  );
}
