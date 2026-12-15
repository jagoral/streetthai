import { Chevron } from "./chevron.tsx";

export interface ListRowContentProps {
  title: string;
  detail?: string;
}

/** The classes of a soft list row link that opens a screen. */
export const listRowClassName =
  "flex min-h-11 items-center gap-3 rounded-3xl bg-card py-3.5 pr-3 pl-4 wrap-anywhere text-card-foreground";

/**
 * The inside of a soft list row link: the title, an optional quiet Sound Spelling detail line that
 * screen readers skip, and a forward chevron.
 */
export function ListRowContent({ title, detail }: ListRowContentProps) {
  return (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-ui-md font-medium">{title}</span>
        {detail !== undefined && (
          <span aria-hidden="true" className="font-sound text-ui-sm text-muted-foreground">
            {detail}
          </span>
        )}
      </span>
      <Chevron direction="forward" className="size-4.5 shrink-0" />
    </>
  );
}
