import { createFileRoute } from "@tanstack/react-router";
import { PlacePage, WayBack } from "../features/three-places/place-parts.tsx";
import { where } from "../features/three-places/where.ts";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/new_/talk")({
  head: () => pageTitle("Today’s talk"),
  component: SoonTalk,
});

function SoonTalk() {
  return (
    <PlacePage>
      <WayBack to={{ name: "Today", link: { to: where.today } }} />
      <h1 tabIndex={-1} className="pt-2 text-ui-xl outline-none">
        Today’s talk
      </h1>
      <p className="pt-2 text-ui-lead text-muted-foreground">It comes here soon.</p>
    </PlacePage>
  );
}
