import { createFileRoute } from "@tanstack/react-router";
import { cityConfig } from "@/city.config";
import { publishedPosts } from "@/lib/feed.server";

export const Route = createFileRoute("/feed.json")({
  server: {
    handlers: {
      GET: async () => {
        const seedPosts = await publishedPosts();
        const items = seedPosts.filter((p) => p.status === "published").map((p) => ({
          id: p.id, url: `${cityConfig.contact.website}/news/${p.slug}`, title: p.title, summary: p.summary, content_text: p.body,
          image: p.heroImage ? `${cityConfig.contact.website}${p.heroImage}` : undefined, date_published: p.publishedAt, tags: [p.department, ...p.audiences],
        }));
        return Response.json({ version: "https://jsonfeed.org/version/1.1", title: `${cityConfig.cityName} News`, home_page_url: cityConfig.contact.website, items });
      },
    },
  },
});
