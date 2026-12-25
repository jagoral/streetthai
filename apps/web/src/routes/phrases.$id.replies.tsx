import { createFileRoute, getRouteApi, redirect } from "@tanstack/react-router";
import { ExchangeScreen } from "../features/phrases/exchange-screen.tsx";
import { usePhraseVoices } from "../features/phrases/phrase-voices.tsx";
import { useSetBehind } from "../features/saved/use-list-name.ts";
import { useSavedHere } from "../features/saved/use-saved.tsx";

export const Route = createFileRoute("/phrases/$id/replies")({
  loader: async ({ params, context }) => {
    const card = await context.content.getPhrase(params.id);
    if (card?.replyVariants.length === 0) {
      throw redirect({ to: "/phrases/$id", params, search: true, replace: true });
    }
  },
  component: ExchangePage,
});

const phrase = getRouteApi("/phrases/$id");

function ExchangePage() {
  const { card } = phrase.useLoaderData();
  const { audio, content, slower, stage } = Route.useRouteContext();
  const voices = usePhraseVoices();
  const { list } = useSavedHere();
  return (
    <ExchangeScreen
      key={card.id}
      card={card}
      audio={audio}
      slower={slower}
      voices={voices}
      memory={stage}
      list={list}
      set={useSetBehind(content.wordSets)?.id}
    />
  );
}
