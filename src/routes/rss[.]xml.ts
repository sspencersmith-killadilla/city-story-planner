import { createFileRoute } from "@tanstack/react-router";
import { cityConfig } from "@/city.config";
import { publishedPosts } from "@/lib/feed.server";

const x = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const Route = createFileRoute("/rss.xml")({
  server: {
    handlers: {
      GET: async () => {
        const seedPosts = await publishedPosts();
        const items = seedPosts.filter((p) => p.status === "published").map((p) => `<item><title>${x(p.title)}</title><link>${cityConfig.contact.website}/news/${p.slug}</link><guid>${p.id}</guid><category>${p.department}</category><pubDate>${new Date(p.publishedAt!).toUTCString()}</pubDate><description>${x(p.summary)}</description></item>`).join("");
        return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${x(cityConfig.cityName)} News</title><link>${cityConfig.contact.website}</link><description>Official news</description>${items}</channel></rss>`, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
      },
    },
  },
});
