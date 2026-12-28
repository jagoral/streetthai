/** Somebody said no, after another tab had said yes to the same question. Then the phrases are in the account already. */
export class AnsweredElsewhereError extends Error {
  override readonly name = "AnsweredElsewhereError";
}

/** Another tab has learned something since the question came. Nothing was done, and the whole list must be shown first. */
export class MoreLearnedError extends Error {
  override readonly name = "MoreLearnedError";
}
