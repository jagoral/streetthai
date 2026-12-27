import {
  conversationCountries,
  conversationPhrases,
  currentPhraseId,
  moreConversationCountries,
} from "@streetthai/content";
import {
  byLastOpening,
  countMetDays,
  daysBefore,
  isAcceptedDay,
  type DeviceFact,
  type DeviceRecord,
  type HeldEntry,
  type PhraseMarks,
} from "@streetthai/progress";
import type { SettingStorage } from "../audio/click-sounds-setting.ts";
import { politeWordKey } from "../db/learner-voice-store.ts";
import { talkedKey } from "../features/conversation/conversation-store.ts";
import { parseMetDays } from "../features/old-lines/met-days.parse.ts";
import { metDaysKey, type MetDays, type MetRecord } from "../features/old-lines/met-days.ts";
import { soundsMarkKey } from "../features/sounds/sounds-mark.ts";
import { parsePlaces } from "../features/topics/places.parse.ts";
import { noPlaces, placesKey, type Places } from "../features/topics/places.ts";

/**
 * What the stores of an area hold, as facts for its record. Everything that says something about the person stays
 * out: see `mayTravel`. A store that is missing or cannot be read says nothing, so it removes nothing.
 */
export function readFacts(
  storage: Pick<SettingStorage, "getItem">,
  record: DeviceRecord,
  today: string,
): readonly DeviceFact[] {
  const places = parsePlaces(storage.getItem(placesKey));
  const days = parseMetDays(storage.getItem(metDaysKey));
  const heard = new Set(places === undefined ? [] : heardIn(places));
  const mayGo = (id: string) => mayTravel(id, heard);
  return [
    ...phraseFacts(places ?? noPlaces, days, record, today),
    ...(days === undefined ? [] : dayFacts(days, record, mayGo, today)),
    ...(storage.getItem(soundsMarkKey) === null ? [] : [markOf("sounds")]),
    ...((storage.getItem(talkedKey) ?? "") === "" ? [] : [markOf("conversation")]),
    ...politeWordFact(storage.getItem(politeWordKey)),
  ];
}

/**
 * Writes what the record knows into the stores. Call it right after the facts were read and noted, without a
 * pause, so that no tap comes in between, and before the record itself is written: after a crash in between, the
 * stores only hold something that the record will note again.
 */
export function writeStores(storage: SettingStorage, record: DeviceRecord, today: string): void {
  const before = {
    places: storage.getItem(placesKey),
    days: storage.getItem(metDaysKey),
    word: storage.getItem(politeWordKey),
  };
  const places = placesWith(parsePlaces(before.places) ?? noPlaces, record);
  put(storage, placesKey, before.places, hasPlaces(places) ? places : undefined);
  const days = daysWith(parseMetDays(before.days), record, today);
  put(storage, metDaysKey, before.days, days && { ...days, lines: [...days.lines] });
  if (record.entries.has("mark:sounds") && storage.getItem(soundsMarkKey) === null) {
    storage.setItem(soundsMarkKey, "done");
  }
  if (record.entries.has("mark:conversation") && (storage.getItem(talkedKey) ?? "") === "") {
    storage.setItem(talkedKey, "done");
  }
  const word = record.entries.get("choice:polite-word");
  if (word?.kind === "choice" && isPoliteWord(word.value) && wordIn(before.word) !== word.value) {
    storage.setItem(politeWordKey, `${word.value}*`);
  }
}

/** Whether a phrase names the country of the Learner. Such a phrase stays on the device, also when it was saved. */
export function isOwnCountry(id: string): boolean {
  return countries.has(currentPhraseId(id));
}

type PhraseEntry = Extract<HeldEntry, Record<"kind", "phrase">>;
type LineEntry = Extract<HeldEntry, Record<"kind", "line">>;

const everybodySays: ReadonlySet<string> = new Set([
  conversationPhrases.hello,
  conversationPhrases.myName,
  conversationPhrases.askName,
  conversationPhrases.niceToMeetYou,
]);
const countries: ReadonlySet<string> = new Set(
  [...conversationCountries, ...moreConversationCountries].filter(
    (id) => id !== conversationPhrases.exampleCountry,
  ),
);

/**
 * The first conversation also counts the country and the work that the Learner chose. A line may only leave the
 * device when everybody says it, or when its phrase was heard on its own page, as anybody may do.
 */
function mayTravel(id: string, heard: ReadonlySet<string>): boolean {
  return !countries.has(id) && (everybodySays.has(id) || heard.has(id));
}

function heardIn({ opened, unheard = [] }: Places): readonly string[] {
  const isNew = new Set(unheard.map((id) => currentPhraseId(id)));
  return opened.map((id) => currentPhraseId(id)).filter((id) => !isNew.has(id));
}

