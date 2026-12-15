export type WideEventValue =
  | string
  | number
  | boolean
  | null
  | readonly WideEventValue[]
  | { readonly [key: string]: WideEventValue };

export interface WideEventFields {
  readonly [key: string]: WideEventValue;
}

/**
 * One structured event for one run of one operation. Helpers `set` fields as soon as they are
 * known; the operation's owner calls `emit` exactly once, in a `finally` block.
 */
export interface WideEvent {
  set(key: string, value: WideEventValue): void;
  set(fields: WideEventFields): void;
  setError(error: unknown): void;
  emit(): void;
}

export interface WideEventLogger {
  startEvent(op: string): WideEvent;
}

export interface WideEventLoggerOptions {
  now: () => Date;
  write: (line: string) => void;
}

/**
 * Builds the wide event logger. Each emitted event is one JSON line handed to `write`, carrying
 * `op`, `startedAt`, every field set on it, any error fields, and `durationMs` from `now`.
 */
export function createWideEventLogger({ now, write }: WideEventLoggerOptions): WideEventLogger {
  return {
    startEvent(op) {
      const startedAt = now();
      const fields = new Map<string, WideEventValue>([
        ["op", op],
        ["startedAt", startedAt.toISOString()],
      ]);
      let emitted = false;

      const set: WideEvent["set"] = (
        keyOrFields: string | WideEventFields,
        value?: WideEventValue,
      ) => {
        if (typeof keyOrFields === "string") {
          if (value !== undefined) fields.set(keyOrFields, value);
          return;
        }
        for (const [key, entry] of Object.entries(keyOrFields)) fields.set(key, entry);
      };

      return {
        set,
        setError(error) {
          set(describeError(error));
        },
        emit() {
          if (emitted) return;
          emitted = true;
          fields.set("durationMs", now().getTime() - startedAt.getTime());
          write(JSON.stringify(Object.fromEntries(fields)));
        },
      };
    },
  };
}

function describeError(error: unknown): WideEventFields {
  if (!(error instanceof Error)) return { error: true, errorName: typeof error };
  const fields: Record<string, WideEventValue> = {
    error: true,
    errorName: error.name,
    errorMessage: error.message,
  };
  if ("code" in error && typeof error.code === "string") fields["errorCode"] = error.code;
  if (error.cause instanceof Error) {
    fields["causeName"] = error.cause.name;
    fields["causeMessage"] = error.cause.message;
  }
  return fields;
}
