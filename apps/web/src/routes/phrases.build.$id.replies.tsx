import { Link, createFileRoute, getRouteApi, redirect, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { iconButtonClassName } from "../components/action-class.ts";
import { Chevron } from "../components/chevron.tsx";
import { ExchangeScreen } from "../features/phrases/exchange-screen.tsx";
import { usePhraseVoices } from "../features/phrases/phrase-voices.tsx";
import { carryChange } from "../lib/screen-change.ts";
import { isPlainClick } from "../stage/list-stage.tsx";

export const Route = createFileRoute("/phrases/build/$id/replies")({
  loader: async ({ params, context }) => {
    const buildUp = await context.content.getBuildUp(params.id);
    if (buildUp?.card.replyVariants.length === 0) {
      throw redirect({ to: "/phrases/build/$id", params, replace: true });
    }
  },
  component: BuildUpReplies,
});

const pages = getRouteApi("/phrases/build/$id");

/** The replies to the finished sentence. Back leads to its last step, and never leaves a second entry. */
function BuildUpReplies() {
  const { buildUp } = pages.useLoaderData();
  const { audio, slower, stage } = Route.useRouteContext();
  const voices = usePhraseVoices();
  const { history } = useRouter();
  const { card, steps, summary } = buildUp;

  useEffect(() => {
    stage.repliesOf = summary.id;
  }, [stage, summary.id]);

  return (
    <ExchangeScreen
      key={card.id}
      card={card}
      audio={audio}
      slower={slower}
      voices={voices}
      memory={stage}
      back={
        <Link
          to="/phrases/build/$id"
          params={{ id: summary.id }}
          hash={`${steps.length}`}
          hashScrollIntoView={false}
          replace
          viewTransition={carryChange}
          onClick={(event) => {
            if (!history.canGoBack() || !isPlainClick(event)) return;
            event.preventDefault();
            history.back();
          }}
          aria-label="Back to the sentence"
          className={iconButtonClassName}
        >
          <Chevron direction="back" className="size-5.5" />
        </Link>
      }
    />
  );
}
