import type { CityConfig } from "@/city.config";
import type { Post } from "./types";
import { publicClient } from "./server-public.server";

export async function cityFeed(slug: string): Promise<{ city: Partial<CityConfig> & { cityName: string }; posts: Post[] } | null> {
  const client = publicClient();
  const { data: city } = await client.from("cities").select("id,name,config").eq("slug", slug).maybeSingle();
  if (!city) return null;
  const { data } = await client.from("civic_docs").select("data").eq("city_id", city.id).eq("collection", "posts").eq("is_public", true);
  const posts = ((data ?? []).map((r) => r.data) as unknown as Post[]).sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
  return { city: { cityName: city.name, ...(city.config as Partial<CityConfig>) }, posts };
}
