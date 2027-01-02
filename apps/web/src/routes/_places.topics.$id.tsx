import { createFileRoute } from "@tanstack/react-router";
import { TopicOnDesktop, TopicOnPhone } from "../features/one-topic/topic-page.tsx";
import { pageTitle } from "../lib/page-title.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/_places/topics/$id")({
  loader: async ({ params, context }) =>
    (await import("../features/one-topic/load-topic.ts")).loadTopic(context.content, params.id),
  staleTime: Number.POSITIVE_INFINITY,
  head: ({ loaderData }) => pageTitle(loaderData?.topic.title),
  component: TopicPage,
});

function TopicPage() {
  const { topic, brought } = Route.useLoaderData();
  return (
    <ByWidth
      phone={<TopicOnPhone key={topic.id} topic={topic} brought={brought} />}
      desktop={<TopicOnDesktop topic={topic} brought={brought} />}
    />
  );
}
