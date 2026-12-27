import { expect, test } from "vitest";
import {
  createPaymentNotes,
  hasArrived,
  PAYMENT_NOTE_MS,
  type PaymentNote,
} from "../src/billing/payment-note.ts";
import { mapStorage } from "./map-storage.ts";

const paidAt = new Date("2026-01-26T00:00:00.000Z");
const later = (ms: number) => new Date(paidAt.getTime() + ms);
const note: PaymentNote = {
  learnerId: "ann",
  previousExpiresAt: later(1000),
  notedAt: paidAt,
  isPaid: true,
};

test("a note stays for its account after the tab is gone, until it is cleared", () => {
  const local = new Map<string, string>();
  createPaymentNotes(() => mapStorage(local)).write(note);
  const notes = createPaymentNotes(() => mapStorage(local));
  expect(notes.read("ann", paidAt)).toEqual(note);
  expect(notes.read("ben", paidAt)).toBeNull();
  notes.clear();
  expect(notes.read("ann", paidAt)).toBeNull();
});

test("a note counts for three days, also when the clock was wrong", () => {
  const storage = mapStorage(new Map());
  const notes = createPaymentNotes(() => storage);
  notes.write(note);
  expect(notes.read("ann", later(PAYMENT_NOTE_MS))).toEqual(note);
  expect(notes.read("ann", later(PAYMENT_NOTE_MS + 1))).toBeNull();
  expect(notes.read("ann", later(-PAYMENT_NOTE_MS - 1))).toBeNull();
});

test.each(["", "{", "null", '{"learnerId":"ann"}'])("%j in the storage is no note", (kept) => {
  const local = new Map([["streetthai.payment.v1", kept]]);
  expect(createPaymentNotes(() => mapStorage(local)).read("ann", paidAt)).toBeNull();
});

test("a browser that blocks storage keeps no note, and nothing throws", () => {
  const notes = createPaymentNotes(() => {
    throw new Error("blocked");
  });
  notes.write(note);
  notes.clear();
  expect(notes.read("ann", paidAt)).toBeNull();
});

test("a payment has arrived once the access ends later than before it", () => {
  expect(hasArrived(note, null)).toBe(false);
  expect(hasArrived(note, later(1000))).toBe(false);
  expect(hasArrived(note, later(1001))).toBe(true);
  const first = { ...note, previousExpiresAt: null };
  expect(hasArrived(first, null)).toBe(false);
  expect(hasArrived(first, later(1))).toBe(true);
});
