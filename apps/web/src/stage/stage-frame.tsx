import type { ReactNode, Ref } from "react";
import { cn } from "../lib/utils.ts";
import type { StageWindow } from "./stage-window.ts";

export interface StageFrameProps {
  /** Top right. */
  controls?: ReactNode;
  /** Bottom left, and what stands beside it. It stays in sight while the rest scrolls. */
  foot?: ReactNode;
  /** Whether what scrolls fades out above the foot. */
  fades?: boolean;
  /** The element that scrolls. */
  scroller?: Ref<HTMLDivElement>;
  className?: string;
  children: ReactNode;
}

/** For a bar that stays while cards scroll under it. They stand out 16 px on both sides of the stage. */
export const coversCardsClassName =
  "bg-background after:absolute after:inset-y-0 after:-inset-x-4 after:-z-10 after:bg-background";

/** The three slots of a stage. They never move when another row opens. */
export function StageFrame({
  controls,
  foot,
  fades = false,
  scroller,
  className,
  children,
}: StageFrameProps) {
  return (
    <div
      ref={scroller}
      data-ride-scroller=""
      className={cn(
        "flex min-w-0 flex-1 flex-col overflow-y-auto px-10 pt-5 snug:px-14 grand:px-22",
        fades ? "scroll-pb-44" : "scroll-pb-36",
      )}
    >
      <div className="flex min-h-11 w-full max-w-[78.375rem] shrink-0 justify-end gap-2 self-start">
        <div className="-mr-3.5 flex flex-1 justify-end gap-1.5 snug:gap-2">{controls}</div>
      </div>
      <div className={cn("flex w-full max-w-310 flex-1 flex-col", className)}>{children}</div>
      {foot !== undefined && (
        <div
          data-slot="screen-footer"
          className={cn(
            coversCardsClassName,
            "sticky bottom-0 z-10 w-full max-w-310 shrink-0 pt-5.5 pb-9 snug:pt-7",
            fades &&
              "pt-2 before:pointer-events-none before:absolute before:-inset-x-4 before:bottom-full before:h-16 before:bg-linear-to-b before:from-transparent before:to-background snug:pt-2",
          )}
        >
          {foot}
        </div>
      )}
    </div>
  );
}

export interface StageHeadingProps {
  /** What the title means, under it. */
  detail?: string;
  /** A quiet line under `detail`, or more of them. */
  remark?: string;
  /** Who says it, or what it is. */
  label: ReactNode;
  note?: string | undefined;
  title: string;
  /** A row that belongs to one title. It keeps its space while another title shows. */
  row?: HeadingRow | undefined;
  /** What stands beside the title when both fit, whichever title shows. It takes no height there. */
  beside?: ReactNode;
}

export interface HeadingRow {
  /** The title that the row belongs to. */
  readonly of: string;
  /** Whether that title shows now. */
  readonly isShown: boolean;
  readonly content: ReactNode;
  /** Whether it stands beside the title when both fit, instead of under it. */
  readonly isBeside: boolean;
}

/** The label and the title over the large words. Its place depends on the window alone. */
export function StageHeading(props: StageHeadingProps) {
  const { label, note, title, detail, remark, row, beside } = props;
  const heading = <TitleBeside title={title} beside={beside} />;
  return (
    <div
      className={cn("flex shrink-0 flex-col gap-1", row?.isBeside === true ? "mb-3.25" : "mb-4.5")}
    >
      <p className="flex items-center gap-3.5 text-ui-sm text-muted-foreground grand:text-ui-md">
        <span className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">{label}</span>
        {note !== undefined && <span className="shrink-0">{note}</span>}
      </p>
      {row === undefined ? heading : <TitleWithRow title={title} row={row} heading={heading} />}
      {detail !== undefined && (
        <p className="text-ui-lead text-pretty wrap-anywhere grand:text-ui-lead-lg">{detail}</p>
      )}
      {remark !== undefined && (
        <p className="text-ui-md text-pretty whitespace-pre-line grand:text-ui-lead">{remark}</p>
      )}
    </div>
  );
}

/** The space over `StageHeading`, in frame px. */
export function headingTop({ height }: StageWindow): number {
  if (height < 700) return 10;
  if (height < 780) return 14;
  if (height <= 800) return 28;
  return height < 1000 ? 60 : 110;
}

/** The width that a stage beside a list has for its words, in frame px. */
export function stageWidth({ width }: StageWindow): number {
  const list = width < 1200 ? 280 : width < 1400 ? 322 : width < 1800 ? 336 : 384;
  const side = width < 1200 ? 40 : width < 1800 ? 56 : 88;
  return Math.min(widestStage, width - railWidth - list - 2 * side);
}

/** The largest words of a stage beside a list, in frame px, for `StageWords`. */
export function largestWords({ width, height }: StageWindow): LargestWords {
  return {
    largest: width < 1200 ? 60 : width < 1400 ? 72 : width < 1800 ? 84 : 112,
    largestInTwoRows: height <= 800 ? 46 : width < 1800 ? 60 : 88,
  };
}

export interface LargestWords {
  readonly largest: number;
  readonly largestInTwoRows: number;
}

interface TitleWithRowProps {
  title: string;
  row: HeadingRow;
  /** The title that shows while the row does not. */
  heading: ReactNode;
}

function TitleBeside({ title, beside }: Pick<StageHeadingProps, "title" | "beside">) {
  const heading = <h2 className={titleClassName}>{title}</h2>;
  if (beside === undefined || beside === false || beside === null) return heading;
  return (
    <div className="flex flex-wrap items-baseline gap-x-7">
      {heading}
      <div className="-my-2 max-w-full empty:hidden">{beside}</div>
    </div>
  );
}

/** The title that has the row decides how much space both take, also while another title shows. */
function TitleWithRow({ title, row, heading }: TitleWithRowProps) {
  const { isShown } = row;
  return (
    <div className="grid grid-cols-1">
      <div
        aria-hidden={isShown ? undefined : true}
        className={cn(
          "col-start-1 row-start-1 flex flex-wrap items-baseline gap-x-7",
          row.isBeside ? "gap-y-0" : "gap-y-1.5",
          !isShown && "invisible",
        )}
      >
        {isShown ? (
          <h2 className={titleClassName}>{title}</h2>
        ) : (
          <p className={titleClassName}>{row.of}</p>
        )}
        <div className={row.isBeside ? "mt-0.5 mb-0.75 max-w-full" : "-mt-0.25 mb-1.25 basis-full"}>
          {row.content}
        </div>
      </div>
      {!isShown && <div className="col-start-1 row-start-1">{heading}</div>}
    </div>
  );
}

const titleClassName = "text-ui-xl font-medium grand:text-ui-xl-wide";
const railWidth = 96;
const widestStage = 1240;
