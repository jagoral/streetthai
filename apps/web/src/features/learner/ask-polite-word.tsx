import { useLocation, useRouteContext } from "@tanstack/react-router";
import { useLate } from "../../lib/use-late.ts";
import { useLacksPoliteWord } from "./use-learner-voice.ts";

/**
 * Asks somebody who has never chosen a polite word, such as after a shared link, before they read or hear a line
 * of their own. Put it on every page with such a line. Its window loads only for them. Without it, as after the
 * signal is lost, the page stays as it is and the next one asks.
 */
export function AskPoliteWord() {
  const { audio, clock, content, db } = useRouteContext({ from: "__root__" });
  const lacksWord = useLacksPoliteWord(db);
  const place = useLocation({ select: ({ href }) => href });
  const Sheet = useLate(loadSheet, lacksWord, place);

  if (Sheet === undefined) return null;
  return (
    <Sheet
      open={lacksWord}
      audio={audio}
      clock={clock}
      content={content}
      onChoose={db.learner.chooseFirst}
    />
  );
}

const loadSheet = () =>
  import("./polite-question-sheet.tsx").then(({ PoliteQuestionSheet }) => PoliteQuestionSheet);
