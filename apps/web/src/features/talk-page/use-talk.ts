import type { ContentCatalog, TalkLines, Voice } from "@streetthai/content";
import {
  afterMissedInTalk,
  afterMove,
  canTellStory,
  momentNow,
  startEvening,
  startOneMore,
  startTalkAgain,
  talkToday,
  wholeTalk,
  withSilence,
  type LineId,
  type LineOfTalk,
  type Minutes,
  type Moment,
  type Move,
  type TalkRecord,
  type TalkToday,
} from "@streetthai/talk";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import { useDeviceSwitch } from "../../lib/use-device-switch.ts";
import type { LocalDay } from "../old-lines/met-days.ts";
import { useLearnerDay } from "../days/use-diary.ts";
import { changeTalk } from "./change-talk.ts";
import type { DailyTalk } from "./daily-talk.ts";
import {
  addressesAhead,
  hasLinesFor,
  hasLinesOfVisit,
  loadTalkTexts,
  talkWorld,
  type LearnerNow,
  type OnPhone,
  type TalkTexts,
} from "./talk-world.ts";
import { toldBeforeIn, type ToldBefore } from "./usually-told.ts";

export interface TalkSource {
  readonly dailyTalk: DailyTalk;
  readonly content: Pick<ContentCatalog, "loadTalkLines" | "loadLists">;
  readonly audio: Pick<AudioPlayer, "load">;
  readonly voice: Voice;
  /** The phrases that the Learner saved, the last one first. */
  readonly saved: readonly string[];
  readonly country: string | undefined;
  readonly random: () => number;
}

/** The Daily Talk as its page sees it. Every change is stored before the next screen shows. */
export interface Talk {
  /** The screen of the visit that runs or that was left. */
  readonly moment: Moment | undefined;
  readonly today: TalkToday;
  /** The same for another day, if nobody talks until then. */
  readonly todayOn: (day: LocalDay) => TalkToday;
  /** The day that it is for the Learner. */
  readonly day: LocalDay;
  readonly hasSignal: boolean;
  /** How many recordings the phone last set out to fetch for the next talks. Missing until there was a signal. */
  readonly recordingsAhead: number | undefined;
  /** Whether the next Evening can be told with what the phone has now. It plans the Evening, so ask it once. */
  readonly canTellStory: () => boolean;
  /** The same for a phone that has only these recordings. */
  readonly canTellWith: (has: ReadonlySet<string>) => boolean;
  /** The Evening that comes next. */
  readonly nextEvening: number;
  readonly texts: TalkTexts;
  readonly lines: TalkLines;
  /** The voice that says the Learner's own lines. */
  readonly voice: Voice;
  readonly toldBefore: ToldBefore;
  /** `onBegun` is called once the visit is stored, in the same tap. */
  readonly begin: (minutes: Minutes, how: HowToBegin, onBegun: () => void) => void;
  /** The same for a whole talk that they held before. Missing while it can't be heard. */
  readonly beginAgain: (talk: string) => ((onBegun: () => void) => void) | undefined;
  readonly send: (move: Move) => void;
  readonly whole: (talk: string) => readonly LineOfTalk[];
  readonly missIn: (line: LineId) => void;
}

/** `evening` goes on with one that was left, and `anew` plans it again. */
export type HowToBegin = "evening" | "anew" | "one more";

