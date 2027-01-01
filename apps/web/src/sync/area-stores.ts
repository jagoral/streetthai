import {
  conversationCountries,
  conversationOccupations,
  conversationPhrases,
  currentPhraseId,
  moreConversationCountries,
  moreConversationOccupations,
} from "@streetthai/content";
import {
  areaWithMoves,
  byLastOpening,
  countMetDays,
  daysBefore,
  daysByResult,
  isAcceptedDay,
  joinMetLines,
  lastMetDay,
  movesIn,
  withDaysMet,
  type DeviceFact,
  type DeviceRecord,
  type HeldEntry,
  type LineChecks,
  type MetLine,
  type PhraseMarks,
} from "@streetthai/progress";
import type { SettingStorage } from "../audio/click-sounds-setting.ts";
import { politeWordKey } from "../db/learner-voice-store.ts";
import { parseMissed } from "../features/answer-drill/missed-store.parse.ts";
import { missedKey, type Missed } from "../features/answer-drill/missed-store.ts";
import {
  joinLines,
  keptLines,
  lineChecksKey,
  metLinesIn,
  type KeptLines,
} from "../features/daily-talk/kept-lines.ts";
import { currentLineId, phraseOfLine } from "../features/daily-talk/line-ids.ts";
import { isTalkMark, parseTalkMarks } from "../features/daily-talk/talks-done.parse.ts";
import { talksDoneKey } from "../features/daily-talk/talks-done.ts";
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
    ...checksFacts(keptLines(storage.getItem(lineChecksKey)), heard),
    ...parseTalkMarks(storage.getItem(talksDoneKey)).map(markOf),
    ...(storage.getItem(soundsMarkKey) === null ? [] : [markOf("sounds")]),
    ...((storage.getItem(talkedKey) ?? "") === "" ? [] : [markOf("conversation")]),
    ...politeWordFact(storage.getItem(politeWordKey)),
    ...answerFacts(parseMissed(storage.getItem(missedKey)), record),
  ];
}

/** The ids in the list of the opened phrases, as they stand there: also those that a release has renamed since. */
export function openedIn(storage: Pick<SettingStorage, "getItem">): ReadonlySet<string> {
  return new Set(parsePlaces(storage.getItem(placesKey))?.recent);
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
    answers: storage.getItem(missedKey),
    lines: storage.getItem(lineChecksKey),
    talks: storage.getItem(talksDoneKey),
  };
  const places = placesWith(parsePlaces(before.places) ?? noPlaces, record);
  put(storage, placesKey, before.places, hasPlaces(places) ? places : undefined);
  const counted = parseMetDays(before.days);
  const days = daysWith(counted, record, today);
  put(storage, metDaysKey, before.days, days && { ...days, lines: [...days.lines] });
  const lines = linesWith(keptLines(before.lines), record, counted, today);
  put(storage, lineChecksKey, before.lines, lines.size === 0 ? undefined : [...lines]);
  const talks = talksWith(parseTalkMarks(before.talks), record);
  put(storage, talksDoneKey, before.talks, talks.length === 0 ? undefined : talks);
  if (record.entries.has("mark:sounds") && storage.getItem(soundsMarkKey) === null) {
    storage.setItem(soundsMarkKey, "done");
  }
  if (record.entries.has("mark:conversation") && (storage.getItem(talkedKey) ?? "") === "") {
    storage.setItem(talkedKey, "done");
  }
  const answers = answersWith(parseMissed(before.answers), record);
  put(storage, missedKey, before.answers, answers);
  const word = record.entries.get("choice:polite-word");
  if (word?.kind === "choice" && isPoliteWord(word.value) && wordIn(before.word) !== word.value) {
    storage.setItem(politeWordKey, `${word.value}*`);
  }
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

const occupations: ReadonlySet<string> = new Set([
  ...conversationOccupations,
  ...moreConversationOccupations,
]);

function tellsCountryOrWork(id: string, heard: ReadonlySet<string>): boolean {
  const phrase = phraseOfLine(id);
  return countries.has(phrase) || (occupations.has(phrase) && !heard.has(phrase));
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
  const opened = places.opened.map((id) => currentPhraseId(id));
  const ids = new Set([...recent, ...built, ...started, ...opened]);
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
  return [
    ...[...lines].flatMap(([kept, met]) => {
      const id = currentPhraseId(kept);
      return mayGo(id) ? lineFact(id, met, record, today) : [];
    }),
    ...(offer === undefined ? [] : [offerFact(offer, record, mayGo)]),
    ...yesOrNo(forgottenPrefix, forgotten, record),
  ];
}

function checksFacts(lines: KeptLines, heard: ReadonlySet<string>): readonly DeviceFact[] {
  return [...lines].flatMap(([id, line]): readonly DeviceFact[] => {
    if (tellsCountryOrWork(id, heard)) return [];
    const before = mayTravel(phraseOfLine(id), heard) ? line.before : [];
    return [{ kind: "checks", id, ...line, before }];
  });
}

