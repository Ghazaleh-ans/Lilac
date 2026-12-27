import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import type { auth } from "./auth";

export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>()],
  // A lost connection returns an error like any other instead of throwing. Better Auth's type leaves the option out.
  fetchOptions: { catchAllError: true } as object,
});
