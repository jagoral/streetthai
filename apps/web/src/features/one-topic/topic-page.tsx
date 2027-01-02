import { phraseGate, type TopicSummary } from "@streetthai/content";
import { phrasePlaces } from "@streetthai/content/phrase-places";
import { useHydrated, useNavigate } from "@tanstack/react-router";
import { useWayBack, type WayBack as Way } from "../../lib/came-from.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { useKeysInPage } from "../lines/three-keys.tsx";
import type { StoredLine } from "../lines/row-line.ts";
import { PhrasesDesktop } from "../phrases-place/phrases-desktop.tsx";
import { toPhrases } from "../phrases-place/to-phrases.ts";
import { usePhrasesPlace, type PhrasesPlace } from "../phrases-place/use-phrases-place.ts";
import { WayBack, placeTitleClassName } from "../three-places/place-parts.tsx";
import { usePlaceOnPage } from "../three-places/use-place-on-page.ts";
import { where } from "../three-places/where.ts";
import { TopicPicture } from "../topics/topic-picture.tsx";
import { countWords, phrasesIn } from "../topics/topic-words.ts";
import { LearnTheseNext } from "./learn-these-next.tsx";
import { TopicContent } from "./topic-content.tsx";

export interface TopicPageProps {
  topic: TopicSummary;
  /** Its free lines, which the page brought with it. */
  brought: readonly StoredLine[];
}

/** A Topic on a phone. The button that brings its lines into the talks stays at the thumb, unless the text is large. */
export function TopicOnPhone({ topic, brought }: TopicPageProps) {
  const place = usePhrasesPlace();
  const isInPage = useKeysInPage();
  const fresh = useNewLines(topic, place);
  usePlaceOnPage();
  const action = fresh.length > 0 && <LearnTheseNext ids={fresh} />;
  return (
    <main
      data-slot="one-topic"
      data-settled={useHydrated()}
      className="flex min-h-dvh flex-col bg-background pt-[env(safe-area-inset-top,0px)] text-foreground wrap-anywhere"
    >
      <div className="flex-1 pr-[max(24px,env(safe-area-inset-right,0px))] pb-10 pl-[max(24px,env(safe-area-inset-left,0px))]">
        <WayBack to={wayToPlaceOf(topic)} note={aiVoice} />
        <TopicPicture topic={topic.id} drawing="large" className="mt-1 size-24 rounded-3xl" />
        <h1 tabIndex={-1} className={`${placeTitleClassName} mt-3`}>
          {topic.title}
        </h1>
        <Progress topic={topic} place={place} />
        <TopicContent
          topic={topic}
          place={place}
          brought={brought}
          action={isInPage && action && <div className="pt-5">{action}</div>}
        />
      </div>
      {!isInPage && action && (
        <div
          data-slot="screen-footer"
          className="sticky bottom-0 z-20 bg-background px-6 pt-1.5 pb-[max(26px,env(safe-area-inset-bottom,0px))] scroll-fade-bottom"
        >
          {action}
        </div>
      )}
    </main>
  );
}

/** A Topic on a laptop, beside the list of all places, in which its own one is open. */
export function TopicOnDesktop({ topic, brought }: TopicPageProps) {
  const place = usePhrasesPlace();
  const navigate = useNavigate();
  const fresh = useNewLines(topic, place);
  const back = wayToPlaceOf(topic);
  const { link } = useWayBack(back);
  useStageKeys({ Escape: () => void navigate(link) });
  return (
    <PhrasesDesktop
      place={place}
      openId={placeOf(topic)?.id}
      title={topic.title}
      hasVoice
      head={
        <div className="flex items-center gap-5">
          <TopicPicture topic={topic.id} drawing="large" className="size-24 rounded-3xl" />
          <div className="min-w-0">
            <h2 className="text-ui-title text-balance">{topic.title}</h2>
            <Progress topic={topic} place={place} />
          </div>
        </div>
      }
      back={back}
    >
      <TopicContent
        key={topic.id}
        topic={topic}
        place={place}
        brought={brought}
        action={fresh.length > 0 && <LearnTheseNext ids={fresh} className="pt-5" />}
      />
    </PhrasesDesktop>
  );
}

interface ProgressProps {
  topic: TopicSummary;
  place: PhrasesPlace;
}

/** How many lines of an open Topic the Learner has, which are those under "Yours already". */
function Progress({ topic, place: { access, lines } }: ProgressProps) {
  if (phraseGate(topic, access) !== "open") return null;
  const all = topic.scenes.flatMap(({ phrases }) => phrases);
  const count = all.filter(({ id }) => lines.taught.has(id)).length;
  return (
    <p className="pt-0.5 text-ui-note text-muted-foreground">
      {count === 0 ? countWords(topic) : `${count} of ${phrasesIn(topic)} phrases so far`}
    </p>
  );
}

/** The lines of an open Topic that no talk has taught yet, in their order. Nobody's until the page is settled. */
function useNewLines(
  topic: TopicSummary,
  { access, isSettled, lines }: PhrasesPlace,
): readonly string[] {
  if (!isSettled || phraseGate(topic, access) !== "open") return [];
  return topic.scenes
    .flatMap(({ phrases }) => phrases.map(({ id }) => id))
    .filter((id) => !lines.taught.has(id));
}

/** The place whose door leads to the Topic. The three free Topics have none, because their lines stand in the places. */
function placeOf({ id }: TopicSummary) {
  return phrasePlaces.find(({ topics }) => topics.includes(id));
}

function wayToPlaceOf(topic: TopicSummary): Way {
  const place = placeOf(topic);
  if (place === undefined) return toPhrases;
  return { name: place.title, link: { to: where.place, params: { id: place.id } } };
}

const aiVoice = "AI voice";
