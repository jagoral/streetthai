import { useRouteContext } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useLacksPoliteWord } from "./use-learner-voice.ts";

type QuestionSheet = typeof import("./polite-question-sheet.tsx").PoliteQuestionSheet;

/**
 * Asks somebody who has never chosen a polite word, such as after a shared link, before they read or hear a line
 * of their own. Put it on every page with such a line. Its window loads only for them. Without it, as after the
 * signal is lost, the page stays as it is and the next one asks.
 */
export function AskPoliteWord() {
  const { audio, content, db } = useRouteContext({ from: "__root__" });
  const lacksWord = useLacksPoliteWord(db);
  const [Sheet, setSheet] = useState<QuestionSheet | undefined>(undefined);

  useEffect(() => {
    if (!lacksWord) return;
    let isCurrent = true;
    void import("./polite-question-sheet.tsx").then(
      ({ PoliteQuestionSheet }) => {
        if (isCurrent) setSheet(() => PoliteQuestionSheet);
      },
      () => {},
    );
    return () => {
      isCurrent = false;
    };
  }, [lacksWord]);

  if (Sheet === undefined) return null;
  return (
    <Sheet open={lacksWord} audio={audio} content={content} onChoose={db.learner.chooseFirst} />
  );
}
