"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { authClient } from "../../auth-client";

/** Saves the device's time zone when it's different. Asking for the session also renews a "Keep me logged in". */
export function DeviceTimeZone() {
  const router = useRouter();
  useEffect(() => {
    async function save() {
      const { data } = await authClient.getSession();
      const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
      if (!data || data.user.timeZone === timeZone) return;
      await authClient.updateUser({ timeZone });
      router.refresh(); // The open page still shows today's cards for the old time zone.
    }
    void save();
  }, [router]);
  return null;
}
