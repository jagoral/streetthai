import {
  PhraseCardScreen,
  type PhraseCardScreenProps,
} from "../src/features/phrases/phrase-card-screen.tsx";
import {
  PhraseVoicesProvider,
  usePhraseVoices,
  type PhraseVoicesProviderProps,
} from "../src/features/phrases/phrase-voices.tsx";

export type PhraseCardPageProps = Omit<PhraseCardScreenProps, "voices"> &
  Partial<Pick<PhraseVoicesProviderProps, "learnerVoice">>;

/** A Phrase Card on its own, with the voices that its route gives it. */
export function PhraseCardPage({ learnerVoice = "male", ...card }: PhraseCardPageProps) {
  return (
    <PhraseVoicesProvider learnerVoice={learnerVoice}>
      <CardWithVoices {...card} />
    </PhraseVoicesProvider>
  );
}

function CardWithVoices(card: Omit<PhraseCardScreenProps, "voices">) {
  return <PhraseCardScreen {...card} voices={usePhraseVoices()} />;
}
