import type { Minutes } from "@streetthai/talk";
import { cn } from "../../lib/utils.ts";
import { answerEdge } from "../daily-talk/talk-classes.ts";

export interface LengthChoiceProps {
  chosen: Minutes;
  onChoose: (minutes: Minutes) => void;
}

/** One talk in three lengths. It only chooses: the large button under it starts the talk. */
export function LengthChoice({ chosen, onChoose }: LengthChoiceProps) {
  return (
    <fieldset data-slot="talk-length" className="min-w-0">
      <legend className="mb-2 text-ui-md text-muted-foreground">How long do you have?</legend>
      <div className={cn(answerEdge, rowOfLengths)}>
        {lengths.map((minutes) => (
          <label
            key={minutes}
            className="relative flex min-h-11 items-center justify-center rounded-[1.25rem] px-1 text-center text-ui-md font-medium touch-control has-checked:bg-secondary has-checked:shadow-[inset_0_0_0_2px_var(--primary)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
          >
            <input
              type="radio"
              name="talk-length"
              checked={minutes === chosen}
              onChange={() => onChoose(minutes)}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
            {minutes === 1 ? "1 minute" : `${minutes} minutes`}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Keeps the place while the phone reads which length was chosen last. */
export function LengthsToCome() {
  return (
    <div aria-hidden="true" className="hidden group-data-[waits~=asks]/today:block">
      <span className="mb-2 flex h-6 items-center">
        <span className="h-3.5 w-1/2 rounded-full bg-foreground/12" />
      </span>
      <span className={cn(answerEdge, "block min-h-13 rounded-3xl bg-card")} />
    </div>
  );
}

const lengths: readonly Minutes[] = [1, 3, 6];

const rowOfLengths =
  "grid grid-cols-[repeat(auto-fit,minmax(min(100%,5.25rem),1fr))] gap-1 rounded-3xl bg-card p-1 text-card-foreground";
