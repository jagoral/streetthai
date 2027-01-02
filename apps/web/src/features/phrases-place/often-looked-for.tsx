import { oftenLookedFor } from "./find-in-place.ts";

export interface OftenLookedForProps {
  /** Hears the word, and whether a key picked it. */
  onPick: (word: string, isByKey: boolean) => void;
}

/** What stands under the field before the second letter: words that find something, and what the field understands. */
export function OftenLookedFor({ onPick }: OftenLookedForProps) {
  return (
    <section aria-label="People often look for">
      <h2 className="pt-5 pb-2.5 text-ui-sm font-medium text-muted-foreground">
        People often look for
      </h2>
      <ul className="flex flex-wrap gap-2">
        {oftenLookedFor.map((word) => (
          <li key={word}>
            <button
              type="button"
              onClick={({ detail }) => onPick(word, detail === 0)}
              className="min-h-11 rounded-full bg-card px-4 py-1.5 text-ui-note font-medium text-card-foreground inset-ring inset-ring-input touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100"
            >
              {word}
            </button>
          </li>
        ))}
      </ul>
      <p className="pt-5.5 text-ui-note text-balance text-muted-foreground">
        In English. Thai in Latin letters works too, such as “aroy”.
      </p>
    </section>
  );
}
