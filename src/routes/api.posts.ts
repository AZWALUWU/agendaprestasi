import { createFileRoute } from "@tanstack/react-router";
import { fetchPublishedPosts } from "@backend/queries/posts";

export const Route = createFileRoute("/api/posts")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const rawPage = Number(url.searchParams.get("page") ?? 1);
        const rawLimit = Number(url.searchParams.get("limit") ?? 12);

        if (
          !Number.isInteger(rawPage) || rawPage < 1 ||
          !Number.isInteger(rawLimit) || rawLimit < 1 || rawLimit > 100
        ) {
          return new Response(JSON.stringify({ error: "Invalid pagination parameters" }), {
            status: 400,
            headers: { "Content-Type": "application/json" },
          });
        }

        try {
          const result = await fetchPublishedPosts(
            url.searchParams.get("category") || undefined,
            url.searchParams.get("search") || undefined,
            url.searchParams.get("tags")?.split(",").filter(Boolean),
            rawPage,
            rawLimit,
          );
          return new Response(JSON.stringify(result), {
            headers: { "Content-Type": "application/json" },
          });
        } catch {
          return new Response(JSON.stringify({ error: "Failed to load posts" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
      },
    },
  },
});
