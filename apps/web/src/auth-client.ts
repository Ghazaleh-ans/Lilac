import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import type { auth } from "./auth";

export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>()],
  // Without a connection, requests return an error like any other instead of throwing.
  fetchOptions: { customFetchImpl: (url, options) => fetch(url, options).catch(() => Response.error()) },
});
