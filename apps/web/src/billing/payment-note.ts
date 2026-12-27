import { MS_PER_DAY } from "@streetthai/entitlements/client";
import * as z from "zod/mini";
import type { SessionStorage } from "./session-store.ts";

/** A payment that may have gone through although the server has not told of a Pass yet. */
export interface PaymentNote {
  readonly learnerId: string;
  /** The end of the paid access before the payment, or `null` without one. */
  readonly previousExpiresAt: Date | null;
  readonly notedAt: Date;
  /** Whether Paddle said that it is paid. Otherwise it was only started. */
  readonly isPaid: boolean;
}

/** Keeps the last such payment on this device, so that a lost tab does not lead to a second one. */
export interface PaymentNotes {
  /** The note of this account, or `null` without one that still counts at `now`. */
  read(learnerId: string, now: Date): PaymentNote | null;
  write(note: PaymentNote): void;
  clear(): void;
}

const paymentNoteKey = "streetthai.payment.v1";

/**
 * How long a note counts. Paddle repeats a message that did not arrive for about two days, and after that a
 * note that nothing has answered must not stand in the way of a new Pass.
 */
export const PAYMENT_NOTE_MS = 3 * MS_PER_DAY;

/** Without storage, as when the browser blocks it, nothing is remembered and a checkout works as before. */
export function createPaymentNotes(openStorage: () => SessionStorage): PaymentNotes {
  return {
    read(learnerId, now) {
      try {
        const note = noteSchema.safeParse(
          JSON.parse(openStorage().getItem(paymentNoteKey) ?? "null"),
        );
        if (!note.success || note.data.learnerId !== learnerId) return null;
        const { previousExpiresAt, notedAt, isPaid } = note.data;
        const age = Math.abs(now.getTime() - new Date(notedAt).getTime());
        if (age > PAYMENT_NOTE_MS) return null;
        return {
          learnerId,
          previousExpiresAt: previousExpiresAt === null ? null : new Date(previousExpiresAt),
          notedAt: new Date(notedAt),
          isPaid,
        };
      } catch {
        return null;
      }
    },
    write(note) {
      try {
        openStorage().setItem(paymentNoteKey, JSON.stringify(note));
      } catch {
        return;
      }
    },
    clear() {
      try {
        openStorage().removeItem(paymentNoteKey);
      } catch {
        return;
      }
    },
  };
}

/** Whether the server's answer already holds the days of the noted payment. */
export function hasArrived({ previousExpiresAt }: PaymentNote, expiresAt: Date | null): boolean {
  if (expiresAt === null) return false;
  return previousExpiresAt === null || expiresAt.getTime() > previousExpiresAt.getTime();
}

const noteSchema = z.object({
  learnerId: z.string(),
  previousExpiresAt: z.nullable(z.iso.datetime()),
  notedAt: z.iso.datetime(),
  isPaid: z.boolean(),
});
