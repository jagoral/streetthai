import { Link, type LinkProps } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import { KeyCaption } from "../../components/key-caption.tsx";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { ignoreHeldKey } from "../../stage/stage-keys.ts";
import { Tick } from "../steps/step-player.tsx";

export interface OnwardKeyProps {
  /** Where it leads: the next phrase, or the list when this phrase ends it. */
  way: LinkProps;
  /** Whether the list ends here, so that it is called Done. */
  isEnd: boolean;
  /** What it is called and what stands under it, where it leads to something else than a phrase or the list. */
  other?: { readonly name: string; readonly caption: string } | undefined;
  /** Takes the way itself. Without it the link opens the address. */
  onGo?: (() => void) | undefined;
  /** Hears a tap that opens the address of the link. */
  onDone?: (() => void) | undefined;
}

/**
 * The white key right of Play, which always goes on: to the next phrase, or back to the list as Done. It is
 * a link, so it already works while the app is loading. Its name says where it leads and never changes from
 * phrase to phrase.
 */
export function OnwardKey({ way, isEnd, other, onGo, onDone }: OnwardKeyProps) {
  const usual = isEnd ? "Done" : "Next phrase";
  const { name, caption } = other ?? { name: usual, caption: usual };
  return (
    <div className="relative flex w-fit min-w-12 justify-center justify-self-end">
      <Link
        {...way}
        replace={!isEnd}
        aria-label={name}
        data-practice=""
        draggable={false}
        onKeyDown={ignoreHeldKey}
        onClick={(event) => {
          if (!isPlainClick(event)) return;
          if (onGo === undefined) {
            onDone?.();
            return;
          }
          event.preventDefault();
          onGo();
        }}
        className="flex size-11 touch-control items-center justify-center rounded-full bg-card transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 @min-[320px]:size-15 forced-colors:outline-1 forced-colors:outline-solid forced-colors:focus-visible:outline-3"
      >
        {isEnd ? <Tick className="size-6" /> : <Chevron direction="forward" className="size-5.5" />}
      </Link>
      <KeyCaption>{caption}</KeyCaption>
    </div>
  );
}
