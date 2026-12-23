import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { PhraseCardScreen } from "../features/phrases/phrase-card-screen.tsx";
import { usePhraseVoices } from "../features/phrases/phrase-voices.tsx";

export const Route = createFileRoute("/phrases/$id/")({ component: PhraseCardPage });

const phrase = getRouteApi("/phrases/$id");

function PhraseCardPage() {
  const card = phrase.useLoaderData();
  const { audio, slower } = Route.useRouteContext();
  const { voice, onVoiceChange } = usePhraseVoices();
  return (
    <PhraseCardScreen
      key={card.id}
      card={card}
      audio={audio}
      slower={slower}
      initialVoice={voice}
      onVoiceChange={onVoiceChange}
    />
  );
}
