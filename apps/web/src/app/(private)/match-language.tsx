"use client";

import { useEffect } from "react";
import { matchLanguage } from "../language-actions";

/** For when the person and the device don't have the same language, such as after a login. */
export function MatchLanguage() {
  useEffect(() => { matchLanguage().catch(() => {}); }, []); // After a failure, the next visit tries again.
  return null;
}
