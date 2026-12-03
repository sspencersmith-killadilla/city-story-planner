import { createFileRoute, Link } from "@tanstack/react-router";
import { Share2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { deptName } from "@/city.config";
import { useCity } from "@/lib/city-context";
import { PostCard, Prose } from "@/components/civic/PostCard";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/head";
import { getPublicMeta } from "@/lib/civic.functions";
import { useCivic } from "@/lib/store";
import { EventCard } from "@/components/civic/EventCard";

export const Route = createFileRoute("/$city/campaigns/$slug")({
  loader: ({ params }) => getPublicMeta({ data: { city: params.city, collection: "campaigns", slug: params.slug } }),
  head: ({ loaderData }) => pageHead(loaderData?.title ?? "Campaign", loaderData?.description ?? "City campaign", !loaderData),
  component: CampaignPage,
});

function CampaignPage() {
  const city = useCity();
  const { slug } = Route.useParams();
  const { state, ready, submitFeedback } = useCivic();
  const c = state.campaigns.find((x) => x.slug === slug);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  if (!ready) return <p className="mx-auto max-w-3xl px-4 py-16 text-muted-foreground" role="status">Loading…</p>;
  if (!c) return <div className="mx-auto max-w-3xl px-4 py-16"><h1 className="text-2xl font-bold">Campaign not found</h1><Link to="/$city" params={{ city: city.slug }} className="underline">Back to the newsroom</Link></div>;
  const posts = state.posts.filter((p) => p.campaignSlug === slug && p.status === "published");
  const events = state.events.filter((e) => e.campaignSlug === slug);
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) await navigator.share({ title: c.title, url }).catch(() => undefined);
    else { await navigator.clipboard.writeText(url); toast.success("Link copied"); }
  };
  return (
    <div>
      <section className="relative isolate overflow-hidden bg-primary text-primary-foreground">
        <img src={c.heroImage} alt={c.heroAlt} className="absolute inset-0 -z-10 size-full object-cover opacity-30" fetchPriority="high" />
        <div className="mx-auto max-w-5xl px-4 py-20">
          <p className="text-sm font-semibold uppercase tracking-wider">{deptName(city, c.department)} campaign</p>
          <h1 className="mt-2 max-w-3xl text-4xl font-extrabold sm:text-5xl">{c.title}</h1>
          <p className="mt-4 max-w-2xl text-xl">{c.tagline}</p>
          <Button onClick={share} variant="secondary" className="mt-6 h-11"><Share2 aria-hidden />Share this page</Button>
        </div>
      </section>
      <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-10">
          <Prose text={c.body} />
          {events.length > 0 && <section aria-labelledby="ev"><h2 id="ev" className="text-2xl font-bold">Events</h2><ul className="mt-4 space-y-4">{events.map((e) => <EventCard key={e.id} e={e} />)}</ul></section>}
          {posts.length > 0 && <section aria-labelledby="up"><h2 id="up" className="text-2xl font-bold">Updates</h2><div className="mt-4 grid gap-4 sm:grid-cols-2">{posts.map((p) => <PostCard key={p.id} post={p} />)}</div></section>}
        </div>
        <aside aria-labelledby="survey" className="h-fit rounded-lg border bg-card p-5">
          <h2 id="survey" className="text-lg font-bold">Quick survey</h2>
          {sent ? <p role="status" className="mt-3 text-success">Thank you! Your feedback was received.</p> : (
            <form className="mt-3 space-y-4" onSubmit={async (e) => {
              e.preventDefault();
              if (Object.keys(answers).length === 0) { toast.error("Answer at least one question."); return; }
              if (await submitFeedback(slug, answers)) setSent(true);
              else toast.error("Couldn't send your feedback. Please try again.");
            }}>
              {c.survey.map((q) => (
                <fieldset key={q.id}>
                  <legend className="mb-2 text-sm font-medium">{q.label}</legend>
                  {q.type === "rating" && <div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => (
                    <label key={n} className="flex size-10 cursor-pointer items-center justify-center rounded-md border text-sm has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring">
                      <input type="radio" name={q.id} value={n} className="sr-only" onChange={() => setAnswers((a) => ({ ...a, [q.id]: String(n) }))} />{n}<span className="sr-only"> out of 5</span>
                    </label>))}</div>}
                  {q.type === "choice" && q.options?.map((o) => (
                    <label key={o} className="flex items-center gap-2 py-1 text-sm"><input type="radio" name={q.id} value={o} className="size-4" onChange={() => setAnswers((a) => ({ ...a, [q.id]: o }))} />{o}</label>))}
                  {q.type === "text" && <textarea aria-label={q.label} rows={3} className="w-full rounded-md border border-input bg-background p-2 text-sm" onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))} />}
                </fieldset>
              ))}
              <Button type="submit" className="h-11 w-full">Send feedback</Button>
              <p className="text-xs text-muted-foreground">Anonymous. We don't collect your name or contact info.</p>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
