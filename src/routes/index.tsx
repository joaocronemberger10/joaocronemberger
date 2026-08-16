import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "João Cronemberger" },
      { name: "description", content: "Link-in-bio de João Cronemberger" },
      { property: "og:title", content: "João Cronemberger" },
      { property: "og:description", content: "Link-in-bio de João Cronemberger" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center text-foreground">
      <h1 className="text-3xl font-semibold tracking-tight">João Cronemberger</h1>
      <p className="text-muted-foreground">Em breve.</p>
    </div>
  );
}

