/** A value that one choice replaces, such as the polite word, as the account holds it. */
export interface Choice<Value> {
  readonly value: Value;
  /** Counted up by the server with each change that it takes. */
  readonly version: number;
  /** The area of the browser that made the change, and its number there. */
  readonly area: string;
  readonly number: number;
}

/** A change that a device sends. */
export interface ChoiceChange<Value> {
  readonly value: Value;
  /** The version that the device knew when the Learner chose, or 0. */
  readonly basedOn: number;
  readonly area: string;
  readonly number: number;
}

/**
 * What the account holds after a change. When both sides changed, the account wins, so at sign-in its word stands
 * and not the one of a guest. A change by the area that made the last one is never a conflict, also when that
 * area never got the answer. The same change again alters nothing.
 */
export function decideChoice<Value>(
  held: Choice<Value> | undefined,
  { value, basedOn, area, number }: ChoiceChange<Value>,
): Choice<Value> {
  if (held === undefined) return { value, version: 1, area, number };
  const isRepeated = held.area === area && held.number === number && held.value === value;
  if (isRepeated) return held;
  const isNext = basedOn === held.version || (held.area === area && number > held.number);
  return isNext ? { value, version: held.version + 1, area, number } : held;
}