function linesWith(
  kept: KeptLines,
  { entries }: DeviceRecord,
  days: MetRecord | undefined,
  today: string,
): KeptLines {
  const met = new Map(metLinesIn(days?.lines ?? new Map(), today));
  const known: (readonly [id: string, line: LineChecks])[] = [];
  for (const entry of entries.values()) {
    if (entry.kind === "line") {
      const id = currentPhraseId(entry.id);
      const counted = met.get(id);
      const line = metLineOf(entry);
      met.set(id, counted === undefined ? line : joinMetLines(counted, line));
    } else if (entry.kind === "checks") {
      const { before } = entry;
      known.push([currentLineId(entry.id), { before, ...daysByResult((result) => entry[result]) }]);
    }
  }
  const lines = joinLines(kept, known);
  return new Map([...lines].map(([id, line]) => [id, withDaysMet(line, met.get(id)) ?? line]));
}

function talksWith(kept: readonly string[], { entries }: DeviceRecord): readonly string[] {
  const known = [...entries.values()].flatMap((entry) =>
    entry.kind === "mark" && isTalkMark(entry.id) ? entry.id : [],
  );
  return [...new Set([...kept, ...known])];
}

const forgottenPrefix = "forgotten:";
const answerPrefix = "misheard:";

/** Things that are true until they are not: "yes" for what is here, and "no" for what the record had here before. */
function yesOrNo(
  prefix: string,
  here: ReadonlySet<string>,
  record: DeviceRecord,
): readonly DeviceFact[] {
  return [...new Set([...withYes(prefix, record), ...here])].map((id) => ({
    kind: "choice",
    id: `${prefix}${id}`,
    value: here.has(id) ? "yes" : "no",
  }));
}

function withYes(prefix: string, { entries }: DeviceRecord): readonly string[] {
  return [...entries.values()].flatMap((entry) =>
    entry.kind === "choice" && entry.id.startsWith(prefix) && entry.value === "yes"
      ? entry.id.slice(prefix.length)
      : [],
  );
}

/** The missed answers. One is named by its phrase and its meaning, because a phrase may have two. */
function answerFacts(missed: Missed | undefined, record: DeviceRecord): readonly DeviceFact[] {
  if (missed === undefined) return [];
  const names = missed.map(([id, meaning]) => nameOfAnswer(currentPhraseId(id), meaning));
  return yesOrNo(answerPrefix, new Set(names.filter(fits)), record);
}

function nameOfAnswer(id: string, meaning: string): string {
  return `${id}:${meaning}`;
}

/** The account takes no longer name. An answer with one stays on this device. */
const longestName = 100;

function fits(name: string): boolean {
  return answerPrefix.length + name.length <= longestName;
}

function answersWith(kept: Missed | undefined, record: DeviceRecord): Missed | undefined {
  const stayed = (kept ?? []).filter(([id, meaning]) => {
    const name = `choice:${answerPrefix}${nameOfAnswer(currentPhraseId(id), meaning)}`;
    const entry = record.entries.get(name);
    return entry?.kind !== "choice" || entry.value !== "no";
  });
  const has = new Set(stayed.map(([id, meaning]) => nameOfAnswer(currentPhraseId(id), meaning)));
  const added = withYes(answerPrefix, record).flatMap((name) => {
    const [id = "", ...meaning] = name.split(":");
    return has.has(name) ? [] : [[id, meaning.join(":")] as const];
  });
  return kept === undefined && added.length === 0 ? undefined : [...stayed, ...added];
}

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
  { day, lines, passed, until, moved = 0 }: Offer,
  record: DeviceRecord,
  mayGo: (id: string) => boolean,
): DeviceFact {
  const known = record.entries.get("offer");
  const shared = lines.filter(mayGo);
  const isKnown =
    known?.kind === "offer" &&
    known.day === day &&
    known.until === (until ?? null) &&
    known.lines.join(" ") === shared.join(" ");
  return {
    kind: "offer",
    day,
    area: isKnown ? known.area : areaWithMoves(record.name, moved),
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
  record: DeviceRecord,
  today: string,
): MetRecord | undefined {
  const { entries } = record;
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
  const offer = offerWith(kept?.offer, entries.get("offer"));
  const [newest, before] = [...seen]
    .flatMap((day) => (day !== undefined && isAcceptedDay(day, today) ? day : []))
    .toSorted()
    .toReversed();
  const last = newest ?? offer?.day;
  if (last === undefined) return kept;
  const missed = missedWith(kept?.missed, record);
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
  const moved = movesIn(known.area);
  return {
    day,
    lines: isSame ? kept.lines : lines,
    passed: [...new Set([...passed, ...known.passed])],
    ...(until !== null && { until }),
    ...(moved > 0 && { moved }),
  };
}

function metDaysOf(entry: LineEntry): MetDays | undefined {
  const line = metLineOf(entry);
  const last = lastMetDay(line);
  return last === undefined ? undefined : { days: Math.max(1, countMetDays(line)), last };
}

function metLineOf({ days, before }: LineEntry): MetLine {
  return { days, before: new Map(before.map(({ area, ...counted }) => [area, counted])) };
}

function missedWith(kept: readonly string[] = [], record: DeviceRecord): readonly string[] {
  const { entries } = record;
  const valueOf = (id: string) => {
    const entry = entries.get(`choice:${forgottenPrefix}${currentPhraseId(id)}`);
    return entry?.kind === "choice" ? entry.value : undefined;
  };
  const stayed = kept.filter((id) => valueOf(id) !== "no");
  const has = new Set(stayed.map((id) => currentPhraseId(id)));
  return [...stayed, ...withYes(forgottenPrefix, record).filter((id) => !has.has(id))];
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
