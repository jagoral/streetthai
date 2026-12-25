import type { ListAccess } from "../../billing/last-access.ts";

/** What the screens call the exercise. */
export const pricesTitle = "Listen to prices";

/** The Topic and the Word Set that lead to the exercise. */
export const pricesTopic = "shopping";
export const pricesSet = "numbers";

/** The id of its picture. */
export const pricesPicture = "prices-by-ear";

/** What a screen reader says for each way to it. */
export function pricesLabel(access: ListAccess | undefined): string {
  return `${pricesTitle}. ${pricesDetail(access)}`;
}

/** Its second line. "Free" goes once the app knows that the Learner has the Thailand Pass. */
export function pricesDetail(access: ListAccess | undefined): string {
  const task = "Pick the price you hear";
  return access?.hasPaidAccess === true ? task : `Free. ${task}`;
}
