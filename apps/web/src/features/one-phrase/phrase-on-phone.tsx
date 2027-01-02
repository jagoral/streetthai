import type { TopicPhrase } from "@streetthai/content";
import { useNavigate, useRouteContext } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ThreeKeys, useKeysInPage } from "../lines/three-keys.tsx";
import { PhraseSwipe } from "../phrases/phrase-swipe.tsx";
import { usePhraseVoices } from "../phrases/phrase-voices.tsx";
import { usePhraseCards } from "../phrases/use-phrase-cards.ts";
import { usePhrasesPlace } from "../phrases-place/use-phrases-place.ts";
import { SaveMessage } from "../saved/save-button.tsx";
import { useSavedHere } from "../saved/use-saved.tsx";
import { WayBack } from "../three-places/place-parts.tsx";
import { where } from "../three-places/where.ts";
import type { LoadedPhrase } from "./load-phrase.ts";
import { PhraseBody } from "./phrase-body.tsx";
import { PhraseDots } from "./phrase-dots.tsx";
import { explainedLine } from "./explained-line.ts";
import { SaidAnswer } from "./said-answer.tsx";
import type { PhraseSearch } from "./phrase-search.ts";
import { SavePill } from "./save-pill.tsx";
import { useLineList } from "./use-line-list.ts";
import { useOnePhrase } from "./use-one-phrase.ts";
import { usePlaceOnPage } from "../three-places/use-place-on-page.ts";

export interface PhraseOnPhoneProps {
  loaded: LoadedPhrase;
  search: PhraseSearch;
}

/**
 * One phrase on a phone. Nothing here is learned in an order, so no key leads to the next one. A swipe still goes to the
 * line beside it in the list that opened it, while the head and the keys stay where they are.
 */
export function PhraseOnPhone({ loaded: { card, tipLine }, search }: PhraseOnPhoneProps) {
  const { clock, content, focusReturn, listScroll } = useRouteContext({ from: "__root__" });
  const navigate = useNavigate();
  const place = usePhrasesPlace();
  const voices = usePhraseVoices();
  const { save } = useSavedHere();
  const { way, scrolled, search: besideSearch, previous, next } = useLineList(card, search, place);
  const open = useOnePhrase(card, voices);
  const { holdOut, label, line, playback, reply, ride } = open;
  const isInPage = useKeysInPage();
  const beside = usePhraseCards(
    content,
    [previous, next].filter((id) => id !== undefined),
    clock,
  );
  const leavingId = useRef<string | undefined>(undefined);
  const cardOf = (id: string | undefined) => (id === undefined ? undefined : beside.cardOf(id));
  const moved = useMoved(card);
  usePlaceOnPage();
  useLayoutEffect(() => {
    leavingId.current = undefined;
  }, [card.id]);
  useEffect(() => {
    focusReturn.follow("lines", card.id);
  }, [card.id, focusReturn]);

  const keys = (
    <ThreeKeys
      label={label}
      playback={playback}
      ride={ride}
      hasClip={line.clip !== undefined}
      onShow={holdOut}
      isInPage={isInPage}
    />
  );
  return (
    <main
      data-slot="one-phrase"
      className="flex min-h-dvh flex-col bg-background compact:[--talk-largest-in-rows:25] pt-[env(safe-area-inset-top,0px)] text-foreground wrap-anywhere"
    >
      <div className="relative pr-[max(24px,env(safe-area-inset-right,0px))] pl-[max(24px,env(safe-area-inset-left,0px))]">
        <WayBack
          to={way}
          onBack={() => {
            if (scrolled !== undefined) listScroll.returnTo(scrolled);
          }}
        >
          <div key={card.id} className="ml-auto flex items-center gap-1.5">
            {reply === undefined && (
              <SavePill
                save={{
                  ...save,
                  toggle: () => {
                    if (leavingId.current !== card.id) save.toggle();
                  },
                }}
              />
            )}
            <PhraseDots card={card} voices={voices} explained={explainedLine(card, open)} />
          </div>
        </WayBack>
        <SaveMessage
          save={save}
          className="absolute top-full right-6 z-10 -mt-1.5 max-w-64 bg-background text-right text-ui-sm"
        />
      </div>
      <PhraseSwipe
        id={card.id}
        neighbours={{ previous: cardOf(previous), next: cardOf(next) }}
        hasLink={false}
        onOpen={({ id }) =>
          void navigate({
            to: where.phrase,
            params: { id },
            search: besideSearch,
            state: true,
            replace: true,
          })
        }
        onLeave={() => {
          leavingId.current = card.id;
          playback.stop();
          ride.endNow();
        }}
        drawn={(other) => {
          const phrase = content.peekPhrase(other.id);
          return (
            phrase && (
              <div className="flex min-h-0 flex-1 flex-col overflow-y-clip">
                <PhraseBody card={phrase} voices={voices} place={place} />
              </div>
            )
          );
        }}
      >
        <PhraseBody
          card={card}
          voices={voices}
          place={place}
          tipLine={tipLine}
          open={open}
          keys={isInPage ? keys : undefined}
        />
      </PhraseSwipe>
      {!isInPage && keys}
      <SaidAnswer card={card} open={open} />
      <p aria-live="polite" className="sr-only">
        {moved}
      </p>
    </main>
  );
}

/** What a screen reader hears once another phrase has taken the place of the first one. */
function useMoved({ id, meaning }: TopicPhrase): string | undefined {
  const [firstId] = useState(id);
  const [hasMoved, setHasMoved] = useState(false);
  if (!hasMoved && id !== firstId) setHasMoved(true);
  return hasMoved ? meaning : undefined;
}
