import type { Metadata } from "next";
import { CreditsPage } from "@/modules/credits";

export const metadata: Metadata = { title: "Credits" };

export default function Page() {
  return <CreditsPage />;
}
