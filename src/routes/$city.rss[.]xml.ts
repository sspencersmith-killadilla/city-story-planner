import { createFileRoute } from "@tanstack/react-router";
import { cityFeed } from "@/lib/feed.server";

const x = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const Route = createFileRoute("/$city/rss.xml")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const feed = await cityFeed(params.city);
        if (!feed) return new Response("Not found", { status: 404 });
        const base = `${new URL(request.url).origin}/${params.city}`;
        const items = feed.posts.filter((p) => p.status === "published").map((p) => `<item><title>${x(p.title)}</title><link>${base}/news/${p.slug}</link><guid>${p.id}</guid><category>${p.department}</category><pubDate>${new Date(p.publishedAt!).toUTCString()}</pubDate><description>${x(p.summary)}</description></item>`).join("");
        return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${x(feed.city.cityName)} News</title><link>${base}</link><description>Official news</description>${items}</channel></rss>`, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
      },
    },
  },
});
