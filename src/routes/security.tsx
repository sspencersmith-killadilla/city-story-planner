import { createFileRoute } from "@tanstack/react-router";
import { PlatformChrome } from "@/components/platform/PlatformChrome";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/security")({
  head: () => pageHead("Security & accessibility", "How CommonWire protects resident data and meets WCAG 2.1 AA."),
  component: () => (
    <PlatformChrome><div className="mx-auto max-w-3xl space-y-6 px-4 py-10 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc">
      <h1 className="text-3xl font-extrabold">Security & accessibility</h1>
      <h2>Reporting a vulnerability</h2>
      <p>Follow SECURITY.md in the CommonWire repository to report privately. We acknowledge reports within 3 business days. Please don't publicly disclose until a fix ships.</p>
      <h2>Resident privacy</h2>
      <ul><li>No third-party trackers or advertising cookies.</li><li>Subscriber emails and phone numbers are never published, including in the public archive.</li><li>Text message consent is recorded with the exact wording and time, and every message supports STOP.</li><li>Each city's email and text account keys are encrypted and never shown again after saving.</li><li>Every email includes the city's postal address and a one-click unsubscribe link.</li></ul>
      <h2>Accessibility</h2>
      <p>This site is designed to meet WCAG 2.1 Level AA, the standard required by the U.S. Department of Justice ADA Title II web rule (by April 26, 2027 for governments serving 50,000 or more people, and April 26, 2028 for smaller governments and special districts). Found a barrier on a city site? Contact that city using the details in its footer.</p>
    </div></PlatformChrome>
  ),
});
