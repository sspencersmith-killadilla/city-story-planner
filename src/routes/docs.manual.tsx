import { createFileRoute } from "@tanstack/react-router";
import manual from "../../docs/USER_MANUAL.md?raw";
import { MarkdownDoc } from "@/components/platform/MarkdownDoc";
import { PlatformChrome } from "@/components/platform/PlatformChrome";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/docs/manual")({
  head: () => pageHead("User manual", "How city staff use CommonWire: setup, roles, delivery accounts, plans, publishing, crisis mode and records."),
  component: () => <PlatformChrome><MarkdownDoc source={manual} /></PlatformChrome>,
});
