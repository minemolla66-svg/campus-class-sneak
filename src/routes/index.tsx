import { createFileRoute } from "@tanstack/react-router";
import { ClassBunk } from "@/game/game";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "ক্লাস বাঙ্ক — Class Bunk" },
      { name: "description", content: "ক্লাস বাঙ্ক: স্কুলে লুকিয়ে চলার অভিযান।" },
      { property: "og:title", content: "ক্লাস বাঙ্ক — Class Bunk" },
      { property: "og:description", content: "ক্লাস বাঙ্ক: স্কুলে লুকিয়ে চলার অভিযান।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClassBunk,
});
