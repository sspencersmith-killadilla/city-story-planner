import { Link } from "@tanstack/react-router";
import { deptName } from "@/city.config";
import { useCity } from "@/lib/city-context";
import { useCivic } from "@/lib/store";
import type { Post } from "@/lib/types";

export function localized(post: Post, lang: "en" | "es") {
  const tr = lang === "es" ? post.translations.es : undefined;
  return tr?.reviewed ? { title: tr.title, summary: tr.summary, body: tr.body, translated: true } : { title: post.title, summary: post.summary, body: post.body, translated: false };
}

export function fmtDate(iso: string, opts: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) {
  return new Date(iso).toLocaleString("en-US", { timeZone: "America/Chicago", ...opts });
}

export function PostCard({ post, priority = false }: { post: Post; priority?: boolean }) {
  const city = useCity();
  const { state, t } = useCivic();
  const l = localized(post, state.lang);
  return (
    <article className="relative flex flex-col overflow-hidden rounded-lg border bg-card transition-shadow hover:shadow-md">
      {post.heroImage && (
        <div className="aspect-[3/2] overflow-hidden bg-muted">
          <img src={post.heroImage} alt={post.heroAlt} className="size-full object-cover" loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} width={600} height={400} />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="rounded-sm bg-accent px-2 py-0.5 text-accent-foreground">{deptName(city, post.department)}</span>
          {post.publishedAt && <time dateTime={post.publishedAt} className="text-muted-foreground">{fmtDate(post.publishedAt)}</time>}
        </p>
        <h3 className="text-lg font-bold leading-snug">
          <Link to="/$city/news/$slug" params={{ city: city.slug, slug: post.slug }} className="after:absolute after:inset-0 hover:underline focus-visible:underline">
            {l.title}
          </Link>
        </h3>
        <p className="text-sm text-muted-foreground">{l.summary}</p>
        <p className="mt-auto flex flex-wrap gap-1 pt-2 text-xs text-muted-foreground">
          {post.audiences.map((a) => <span key={a} className="rounded-sm border px-1.5 py-0.5">{t(`aud.${a}`)}</span>)}
        </p>
      </div>
    </article>
  );
}

export function Prose({ text }: { text: string }) {
  const linkify = (para: string) =>
    para.split(/(https?:\/\/[^\s]+[^\s.,)])/g).map((part, i) =>
      /^https?:\/\//.test(part) ? <a key={i} href={part} className="font-medium text-primary underline">{part}</a> : part,
    );
  return <div className="space-y-4 text-base leading-7">{text.split(/\n\n+/).map((p, i) => <p key={i}>{linkify(p)}</p>)}</div>;
}
