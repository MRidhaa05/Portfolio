import { redirect } from "next/navigation";
import { assetIds } from "@/modules/assets";

export default function LabIndexPage() {
  redirect(`/lab/${assetIds[0]}`);
}
