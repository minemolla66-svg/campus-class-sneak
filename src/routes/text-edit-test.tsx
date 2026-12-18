import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { testPageTextOptions } from "@/lib/site-texts";

export const Route = createFileRoute("/text-edit-test")({
  loader: ({ context }) => context.queryClient.ensureQueryData(testPageTextOptions),
  errorComponent: () => <main role="alert">تعذر تحميل النص. أعد تحميل الصفحة للمحاولة مجددًا.</main>,
  notFoundComponent: () => <main>الصفحة غير موجودة.</main>,
  head: () => ({
    meta: [
      { title: "Text edit test" },
      { name: "description", content: "Standalone text editing test page." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Text edit test" },
      { property: "og:description", content: "Standalone text editing test page." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

// Standalone direct-only route. No navigation links point here.
function Index(): ReactElement {
  const { data: text } = useSuspenseQuery(testPageTextOptions);
  return (
    <main className="flex min-h-screen w-full items-center justify-center px-4" data-v="2edae0e3">
      <p className="text-[60px] leading-[60px] font-bold" dir="ltr">{text}</p>
    </main>
  );
}
