import { redirect } from "next/navigation";
import { RoomExperience } from "@/modules/room";

export default function HomePage() {
  // `npm run dev:site` works on the website alone: skip the room and open the portfolio.
  if (process.env.SITE_ONLY === "1") redirect("/portfolio");
  return (
    <main>
      <RoomExperience />
    </main>
  );
}
