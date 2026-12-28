import { phraseLineSchema, type TopicPhrase, type Voice } from "@streetthai/content";
import { designTokensCss } from "@streetthai/ui";
import { useState, type ReactNode } from "react";
import { beforeAll, onTestFinished } from "vitest";
import type { LandingContent } from "../src/features/landing/landing-content.ts";
import { ChoicePage } from "../src/features/landing/choice-page.tsx";
import { LandingPage, type LandingPageProps } from "../src/features/landing/landing-page.tsx";
import globalCss from "../src/styles.css?inline";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { frozenPack } from "./frozen-pack.ts";
import { mountRoutes } from "./router-harness.tsx";
import { loadFonts } from "./screen-checks.ts";

export function useLandingStyles(): void {
  beforeAll(async () => {
    const style = document.createElement("style");
    style.textContent = `${designTokensCss}${globalCss}`;
    document.head.append(style);
    await loadFonts();
  });
}

/** The landing page, whose Start is counted. */
export function mountLanding(props: Partial<LandingPageProps> = {}) {
  const started: number[] = [];
  mount(() => <LandingPage content={landingContent} onStart={() => started.push(1)} {...props} />);
  return { started };
}

/** The choice of the polite word, which writes down what was chosen and with which word it went on. */
export function mountChoice(first?: Voice) {
  const audio = new FakeAudioPlayer();
  const chosen: Voice[] = [];
  const wentOn: Voice[] = [];
  function Page() {
    const [voice, setVoice] = useState(first);
    return (
      <ChoicePage
        phrase={explained}
        voice={voice}
        audio={audio}
        onChoose={(next) => {
          chosen.push(next);
          setVoice(next);
        }}
        onGoOn={(next) => wentOn.push(next)}
      />
    );
  }
  mount(Page);
  return { audio, chosen, wentOn };
}

/** Only the page that was mounted last stands in the document. */
function mount(component: () => ReactNode): void {
  unmountLast?.();
  const { unmount } = mountRoutes({ initialPath: "/", routes: [{ path: "/", component }] });
  unmountLast = unmount;
  onTestFinished(() => {
    unmount();
    unmountLast = undefined;
  });
}

let unmountLast: (() => void) | undefined;

const phrase = frozenPack.phrases.find(({ id }) => id === "not-spicy");
if (phrase === undefined) throw new Error("the frozen pack has no first phrase");

export const landingContent: LandingContent = { phrase, freePhrases: 15, hasConversation: true };

/** The first phrase with the meanings of its words, which the frozen pack does not have. */
export const explained: TopicPhrase = {
  ...phrase,
  lines: {
    male: phraseLineSchema.parse({ ...phrase.lines.male, wordMeanings: ["not", "spicy"] }),
    female: phraseLineSchema.parse({ ...phrase.lines.female, wordMeanings: ["not", "spicy"] }),
  },
};
