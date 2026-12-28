/** Somebody said no, after another tab had said yes to the same question. Then the phrases are in the account already. */
export class AnsweredElsewhereError extends Error {
  override readonly name = "AnsweredElsewhereError";
}
