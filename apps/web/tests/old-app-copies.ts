import copies from "./old-app-copies.json" with { type: "json" };

/**
 * What the app of 2 January 2027 kept on the phone of an invented person, before there were talks (`84feb4f99`). Each
 * copy comes from that app itself, used by a script in a browser, and not from a hand that knows what it should hold.
 * Only the email and the token of the session were changed.
 */
export type OldAppPerson = keyof typeof copies;

/** Everything that the browser kept for the app. Each test gets its own. */
export function oldPhoneOf(person: OldAppPerson): Map<string, string> {
  return new Map(Object.entries<string>(copies[person].local));
}

export function savesOf(person: OldAppPerson): readonly string[] {
  return copies[person].saved;
}

/** What the phone last heard from the server about the Thailand Pass. */
export function accessOf(person: "pass" | "freeDays") {
  return copies[person].access;
}
