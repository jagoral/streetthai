const press =
  "touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100";

/** A white button or link on the ground. Its edge stands out from it by 3 to 1. */
export const daysLinkClassName = `inline-flex items-center justify-center bg-card font-medium text-card-foreground shadow-[inset_0_0_0_1px_var(--input)] ${press} forced-colors:border`;

/** The two buttons under a day on the list: the dark one, and the white one beside it. */
export const mainPairClassName = `inline-flex min-h-13 items-center justify-center rounded-[26px] bg-primary px-6 py-1.5 text-center text-ui-lead font-medium text-primary-foreground ${press}`;
export const otherPairClassName = `${daysLinkClassName} min-h-13 gap-2 rounded-[26px] py-1.5 pr-5.5 pl-4.5 text-ui-lead`;

/** A round button on a picture. */
export const knobClassName = `flex size-11 items-center justify-center rounded-full bg-card text-card-foreground shadow-[0_1px_8px_#112d4e1f] dark:shadow-none ${press} forced-colors:border`;

/** The words of a day, as large as the question of a talk. */
export const answerClassName =
  "text-[1.875rem]/[1.2] font-medium tracking-[-0.022em] text-balance outline-none compact:text-[1.625rem]/[1.2]";
