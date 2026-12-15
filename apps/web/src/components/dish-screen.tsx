import type { Dish, Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Chevron } from "./chevron.tsx";
import { ToneSyllables } from "./tone-syllables.tsx";
import { VoiceChoice } from "./voice-choice.tsx";

export interface DishScreenProps {
  dish: Dish;
  initialVoice?: Voice;
}

/**
 * The core dish page, a pushed screen: the dish name, the polite word choice (kráp or kâ), and the
 * order to show the vendor as large Thai with its Sound Spelling. Each polite word shows its own
 * stored sentence; the page never splices a particle onto a shared stem.
 */
export function DishScreen({ dish, initialVoice = "male" }: DishScreenProps) {
  const [voice, setVoice] = useState<Voice>(initialVoice);
  const sentence = dish.sentences[voice];
  const particleLabels = {
    male: dish.sentences.male.particle,
    female: dish.sentences.female.particle,
  } satisfies Record<Voice, string>;

  return (
    <main
      data-slot="dish-page"
      className="flex min-h-dvh flex-col bg-background pt-[env(safe-area-inset-top,0px)] pr-[env(safe-area-inset-right,0px)] pb-[max(24px,env(safe-area-inset-bottom,0px))] pl-[env(safe-area-inset-left,0px)] text-foreground wrap-anywhere"
    >
      <header className="flex min-h-13 shrink-0 items-center pr-2 pl-1.5">
        <Link
          to="/food"
          className="flex min-h-11 items-center gap-0.5 rounded-full pr-2.5 pl-1 text-ui-md font-medium"
        >
          <Chevron direction="back" className="size-5.5 shrink-0" />
          Food
        </Link>
      </header>
      <div className="flex flex-col gap-6 px-4 pt-2">
        <h1 className="px-2 text-ui-lg font-medium">{dish.name}</h1>
        <div className="flex flex-col gap-3 px-2">
          <div className="flex flex-col gap-0.5">
            <p className="text-ui-md font-medium">Your polite word</p>
            <p className="text-ui-sm text-muted-foreground">The word you end with.</p>
          </div>
          <VoiceChoice
            voice={voice}
            onVoiceChange={setVoice}
            label="Your polite word"
            optionLabels={particleLabels}
            fullWidth
          />
        </div>
        <section
          aria-labelledby="show-the-vendor"
          className="flex flex-col gap-4 rounded-4xl bg-card px-5 pt-5 pb-6 text-card-foreground"
        >
          <h2 id="show-the-vendor" className="text-ui-sm font-medium text-muted-foreground">
            Show this to the vendor
          </h2>
          <p lang="th" className="font-thai text-thai-xl">
            {sentence.thai}
          </p>
          <ToneSyllables syllables={sentence.syllables} size="md" />
        </section>
      </div>
    </main>
  );
}