/** The marks of the phrases. What stands in another place than the record remembers was opened since. */
function phraseFacts(
  places: Places,
  days: MetRecord | undefined,
  record: DeviceRecord,
  today: string,
): readonly DeviceFact[] {
  const heard = new Set(heardIn(places));
  const built = new Set(places.built?.map((id) => currentPhraseId(id)));
  const started = new Set(places.started?.map((id) => currentPhraseId(id)));
  const recent = [...new Set(places.recent.map((id) => currentPhraseId(id)))];
  const known = phrasesIn(record);
  const openings = newOpenings(recent, known, days, today);
  const ids = new Set([...recent, ...built, ...started]);
  return [...ids]
    .filter((id) => !countries.has(id))
    .map((id) => {
      const { openedOn, turn } = openings.get(id) ?? known.get(id) ?? neverOpened;
      return {
        kind: "phrase",
        id,
        isHeard: heard.has(id),
        isBuilt: built.has(id),
        isStarted: started.has(id),
        openedOn,
        turn,
      };
    });
}

const neverOpened = { openedOn: null, turn: 0 };

/** When the phrases were opened that moved towards the end since the record was written, or that are new in it. */
function newOpenings(
  recent: readonly string[],
  known: ReadonlyMap<string, PhraseMarks>,
  days: MetRecord | undefined,
  today: string,
): ReadonlyMap<string, Pick<PhraseMarks, "openedOn" | "turn">> {
  const isHere = new Set(recent);
  const before = byLastOpening(known).filter(
    (id) => isHere.has(id) && (known.get(id)?.turn ?? 0) > 0,
  );
  let stayed = 0;
  for (const id of before) if (recent[stayed] === id) stayed += 1;
  const opened = [...known.values()];
  let turn = Math.max(0, ...opened.map((marks) => marks.turn));
  let openedOn =
    opened
      .map((marks) => marks.openedOn ?? "")
      .toSorted()
      .at(-1) || null;
  return new Map(
    recent.slice(stayed).map((id) => {
      const last = days?.lines.get(id)?.last;
      if (last !== undefined && isAcceptedDay(last, today) && last > (openedOn ?? "")) {
        openedOn = last;
      }
      turn += 1;
      return [id, { openedOn, turn }];
    }),
  );
}

function dayFacts(
  { lines, offer, missed = [] }: MetRecord,
  record: DeviceRecord,
  mayGo: (id: string) => boolean,
  today: string,
): readonly DeviceFact[] {
  const forgotten = new Set(missed.map((id) => currentPhraseId(id)).filter(mayGo));
  const once = [...record.entries.values()].flatMap((entry) =>
    entry.kind === "choice" && entry.id.startsWith(forgottenPrefix) && entry.value === "yes"
      ? entry.id.slice(forgottenPrefix.length)
      : [],
  );
  return [
    ...[...lines].flatMap(([kept, met]) => {
      const id = currentPhraseId(kept);
      return mayGo(id) ? lineFact(id, met, record, today) : [];
    }),
    ...(offer === undefined ? [] : [offerFact(offer, record, mayGo)]),
    ...[...new Set([...once, ...forgotten])].map((id): DeviceFact => ({
      kind: "choice",
      id: `${forgottenPrefix}${id}`,
      value: forgotten.has(id) ? "yes" : "no",
    })),
  ];
}

const forgottenPrefix = "forgotten:";

/** A line that was counted before the record began brings its count along, once. After that only its days count. */
function lineFact(
  id: string,
  { days, last }: MetDays,
  record: DeviceRecord,
  today: string,
): DeviceFact {
  const isCountedAlready = days === 1 || record.entries.has(`line:${id}`);
  return isCountedAlready
    ? { kind: "line", id, days: [last], before: [] }
    : {
        kind: "line",
        id,
        days: [],
        before: [{ area: record.name, ...daysBefore(days, last, today) }],
      };
}

function offerFact(
  { day, lines, passed, until }: Offer,
  record: DeviceRecord,
  mayGo: (id: string) => boolean,
): DeviceFact {
  const known = record.entries.get("offer");
  const shared = lines.filter(mayGo);
  const isKnown =
    known?.kind === "offer" && known.day === day && known.lines.join(" ") === shared.join(" ");
  return {
    kind: "offer",
    day,
    area: isKnown ? known.area : record.name,
    lines: shared,
    until: until ?? null,
    passed: passed.filter(mayGo),
  };
}

function markOf(id: string): DeviceFact {
  return { kind: "mark", id };
}

function politeWordFact(kept: string | null): readonly DeviceFact[] {
  const value = wordIn(kept);
  return value === undefined ? [] : [{ kind: "choice", id: "polite-word", value }];
}

/** The word without the sign that the database has not confirmed it yet. */
function wordIn(kept: string | null): string | undefined {
  const word = kept?.replace(/\*$/, "");
  return word !== undefined && isPoliteWord(word) ? word : undefined;
}

function isPoliteWord(value: string): boolean {
  return value === "krap" || value === "ka";
}

function phrasesIn({ entries }: DeviceRecord): ReadonlyMap<string, PhraseEntry> {
  return new Map(
    [...entries.values()].flatMap((entry) => (entry.kind === "phrase" ? [[entry.id, entry]] : [])),
  );
}

