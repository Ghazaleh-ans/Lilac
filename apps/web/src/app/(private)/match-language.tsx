"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { matchLanguage } from "../language-actions";

/** For when the person and the device don't have the same language, such as after a login, or when Log in has a new choice to save. */
export function MatchLanguage() {
  const path = usePathname();
  const done = useRef(false);
  useEffect(() => {
    if (!done.current) matchLanguage().then(() => { done.current = true; }, () => {});
  }, [path]); // With the path, so the next page tries again after a failure.
  return null;
}
