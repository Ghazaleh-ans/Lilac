"use client";

import { useEffect } from "react";
import { authClient } from "../../auth-client";

/** Saves the device's time zone when it's different. Asking for the session also renews a "Keep me logged in". */
export function DeviceTimeZone() {
  useEffect(() => {
    async function save() {
      const { data } = await authClient.getSession();
      const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
      if (data && data.user.timeZone !== timeZone) await authClient.updateUser({ timeZone });
    }
    void save();
  }, []);
  return null;
}
