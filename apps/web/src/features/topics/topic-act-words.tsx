import type { TopicAct } from "./topic-act.ts";

export interface TopicActWordsProps {
  act: TopicAct;
}

/** The words on the button of an open Topic. On a begun Topic the phrase that comes next stands under them. */
export function TopicActWords({ act: { text, next } }: TopicActWordsProps) {
  if (next === undefined) return text;
  return (
    <span className="flex min-w-0 flex-col items-center text-center">
      <span className="leading-6">{text}</span>
      <span data-slot="topic-act-next" className="text-ui-sm leading-4.5 font-normal text-balance">
        {next}
      </span>
    </span>
  );
}
