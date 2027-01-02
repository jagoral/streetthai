import type { ErrandCard as Errand } from "@streetthai/talk";
import { LineRow } from "../lines/line-row.tsx";
import { useRowLines } from "../lines/use-row-lines.ts";

/** A line that the Learner has said already, for their real life tomorrow: they hear it, or show it. */
export function ErrandCard({ line: id, words }: Errand) {
  const line = useRowLines([id]).lineOf(id);
  return (
    <div data-slot="errand" className="rounded-3xl bg-card px-4 pt-3 pb-1 text-card-foreground">
      <p className="text-ui-note text-muted-foreground">{words}</p>
      {line !== undefined && (
        <ul>
          <LineRow line={line} from="Today" hasPage={false} />
        </ul>
      )}
    </div>
  );
}
