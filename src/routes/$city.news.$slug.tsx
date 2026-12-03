import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, Languages } from "lucide-react";
import { deptName } from "@/city.config";
import { useCity } from "@/lib/city-context";
import { fmtDate, localized, Prose } from "@/components/civic/PostCard";
import { pageHead } from "@/lib/head";
import { getPublicMeta } from "@/lib/civic.functions";
import { useCivic } from "@/lib/store";

export const Route = createFileRoute("/$city/news/$slug")({
  loader: ({ params }) => getPublicMeta({ data: { city: params.city, collection: "posts", slug: params.slug } }),
  head: ({ loaderData }) => pageHead(loaderData?.title ?? "News", loaderData?.description ?? "City news article", !loaderData),
  component: Article,
});

function Article() {
  const city = useCity();
  const { slug } = Route.useParams();
  const { state, t, ready } = useCivic();
  if (!ready) return <p className="mx-auto max-w-3xl px-4 py-16 text-muted-foreground" role="status">Loading…</p>;
  const post = state.posts.find((p) => p.slug === slug && p.status === "published");
  if (!post) return <div className="mx-auto max-w-3xl px-4 py-16"><h1 className="text-2xl font-bold">Article not found</h1><Link to="/$city" params={{ city: city.slug }} className="mt-4 inline-block underline">Back to the newsroom</Link></div>;
  const l = localized(post, state.lang);
  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      <Link to="/$city" params={{ city: city.slug }} className="no-print inline-flex items-center gap-1 text-sm text-muted-foreground underline"><ArrowLeft className="size-4" aria-hidden />{t("nav.news")}</Link>
      <p className="mt-6 flex flex-wrap gap-2 text-sm"><span className="rounded-sm bg-accent px-2 py-0.5 font-medium text-accent-foreground">{deptName(city, post.department)}</span>
        {post.publishedAt && <time dateTime={post.publishedAt} className="text-muted-foreground">{fmtDate(post.publishedAt, { dateStyle: "long" })}</time>}</p>
      <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{l.title}</h1>
      <p className="mt-3 text-lg text-muted-foreground">{l.summary}</p>
      {l.translated && <p className="mt-3 inline-flex items-center gap-2 rounded-md bg-secondary px-3 py-1 text-sm text-secondary-foreground"><Languages className="size-4" aria-hidden />{t("news.translated")}</p>}
      {post.heroImage && <img src={post.heroImage} alt={post.heroAlt} className="mt-6 aspect-[3/2] w-full rounded-lg object-cover" fetchPriority="high" width={1200} height={800} />}
      <div className="mt-8"><Prose text={l.body} /></div>
      {post.attachments.length > 0 && (
        <section aria-labelledby="dl" className="mt-8 rounded-lg border bg-surface p-5"><h2 id="dl" className="font-bold">{t("news.attachments")}</h2>
          <ul className="mt-2 space-y-1">{post.attachments.map((a) => <li key={a.url}><a href={a.url} download className="inline-flex items-center gap-2 text-primary underline"><Download className="size-4" aria-hidden />{a.name}</a></li>)}</ul>
        </section>
      )}
      {post.campaignSlug && <p className="mt-8"><Link to="/$city/campaigns/$slug" params={{ city: city.slug, slug: post.campaignSlug }} className="font-semibold text-primary underline">See the full campaign page →</Link></p>}
    </article>
  );
}
