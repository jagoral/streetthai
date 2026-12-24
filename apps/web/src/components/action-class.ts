/** The classes of the main button at the bottom of a phone screen, without its colours. */
export const actionClassName =
  "flex min-h-15 w-full items-center justify-center rounded-4xl px-5 py-2 text-center text-ui-lead font-medium touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100";

/** The classes of a round icon button without a fill, such as Back, More and Close on a phone. */
export const iconButtonClassName =
  "flex size-11 shrink-0 items-center justify-center rounded-full touch-control transition-[scale,background-color] duration-120 ease-settle active:scale-96 active:bg-muted motion-reduce:active:scale-100";

/** The press of a text button or a link in a sentence on a phone, which has no shape to shrink. */
export const textPressClassName =
  "transition-opacity duration-120 ease-settle max-lg:active:opacity-60";
