"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { authClient } from "../../auth-client";

/** Saves the device's time zone when it's different. Asking for the session also renews a "Keep me logged in". */
export function DeviceTimeZone() {
  const router = useRouter();
  const path = usePathname();
  const done = useRef(false);
  useEffect(() => {
    async function save() {
      const { data } = await authClient.getSession();
      if (!data) return;
      const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
      if (data.user.timeZone !== timeZone) {
        const { error } = await authClient.updateUser({ timeZone });
        if (error) return;
        router.refresh(); // The open page still shows today's cards for the old time zone.
      }
      done.current = true;
    }
    if (!done.current) void save();
  }, [router, path]); // With the path, so the next page tries again after a failure.
  return null;
}
