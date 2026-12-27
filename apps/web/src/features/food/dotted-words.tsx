import type { ReactNode } from "react";

interface DottedWordsProps {
  readonly words: readonly string[];
  /** Stands before the first word, in the same row. */
  readonly start?: ReactNode;
}

/** Words side by side with a dot between two of them, but with no dot where a row begins or ends. */
export function DottedWords({ words, start }: DottedWordsProps) {
  return (
    <span className="block overflow-x-clip">
      <span className="-ml-[1.125em] flex flex-wrap">
        {words.map((word, index) => (
          <span key={word} className="relative max-w-full pl-[1.125em]">
            {index > 0 && (
              <span className="absolute left-0 w-[1.125em] text-center text-muted-foreground">
                {" · "}
              </span>
            )}
            {index === 0 && start}
            {word}
          </span>
        ))}
      </span>
    </span>
  );
}
