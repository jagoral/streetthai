import { MS_PER_DAY } from "@streetthai/entitlements/client";
import * as z from "zod/mini";
import { paymentNoteKey } from "../lib/area.ts";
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

/** Keeps the last such payment of each account on this device, so that a lost tab does not lead to a second one. */
export interface PaymentNotes {
  /** The note of this account, or `null` without one that still counts at `now`. */
  read(learnerId: string, now: Date): PaymentNote | null;
  write(note: PaymentNote): void;
  clear(learnerId: string): void;
}

/**
 * How long a note counts. Paddle repeats a message that did not arrive for about two days, and after that a
 * note that nothing has answered must not stand in the way of a new Pass.
 */
export const PAYMENT_NOTE_MS = 3 * MS_PER_DAY;

/**
 * The storage is that of the device, because the area of the account can be deleted after a sign-out.
 * Without storage, as when the browser blocks it, nothing is remembered and a checkout works as before.
 */
export function createPaymentNotes(openStorage: () => SessionStorage): PaymentNotes {
  return {
    read(learnerId, now) {
      try {
        const note = noteSchema.safeParse(
          JSON.parse(openStorage().getItem(paymentNoteKey + learnerId) ?? "null"),
        );
        if (!note.success) return null;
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
    write({ learnerId, ...kept }) {
      try {
        openStorage().setItem(paymentNoteKey + learnerId, JSON.stringify(kept));
      } catch {
        return;
      }
    },
    clear(learnerId) {
      try {
        openStorage().removeItem(paymentNoteKey + learnerId);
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
  previousExpiresAt: z.nullable(z.iso.datetime()),
  notedAt: z.iso.datetime(),
  isPaid: z.boolean(),
});
