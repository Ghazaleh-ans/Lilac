import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getUser } from "../../current-user";

export default async function AccountLayout({ children }: { children: ReactNode }) {
  if (await getUser()) redirect("/");
  return children;
}
