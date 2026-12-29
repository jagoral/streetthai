import type { StreetFilm, StreetFilmOptions } from "../street-film.ts";
import { listenToBall } from "./ball.ts";
import { createClink } from "./clink.ts";
import { createClipsAhead } from "./clips-ahead.ts";
import { createClock } from "./clock.ts";
import { find, needed } from "./film-error.ts";
import { wearFilmStyle } from "./film-style.ts";
import { buildFilmSet, type FilmSet } from "./film-set.ts";
import { listenToFocus } from "./focus.ts";
import { drawEmptyGlass } from "./pictures/empty-glass.ts";
import { markSaid } from "./said-marks.ts";
import { shownAnswer } from "./scenes/door-scene.ts";
import { createScroll, jumpTo } from "./scroll.ts";
import { createSpokenLines } from "./spoken-lines.ts";
import { createSprings } from "./springs.ts";
import { listenToTouches } from "./touches.ts";
import { newVisitor } from "./visitor.ts";
import { createVoice } from "./voice.ts";
import { createWardrobe } from "./wardrobe.ts";

export function startFilm(options: StreetFilmOptions): StreetFilm {
  const { page, street, audio, isStill } = options;
  let { choice } = options;
  const ending = new AbortController();
  const { signal } = ending;
  wearFilmStyle(signal);
  const wardrobe = createWardrobe();
  const lines = createSpokenLines(wardrobe);
  const springs = createSprings();
  const visitor = newVisitor();
  const stage = find<HTMLElement>(page, "#street-stage");
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let built: FilmSet | undefined;
  const set = () => needed(built, "its scenery");

  const clock = createClock({
    isStill,
    run: (seconds) => set().run(seconds),
    draw(time, seconds) {
      set().draw(time, seconds);
      clips.loadFrom(time, choice);
    },
  });
  const voice = createVoice({
    street,
    audio,
    lines,
    getActs: () => set().acts,
    onChange(said) {
      springs.wholeRide.to = said?.act === "road" ? 1 : 0;
      markSaid(page, wardrobe, said);
    },
    onMove: () => clock.wake(),
  });
  const build = () => {
    built = buildFilmSet({
      page,
      street,
      choice,
      isStill,
      wardrobe,
      springs,
      visitor,
      voice,
      lines,
      getNow: () => clock.now,
    });
  };
  build();
  const clips = createClipsAhead(audio, street, set().studio.times.moments);
  const showScroll = () => clock.showAt(set().places.timeAt(window.scrollY));

  const scroll = createScroll({
    isStill,
    visitor,
    signal,
    getPlaces: () => set().places,
    isAsked: () => voice.said?.isAsked === true,
    isBusy,
    onScroll: (place) => clock.follow(set().places.timeAt(place)),
  });

  function after(milliseconds: number, act: () => void): void {
    const timer = setTimeout(() => {
      timers.delete(timer);
      act();
    }, milliseconds);
    timers.add(timer);
  }

  function rideFirstLineOnce(): void {
    if (isStill || window.scrollY >= 8) return;
    after(1000, () => {
      if (window.scrollY >= 8 || voice.said !== undefined) return;
      set().studio.tea.push(70, 7);
      voice.rideSilently(find(page, "#street-glass .tone-line"));
    });
  }

  function letBeeReact(): void {
    after(460, () => {
      if (voice.said !== undefined || clock.now >= set().studio.times.moments.door[1]) return;
      voice.rideSilently(find(page, `#street-door li:nth-child(2) ${shownAnswer}`));
    });
  }

  function fitWindow(): void {
    const { room, stage: seen } = set().studio;
    const isSame = seen.clientWidth === room.width;
    if (isSame && Math.abs(seen.clientHeight - room.height) <= 120) return;
    const stop = set().places.stopAt(scroll.destination);
    scroll.halt();
    build();
    if (stop === undefined) scroll.settleIn(300);
    else jumpTo(set().places.placeOfStop(stop));
    showScroll();
  }

  const shared = { page, clock, scroll, signal };
  const getStudio = () => set().studio;
  const getPlaces = () => set().places;
  const getLamps = () => set().lamps;
  listenToBall({ ...shared, getStudio, getPlaces });
  listenToTouches({ ...shared, getStudio, getLamps, clink: createClink(signal) });
  listenToFocus({ ...shared, getPlaces, getLamps, isPhone: () => getStudio().room.isPhone });
  window.addEventListener("resize", fitWindow, { signal });

  find(page, "#street-empty-glass").innerHTML = drawEmptyGlass();
  const { room, tea } = getStudio();
  if (!isStill && window.scrollY < 0.4 * room.height)
    tea.dropIce(room.seaTop / room.glassZoom + 16);
  showScroll();
  wardrobe.toggle(page, "has-film", true);
  clock.wake();
  if (window.scrollY > 2) scroll.settleIn(900);
  void document.fonts.ready.then(() => {
    if (signal.aborted) return;
    set().measure();
    clock.showAt(clock.target);
    rideFirstLineOnce();
  });

  return {
    say(button) {
      const line =
        button.closest(".say")?.querySelector<HTMLElement>(".tone-line") ??
        button.querySelector<HTMLElement>(".tone-line");
      if (line === null) return;
      wardrobe.toggle(stage, "has-heard", true);
      voice.hear(line);
    },
    goTo: (place) => scroll.rideTo(set().places.placeOfStop(place), 1.7),
    follow(next) {
      const isNewWord = next.isOther !== choice.isOther;
      const isNewAnswer = next.answer !== choice.answer;
      if (!isNewWord && !isNewAnswer) return;
      choice = next;
      voice.stop();
      if (isNewWord) set().writeAppLine(next);
      set().measure();
      clock.showAt(clock.now);
      clock.wake();
      if (isNewAnswer && !isStill) letBeeReact();
    },
    end() {
      voice.stop();
      ending.abort();
      clock.stop();
      for (const timer of timers) clearTimeout(timer);
      wardrobe.undress();
      for (const drawing of ["#street-world", "#street-nearby", "#street-empty-glass"])
        find(page, drawing).replaceChildren();
      audio.stop();
    },
  };
}

function isBusy(target: EventTarget | null): boolean {
  const isCovered = document.querySelector('[role="dialog"], [role="alertdialog"], dialog[open]');
  if (isCovered !== null) return true;
  return target instanceof Element && target.closest("input, textarea, select") !== null;
}
