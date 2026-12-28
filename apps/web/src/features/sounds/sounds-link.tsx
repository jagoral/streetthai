import { Link, useRouteContext } from "@tanstack/react-router";
import type { MouseEventHandler, ReactNode, Ref } from "react";
import { createFocusReturn, useOpener, type Opener } from "../../lib/focus-return.ts";

/** What every way in to the Sound Spelling intro is called. */
export const soundsTitle = "How to read the sounds";

/** What a link to the intro says right beside the tone strokes of a line. */
export const strokesTitle = "What the lines and colours mean";

export interface SoundsLinkProps {
  /** Names the link, so that it takes the focus back when the intro closes. */
  name: string;
  /** What a screen reader says, when the words on the link do not say where it leads. */
  label?: string;
  /** Whether the first screen offers a way straight to the vowel letters that English does not have. */
  offersLetters?: boolean;
  className: string;
  children: ReactNode;
}

/** A way in to the Sound Spelling intro. It shows nothing while a clip of the intro is missing. */
export function SoundsLink({ name, label, offersLetters, className, children }: SoundsLinkProps) {
  const opener = useSoundsOpener(name);
  return (
    opener && (
      <OpensSounds
        {...opener}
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