/** `undefined` until the words of the talks are there, which comes from the phone and takes a moment. */
export function useTalk(source: TalkSource): Talk | undefined {
  const { dailyTalk, content, audio, voice, saved, country, random } = source;
  const { store, lineMemory, talksDone, diary, switches, clips, learnNow, spokenToday } = dailyTalk;
  const record = useSyncExternalStore(store.subscribe, store.read, store.read);
  const isSilent = useDeviceSwitch(switches.neverSpeak);
  const onPhone = useOnPhone(dailyTalk);
  const day = useLearnerDay(diary);
  const [texts, setTexts] = useState<TalkTexts>();
  const [error, setError] = useState<unknown>();
  const [recordingsAhead, setRecordingsAhead] = useState<number>();
  const learner = useMemo<LearnerNow>(
    () => ({ lineMemory, talksDone, today: diary.today, voice, saved, learnNow, country }),
    [country, diary, learnNow, lineMemory, saved, talksDone, voice],
  );
  const moment = useMemo(() => momentNow(record), [record]);
  const isDone = moment === undefined || moment.kind === "done";

  /** Lines that are due can change with the day. A tap waits for them only when one of them isn't there yet. */
  const withTexts = useCallback(
    (use: (now: TalkTexts) => void) => {
      if (texts !== undefined && hasLinesFor(texts, store.read(), learner)) {
        use(texts);
        return;
      }
      loadTalkTexts(content, store.read(), learner).then((now) => {
        setTexts(now);
        use(now);
      }, setError);
    },
    [content, learner, store, texts],
  );

  const change = useCallback(
    (now: TalkTexts, next: (before: TalkRecord) => TalkRecord) =>
      changeTalk({ dailyTalk, texts: now, learner }, next),
    [dailyTalk, learner],
  );

  const isOfOtherTab = useMemo(
    () => texts !== undefined && !hasLinesOfVisit(texts, record, learner),
    [learner, record, texts],
  );
  useEffect(() => {
    withTexts((now) => change(now, (before) => before));
  }, [change, isOfOtherTab, withTexts]);

  useEffect(() => {
    if (!isDone && texts !== undefined) change(texts, (before) => withSilence(before, isSilent));
  }, [change, isDone, isSilent, texts]);

  const hasSignal = onPhone !== undefined && onPhone.has === undefined;
  useEffect(() => {
    if (!hasSignal) return;
    withTexts((now) => {
      const world = talkWorld(now, learner, undefined);
      const urls = addressesAhead(store.read(), world, now, learner.learnNow());
      void clips.need(urls);
      setRecordingsAhead(urls.length);
      for (const url of urls) void audio.load(url);
    });
  }, [audio, clips, hasSignal, isDone, learner, store, withTexts]);

  const today = useMemo(
    () =>
      texts === undefined || isOfOtherTab || onPhone === undefined || day === undefined
        ? undefined
        : talkToday(record, talkWorld(texts, { ...learner, today: () => day }, onPhone.has)),
    [day, isOfOtherTab, learner, onPhone, record, texts],
  );

  if (error !== undefined) throw error;
  if (texts === undefined || today === undefined || onPhone === undefined || day === undefined)
    return undefined;
  const { has } = onPhone;
  const canTellWith = (recordings: OnPhone) =>
    canTellStory({
      record,
      world: talkWorld(texts, learner, recordings),
      learnNow: learner.learnNow(),
    });
  const again = (now: TalkTexts, before: TalkRecord, bigTalk: string) => {
    const world = talkWorld(now, learner, has);
    return startTalkAgain({ record: before, world, minutes: 3, random, isSilent, talk: bigTalk });
  };
  return {
    moment,
    today,
    todayOn: (other) =>
      talkToday(record, talkWorld(texts, { ...learner, today: () => other }, has)),
    day,
    hasSignal,
    recordingsAhead,
    canTellStory: () => canTellWith(has),
    canTellWith,
    nextEvening: talksDone.nextEvening(),
    texts,
    lines: texts.lines,
    voice,
    toldBefore: toldBeforeIn(diary.read()),
    begin: (minutes, how, onBegun) =>
      withTexts((now) => {
        change(now, (before) => {
          const world = talkWorld(now, learner, has);
          const options = {
            record: before,
            world,
            minutes,
            random,
            isSilent,
            learnNow: learner.learnNow(),
          };
          return how === "one more"
            ? startOneMore(options)
            : startEvening({ ...options, isAnew: how === "anew" });
        });
        onBegun();
      }),
    beginAgain: (bigTalk) =>
      again(texts, record, bigTalk) &&
      ((onBegun) => {
        change(texts, (before) => again(texts, before, bigTalk) ?? before);
        onBegun();
      }),
    send: (move) => {
      const line = "ms" in move && moment !== undefined ? lineToSay(moment) : undefined;
      if (line !== undefined) spokenToday.note(line);
      change(texts, (before) => afterMove(before, move, diary.today()));
    },
    whole: (talk) => wholeTalk(record, talkWorld(texts, learner, has), talk),
    missIn: (line) => change(texts, (before) => afterMissedInTalk(before, line, diary.today())),
  };
}

function lineToSay(moment: Moment): LineId | undefined {
  if (moment.kind === "speak") return moment.line;
  return moment.kind === "grow" || moment.kind === "say-after" ? moment.clip?.line : undefined;
}

interface PhoneNow {
  readonly has: OnPhone;
}

function useOnPhone({ signal, clips }: DailyTalk): PhoneNow | undefined {
  const isThere = useSyncExternalStore(signal.subscribe, signal.isThere, () => true);
  const [wasThere, setWasThere] = useState(isThere);
  const [known, setKnown] = useState<ReadonlySet<string>>();
  if (isThere && !wasThere) setWasThere(true);
  useEffect(() => {
    if (isThere) return;
    let isGone = false;
    void clips.addresses().then((has) => !isGone && setKnown(has));
    return () => {
      isGone = true;
    };
  }, [clips, isThere]);
  const isLooking = known === undefined && !wasThere;
  const has = isThere ? undefined : known;
  return useMemo(() => (isLooking ? undefined : { has }), [has, isLooking]);
}
