import { useState } from "react";
import { PlainSheet } from "./plain-sheet.tsx";

export interface WhereIsEverythingProps {
  /** How many phrases somebody has saved. */
  saved: number;
}

/** For somebody from the old app: where each of its parts is now. */
export function WhereIsEverything({ saved }: WhereIsEverythingProps) {
  const [isOpen, setIsOpen] = useState(false);
  const ones = saved === 1 ? "your saved one" : `your ${saved} saved ones`;
  const places = [
    { name: "Today", has: "Learn is here now: you talk, with your phrases." },
    { name: "My days", has: "New. What you did, in Thai." },
    {
      name: "Phrases",
      has: `All phrases, words and dishes, ${saved === 0 ? "" : `${ones}, `}and the checks of your topics.`,
    },
    { name: "Settings", has: "At the top of each place." },
  ];
  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="mt-1 inline-flex min-h-11 items-center text-ui-lead underline decoration-input underline-offset-5 touch-control"
      >
        Where is everything now?
      </button>
      <PlainSheet title="Where is everything now?" isOpen={isOpen} onOpenChange={setIsOpen}>
        <dl className="grid gap-3">
          {places.map(({ name, has }) => (
            <div key={name}>
              <dt className="text-ui-lead font-medium">{name}</dt>
              <dd className="text-ui-lead text-muted-foreground">{has}</dd>
            </div>
          ))}
        </dl>
      </PlainSheet>
    </>
  );
}
