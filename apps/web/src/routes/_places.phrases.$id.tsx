import { Navigate, ScriptOnce, createFileRoute, useHydrated } from "@tanstack/react-router";
import { useAccess } from "../billing/access-store.ts";
import { useTopicAccess } from "../billing/last-access.ts";
import { ScreenFrame } from "../components/screen-frame.tsx";
import { ownMark, useOwnMark } from "../features/about-you/own-words.ts";
import { EarlyTaps } from "../features/learner/early-taps.tsx";
import { useLearnerVoiceChoice } from "../features/learner/use-learner-voice.ts";
import { pageGate } from "../features/lines/line-gate.ts";
import { useLearnerLines } from "../features/lines/use-learner-lines.tsx";
import { PhraseOnDesktop } from "../features/one-phrase/phrase-on-desktop.tsx";
import { PhraseOnPhone } from "../features/one-phrase/phrase-on-phone.tsx";
import type { PhraseSearch } from "../features/one-phrase/phrase-search.ts";
import { readPhraseSearch } from "../features/one-phrase/phrase-search.parse.ts";
import { phraseListNames } from "../features/saved/list-search.ts";
import { PhraseVoicesProvider } from "../features/phrases/phrase-voices.tsx";
import { SavedProvider } from "../features/saved/use-saved.tsx";
import { EarlyBack } from "../lib/early-back.tsx";
import { pageTitle } from "../lib/page-title.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/_places/phrases/$id")({
  validateSearch: (search: PhraseSearch) => search,
  loader: async ({ params, location, context }) =>
    (await import("../features/one-phrase/load-phrase.ts")).loadPhrase(
      context.content,
      params.id,
      location,
    ),
  head: ({ loaderData }) => pageTitle(loaderData?.title),
  component: PhrasePage,
});

function PhrasePage() {
  const loaded = Route.useLoaderData();
  const { card } = loaded;
  const { access, clock, content, db, firstSave, lastAccess, saved, stage } =
    Route.useRouteContext();
  const asked = readPhraseSearch(Route.useSearch());
  const search = useHydrated() ? asked : {};
  const gate = pageGate(card, useTopicAccess(useAccess(access), lastAccess), useLearnerLines());
  const learner = useLearnerVoiceChoice(db);
  useOwnMark(card);
  if (gate === "unknown") return <ScreenFrame slot="phrase-unknown">{null}</ScreenFrame>;
  if (gate === "locked")
    return <Navigate to="/plans" search={paywallSearch(card.id, search)} replace />;
  const mark = ownMark(card);
  return (
    <PhraseVoicesProvider learner={learner} memory={stage}>
      <SavedProvider
        store={saved}
        firstSave={firstSave}
        clock={clock}
        items={content.phrases}
        list={undefined}
        phraseId={card.id}
      >
        <EarlyTaps />
        <EarlyBack />
        {mark !== undefined && <ScriptOnce>{mark}</ScriptOnce>}
        <ByWidth
          phone={<PhraseOnPhone loaded={loaded} search={search} />}
          desktop={<PhraseOnDesktop loaded={loaded} search={search} />}
        />
      </SavedProvider>
    </PhraseVoicesProvider>
  );
}

/** What the page of the Thailand Pass keeps of the way here, for its own way back. */
function paywallSearch(phrase: string, { list, set, simple, from }: PhraseSearch) {
  const kept = phraseListNames.find((name) => name === list);
  return {
    phrase,
    ...(kept !== undefined && { list: kept }),
    ...(set !== undefined && { set }),
    ...(simple !== undefined && { simple }),
    ...(from !== undefined && { from }),
  };
}
