import { Link, useRouteContext } from "@tanstack/react-router";
import type { MouseEventHandler, ReactNode, Ref } from "react";
import { createFocusReturn, useOpener, type Opener } from "../../lib/focus-return.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { vowelHelp } from "./vowel-help.ts";

/** What every way in to the Sound Spelling intro is called. */
export const soundsTitle = "How to read the sounds";

/** What a link to the intro says right beside the tone strokes of a line. */
export const strokesTitle = "What the lines and colours mean";

/** The vowel letters that the intro explains, beside its name, where the Learner first meets them. */
export function NewLetters() {
  return (
    <span aria-hidden="true" className="font-sound font-semibold [word-spacing:0.15em]">
      {Object.keys(vowelHelp).join(" ")}
    </span>
  );
}

export interface SoundsLinkProps {
  /** Names the link, so that it takes the focus back when the intro closes. */
  name: string;
  /** What a screen reader says, when the words on the link do not say where it leads. */
  label?: string;
  /** Whether the first screen offers a way straight to the vowel letters that English does not have. */
  offersLetters?: boolean;
  /** Hears a tap that opens the intro here. */
  onOpen?: (() => void) | undefined;
  className: string;
  children: ReactNode;
}

/** A way in to the Sound Spelling intro. It shows nothing while a clip of the intro is missing. */
export function SoundsLink({
  name,
  label,
  offersLetters,
  onOpen,
  className,
  children,
}: SoundsLinkProps) {
  const opener = useSoundsOpener(name);
  return (
    opener && (
      <OpensSounds
        {...opener}
        onClick={(event) => {
          opener.onClick(event);
          if (isPlainClick(event)) onOpen?.();
        }}
        {...(label === undefined ? {} : { label })}
        {...(offersLetters === undefined ? {} : { offersLetters })}
        className={className}
        children={children}
      />
    )
  );
}

export interface OpensSoundsProps {
  ref?: Ref<HTMLAnchorElement>;
  onClick: MouseEventHandler;
  label?: string;
  offersLetters?: boolean;
  className: string;
  children: ReactNode;
}

/** The link itself, for a control that gives the focus to something else on the way back. */
export function OpensSounds({
  ref,
  onClick,
  label,
  offersLetters = false,
  className,
  children,
}: OpensSoundsProps) {
  return (
    <Link
      ref={ref}
      to="/sounds"
      {...(offersLetters && { state: { offersLetters } })}
      onClick={onClick}
      aria-label={label}
      className={className}
    >
      {children}
    </Link>
  );
}

/** What a control needs to open the intro and take the focus back. `undefined` while there is no intro. */
export function useSoundsOpener(name: string): Opener | undefined {
  const { content, focusReturn = noReturn } = useRouteContext({ strict: false });
  const opener = useOpener(focusReturn, name);
  return content?.hasSoundIntro === true ? opener : undefined;
}

const noReturn = createFocusReturn();
