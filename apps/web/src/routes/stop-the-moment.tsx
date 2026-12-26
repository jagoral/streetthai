import { createFileRoute, redirect } from "@tanstack/react-router";
import {
  StopTheMomentScreen,
  stopTheMomentTitle,
} from "../features/stop-the-moment/stop-the-moment-screen.tsx";
import styles from "../features/stop-the-moment/stop-the-moment.css?url";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/stop-the-moment")({
  loader: async ({ context: { content } }) => {
    const phrase = await content.getPhrase("eaten-yet");
    if (phrase === undefined) throw redirect({ to: "/", replace: true });
    return { lines: phrase.lines };
  },
  head: () => ({
    ...pageTitle(stopTheMomentTitle),
    links: [{ rel: "stylesheet", href: styles }],
  }),
  component: StopTheMomentPage,
});

function StopTheMomentPage() {
  const { lines } = Route.useLoaderData();
  return <StopTheMomentScreen lines={lines} />;
}
