import { createFileRoute } from "@tanstack/react-router";
import guide from "../../docs/SELF_HOSTING.md?raw";
import { MarkdownDoc } from "@/components/platform/MarkdownDoc";
import { PlatformChrome } from "@/components/platform/PlatformChrome";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/docs/self-hosting")({
  head: () => pageHead("Self-hosting guide", "Run CommonWire on your own infrastructure with Docker, a VM or a hosting platform."),
  component: () => <PlatformChrome><MarkdownDoc source={guide} /></PlatformChrome>,
});
