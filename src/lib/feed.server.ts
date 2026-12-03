import type { Post } from "./types";
import { publicClient } from "./server-public.server";

export async function publishedPosts(): Promise<Post[]> {
  const { data } = await publicClient().from("civic_docs").select("data").eq("collection", "posts").eq("is_public", true);
  return ((data ?? []).map((r) => r.data) as unknown as Post[]).sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));
}
