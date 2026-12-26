import { stallTopic } from "@streetthai/content";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { stallTitle } from "../features/stall/stall-lines.ts";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/stall")({
  loader: async ({ context: { content } }) => {
    const talk = await content.getStallTalk();
    if (talk === undefined)
      throw redirect({ to: "/topics/$id", params: { id: stallTopic }, replace: true });
    return { talk };
  },
  staleTime: Number.POSITIVE_INFINITY,
  head: () => pageTitle(stallTitle),
  component: () => <main>{stallTitle}</main>,
});