/** The places with everything that the record knows. Ids stay as they were kept. */
function placesWith(kept: Places, record: DeviceRecord): Places {
  const known = phrasesIn(record);
  const keptIds = new Map(kept.opened.map((id) => [currentPhraseId(id), id]));
  const keptAs = (id: string) => keptIds.get(id) ?? id;
  const inOrder = byLastOpening(known).filter((id) => (known.get(id)?.turn ?? 0) > 0);
  const added = inOrder.filter((id) => !keptIds.has(id));
  const unheard = [...kept.opened.map((id) => currentPhraseId(id)), ...added].filter(
    (id) => known.get(id)?.isHeard === false,
  );
  const built = withMark(kept.built, known, "isBuilt");
  const started = withMark(kept.started, known, "isStarted");
  return {
    opened: [...kept.opened, ...added],
    recent: inOrder.map(keptAs),
    ...(unheard.length > 0 && { unheard: unheard.map(keptAs) }),
    ...(built.length > 0 && { built }),
    ...(started.length > 0 && { started }),
  };
}

function hasPlaces({ opened, built = [], started = [] }: Places): boolean {
  return opened.length + built.length + started.length > 0;
}

function withMark(
  kept: readonly string[] = [],
  known: ReadonlyMap<string, PhraseEntry>,
  mark: "isBuilt" | "isStarted",
): readonly string[] {
  const has = new Set(kept.map((id) => currentPhraseId(id)));
  return [
    ...kept,
    ...[...known.values()].flatMap((one) => (one[mark] && !has.has(one.id) ? one.id : [])),
  ];
}

function daysWith(
  kept: MetRecord | undefined,
  { entries }: DeviceRecord,
  today: string,
): MetRecord | undefined {
  const lines = new Map(kept?.lines);
  const seen = new Set([kept?.last, kept?.before]);
  const keptIds = new Map([...lines.keys()].map((id) => [currentPhraseId(id), id]));
  for (const entry of entries.values()) {
    if (entry.kind !== "line") continue;
    const met = metDaysOf(entry);
    if (met === undefined) continue;
    seen.add(met.last);
    const id = keptIds.get(entry.id) ?? entry.id;
    const before = lines.get(id);
    lines.set(id, {
      days: Math.max(before?.days ?? 0, met.days),
      last: before !== undefined && before.last > met.last ? before.last : met.last,
    });
  }
  const [last, before] = [...seen]
    .flatMap((day) => (day !== undefined && isAcceptedDay(day, today) ? day : []))
    .toSorted()
    .toReversed();
  if (last === undefined) return kept;
  const offer = offerWith(kept?.offer, entries.get("offer"));
  const missed = missedWith(kept?.missed, entries);
  return {
    last,
    ...(before !== undefined && { before }),
    lines,
    ...(offer !== undefined && { offer }),
    ...(missed.length > 0 && { missed }),
  };
}

type Offer = NonNullable<MetRecord["offer"]>;

/** The offer of the record. The same one keeps its lines here, because some of them may never have travelled. */
function offerWith(kept: Offer | undefined, known: HeldEntry | undefined): Offer | undefined {
  if (known?.kind !== "offer" || (kept !== undefined && kept.day > known.day)) return kept;
  const { day, lines, until } = known;
  const travelled = new Set([...lines, ...known.passed]);
  const isSame =
    kept?.day === day &&
    (kept.until ?? null) === until &&
    kept.lines.filter((id) => travelled.has(id)).join(" ") === lines.join(" ");
  const passed = kept?.day === day ? kept.passed : [];
  return {
    day,
    lines: isSame ? kept.lines : lines,
    passed: [...new Set([...passed, ...known.passed])],
    ...(until !== null && { until }),
  };
}

function metDaysOf({ days, before }: LineEntry): MetDays | undefined {
  const lasts = before.flatMap(({ last }) => last ?? []);
  const last = [...days, ...lasts].toSorted().at(-1);
  if (last === undefined) return undefined;
  const count = countMetDays({
    days,
    before: new Map(before.map(({ area, ...counted }) => [area, counted])),
  });
  return { days: Math.max(1, count), last };
}

function missedWith(
  kept: readonly string[] = [],
  entries: DeviceRecord["entries"],
): readonly string[] {
  const valueOf = (id: string) => {
    const entry = entries.get(`choice:${forgottenPrefix}${currentPhraseId(id)}`);
    return entry?.kind === "choice" ? entry.value : undefined;
  };
  const stayed = kept.filter((id) => valueOf(id) !== "no");
  const has = new Set(stayed.map((id) => currentPhraseId(id)));
  const added = [...entries.values()].flatMap((entry) => {
    if (entry.kind !== "choice" || !entry.id.startsWith(forgottenPrefix)) return [];
    const id = entry.id.slice(forgottenPrefix.length);
    return entry.value === "yes" && !has.has(id) ? id : [];
  });
  return [...stayed, ...added];
}

/** Writes only what is new, so that a store that has nothing to learn is not touched. */
function put(
  storage: SettingStorage,
  key: string,
  before: string | null,
  next: object | undefined,
): void {
  if (next === undefined) return;
  const text = JSON.stringify(next);
  if (text !== before) storage.setItem(key, text);
}
