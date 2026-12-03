import { createFileRoute } from "@tanstack/react-router";
import { cityFeed } from "@/lib/feed.server";

export const Route = createFileRoute("/$city/feed.json")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const feed = await cityFeed(params.city);
        if (!feed) return new Response("Not found", { status: 404 });
        const base = `${new URL(request.url).origin}/${params.city}`;
        const items = feed.posts.filter((p) => p.status === "published").map((p) => ({
          id: p.id, url: `${base}/news/${p.slug}`, title: p.title, summary: p.summary, content_text: p.body,
          image: p.heroImage ? new URL(p.heroImage, base + "/").toString() : undefined, date_published: p.publishedAt, tags: [p.department, ...p.audiences],
        }));
        return Response.json({ version: "https://jsonfeed.org/version/1.1", title: `${feed.city.cityName} News`, home_page_url: base, feed_url: `${base}/feed.json`, items });
      },
    },
  },
});
