import { isConfirmed } from "@streetthai/progress";
import {
  areaKey,
  keysOf,
  ofOwner,
  onlyOwnerKey,
  guestsFirstKey,
  ownerKey,
  removedKey,
  toPartKey,
  type AreaStorage,
} from "../lib/area.ts";
import { beforeLearning } from "../lib/area-owners.ts";
import type { InTurn } from "../lib/in-turn.ts";
import { copyDays, hasDaysIn, hasNewDaysIn } from "./days-of-areas.ts";
import { inArea } from "./delete-old-areas.ts";
import { beginArea, fillArea, type NewAreaOptions } from "./new-area.ts";
import { newSince, shareOfOthers } from "./new-since.ts";
import { giveUp } from "./own-progress.ts";

export interface PartOptions extends NewAreaOptions {
  /** The turns of signing in and signing out. It must reject where there are none. */
  readonly inAreaTurn: InTurn;
}

/**
 * Looks into each area of an account that somebody left while the app did not know who had learned there last. What is
 * new since it knew goes into an area of nobody, so that whoever learned it is asked at their own sign-in. What the
 * owner had learned stays theirs, and nobody else is asked about it. So does an area without a record, or
 * with one that misses something: nobody can tell there who learned what, so only its owner is asked. An area that cannot be read now waits for the next
 * time. The step is `Part` of `specs/tla/AccountAreas.tla`.
 */
export async function partLeftAreas(options: PartOptions): Promise<void> {
  const { openAll, inAreaTurn } = options;
  for (const prefix of areasToPart(openAll())) {
    await inAreaTurn(async () => {
      if (areasToPart(openAll()).includes(prefix)) await part(options, prefix);
    }).catch(() => undefined);
  }
}

function areasToPart(all: AreaStorage): readonly string[] {
  return keysOf(all)
    .filter((key) => key.endsWith(toPartKey))
    .map((key) => key.slice(0, -toPartKey.length))
    .filter((prefix) => (all.getItem(areaKey) ?? "") !== prefix)
    .filter((prefix) => all.getItem(prefix + ownerKey) !== null)
    .filter((prefix) => all.getItem(prefix + removedKey) === null);
}

/** The mark goes before anybody can be asked. A stop after that leads to a question for the owner, and to no loss. */
async function part(options: PartOptions, prefix: string): Promise<void> {
  const all = options.openAll();
  if (all.getItem(prefix + onlyOwnerKey) !== null) {
    all.removeItem(prefix + toPartKey);
    return;
  }
  const owner = all.getItem(prefix + ownerKey) ?? "";
  if (all.getItem(prefix + toPartKey) === ofOwner) {
    await inArea(options, prefix, (area) => area.note());
    all.removeItem(prefix + toPartKey);
    return;
  }
  const { kept, now } = await inArea(options, prefix, (area) => area.look());
  const isNothingNew =
    kept !== undefined &&
    newSince(kept.entries, now.entries) === undefined &&
    !hasNewDaysIn(all, prefix);
  if (kept === undefined || isNothingNew) {
    all.removeItem(prefix + toPartKey);
    if (kept === undefined && all.getItem(prefix + guestsFirstKey) !== null) {
      all.removeItem(prefix + guestsFirstKey);
      all.removeItem(prefix + ownerKey);
    }
    return;
  }
  const share = shareOfOthers(kept.entries, now.entries);
  let ofNobody: string | undefined;
  if (share.size > 0 || hasNewDaysIn(all, prefix)) {
    ofNobody = beginArea(options, owner);
    copyDays(all, prefix, ofNobody, "new");
    await fillArea(options, ofNobody, share);
  }
  let ofTheOwner: string | undefined;
  if (!isConfirmed(kept) || hasDaysIn(all, prefix)) {
    ofTheOwner = beginArea(options, owner);
    for (const name of beforeLearning) {
      const value = all.getItem(prefix + name);
      if (value !== null) all.setItem(ofTheOwner + name, value);
    }
    copyDays(all, prefix, ofTheOwner, "noted");
    await fillArea(options, ofTheOwner, kept.entries);
  }
  all.removeItem(prefix + toPartKey);
  if (ofNobody !== undefined)
    for (const mark of [ownerKey, removedKey]) all.removeItem(ofNobody + mark);
  if (ofTheOwner !== undefined) all.removeItem(ofTheOwner + removedKey);
  giveUp(all, prefix, now, owner);
  all.removeItem(prefix + ownerKey);
}
