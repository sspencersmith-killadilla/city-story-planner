import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { CommonWireLogo } from "@/components/civic/CommonWireLogo";

const nav = [
  { to: "/demo", label: "Staff demo" },
  { to: "/docs/manual", label: "User manual" },
  { to: "/docs/self-hosting", label: "Self-hosting" },
  { to: "/register", label: "Register a city" },
] as const;

export function PlatformChrome({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/" className="mr-auto rounded-md text-lg" aria-label="CommonWire home"><CommonWireLogo /></Link>
          <nav aria-label="Main"><ul className="flex flex-wrap gap-1">{nav.map((n) => (
            <li key={n.to}><Link to={n.to} className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground data-[status=active]:bg-secondary data-[status=active]:text-secondary-foreground">{n.label}</Link></li>
          ))}</ul></nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 outline-hidden">{children}</main>
      <footer className="border-t bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-2 px-4 py-6 text-sm text-muted-foreground">
          <p className="mr-auto">CommonWire · free and open source under the MIT License</p>
          <Link to="/security" className="underline">Security & accessibility</Link>
          <Link to="/docs/self-hosting" className="underline">Host it yourself</Link>
        </div>
      </footer>
    </div>
  );
}
