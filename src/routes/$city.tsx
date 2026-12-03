import { createFileRoute, notFound, Outlet, Link, redirect } from "@tanstack/react-router";
import { useMemo } from "react";
import { cityConfig as defaults, type CityConfig } from "@/city.config";
import { AlertBanner, SiteFooter, SiteHeader } from "@/components/civic/SiteChrome";
import { getCity } from "@/lib/civic.functions";
import { CityContext, type CityInfo } from "@/lib/city-context";
import { CivicStoreProvider } from "@/lib/store";

export const Route = createFileRoute("/$city")({
  beforeLoad: ({ params }) => {
    // Paths from before multi-city launch pointed at the sample city.
    if (["admin", "archive", "calendar", "subscribe"].includes(params.city)) throw redirect({ href: `/oakridge/${params.city}`, statusCode: 301 });
  },
  loader: async ({ params }) => {
    const c = await getCity({ data: { slug: params.city } });
    if (!c) throw notFound();
    return c;
  },
  head: ({ loaderData }) => {
    const cfg = loaderData ? (JSON.parse(loaderData.configJson) as Partial<CityConfig>) : null;
    return { meta: [{ title: cfg?.cityName ? `${cfg.cityName} Newsroom · CommonWire` : "CommonWire" }] };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-extrabold">City not found</h1>
      <p className="mt-2 text-muted-foreground">No city uses this address on CommonWire.</p>
      <Link to="/" className="mt-6 inline-block text-primary underline">See all cities</Link>
    </div>
  ),
  errorComponent: () => <div className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="text-2xl font-bold">This city's site didn't load. Please refresh.</h1></div>,
  component: CityLayout,
});

function CityLayout() {
  const data = Route.useLoaderData();
  const city = useMemo<CityInfo>(() => {
    const cfg = JSON.parse(data.configJson) as Partial<CityConfig>;
    return { ...defaults, ...cfg, colors: { ...defaults.colors, ...cfg.colors }, contact: { ...defaults.contact, ...cfg.contact }, id: data.id, slug: data.slug };
  }, [data]);
  const style = {
    ["--primary" as string]: city.colors.primary,
    ["--ring" as string]: city.colors.primary,
    ["--emergency" as string]: city.colors.emergencyAccent,
    ["--accent-foreground" as string]: city.colors.secondary,
  };
  return (
    <CityContext.Provider value={city}>
      <CivicStoreProvider cityId={city.id}>
        <div style={style} className="flex min-h-dvh flex-col">
          <AlertBanner />
          <SiteHeader />
          <main id="main" tabIndex={-1} className="flex-1 outline-hidden">
            <Outlet />
          </main>
          <SiteFooter />
        </div>
      </CivicStoreProvider>
    </CityContext.Provider>
  );
}
