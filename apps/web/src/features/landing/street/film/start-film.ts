import { lineFinder, saidWith, type SaidLine } from "../street-content.ts";
import type { StreetFilm, StreetFilmOptions } from "../street-film.ts";
import { createActs, type Acts } from "./acts.ts";
import { showBar } from "./bar.ts";
import { createClink } from "./clink.ts";
import { createClipsAhead } from "./clips-ahead.ts";
import { copiesOf, find, findAll, needed } from "./film-error.ts";
import { wearFilmStyle } from "./film-style.ts";
import { buildFilmSet, type FilmSet } from "./film-set.ts";
import { fitTopicLine } from "./home-places.ts";
import { filmWindow, windowSeen, type WindowSeen } from "./film-window.ts";
import { focusFollowedLink, rememberFollowedLink } from "./followed-link.ts";
import { focusScene, listenToFocus, listenToTab, sceneInFocus } from "./focus.ts";
import { createGlide, jumpTo } from "./glide.ts";
import { writeFurtherTitles } from "./further-titles.ts";
import { listenToHandle } from "./handle.ts";
import { listenToLights } from "./light-choice.ts";
import { firstLights, isLightStop, stopOfLight, type LightStop } from "./light-stops.ts";
import { rememberListPlace } from "./list-place.ts";
import { createLoop } from "./loop.ts";
import { drawAppLine } from "./pictures/app-picture.ts";
import { createDrawnLine, type DrawnLine } from "./drawn-line.ts";
import { createPicturesAhead } from "./pictures-ahead.ts";
import { drawEmptyGlass } from "./pictures/empty-glass.ts";
import { markSaid } from "./said-marks.ts";
import { createSpokenLines } from "./spoken-lines.ts";
import { createSprings } from "./springs.ts";
import { listenToSteps } from "./steps.ts";
import { chosenTopic, createTalk } from "./talk.ts";
import type { Shown } from "./bar.ts";
import type { StopName } from "./times.ts";
import { listenToTouches } from "./touches.ts";
import { createVoice } from "./voice.ts";
import { watchScenes } from "./watch-scenes.ts";
import { createWardrobe, type Wardrobe } from "./wardrobe.ts";

export function startFilm(options: StreetFilmOptions): StreetFilm {
  const [ending, wardrobe] = [new AbortController(), createWardrobe()];
  try {
    return runFilm(options, ending, wardrobe);
  } catch (error) {
    ending.abort();
    wardrobe.undress();
    throw error;
  }
}

function runFilm(
  options: StreetFilmOptions,
  ending: AbortController,
  wardrobe: Wardrobe,
): StreetFilm {
  const { page, street, samples, audio, isStill, isSoundOn, onSound, onTrouble, onTopic } = options;
  let { choice } = options;
  const { signal } = ending;
  const focused = sceneInFocus(page);
  wearFilmStyle(signal);
  const lines = createSpokenLines(wardrobe);
  const springs = createSprings();
  const glide = createGlide({ signal, isStill });
  wardrobe.toggle(page, "has-film", true);
  let built: FilmSet | undefined;
  let building: AbortController | undefined;
  let acts: Acts | undefined;
  let scene: StopName | undefined = "glass";
  let shownNow: Shown = "glass";
  let hasPulled = false;
  let bottom = 0;
  const film = find<HTMLElement>(page, "#street-film");
  const set = () => needed(built, "its scenery");
  const stage = find<HTMLElement>(page, "#street-stage");
  const ruler = document.createElement("i");
  ruler.className = "ruler";
  film.append(ruler);
  const hasMovingBars = window.matchMedia("(pointer: coarse)").matches;
  const look = (before?: WindowSeen) => {
    const [width, height] = [stage.clientWidth, ruler.offsetHeight];
    const tallest = Math.max(height, stage.clientHeight);
    return windowSeen({ width, height, tallest }, before, hasMovingBars);
  };
  let seen = look();
  let refit: ReturnType<typeof setTimeout> | undefined;
  let isRebuilt = false;
  const listPlace = rememberListPlace({ page, signal });

  const loop = createLoop({
    isStill,
    run: (seconds) => set().run(seconds),
    draw: () => set().draw(),
  });
  const findLine = lineFinder(street, samples);
  const voice = createVoice({
    find: findLine,
    audio,
    lines,
    getActs: () => needed(acts, "its actors"),
    onChange(said) {
      markSaid(page, wardrobe, said);
      if (said?.act === "road") set().ride.wait();
    },
    onMove: loop.wake,
  });
  const talk = createTalk({ page, voice, wardrobe, isSoundOn, onSound, onTrouble });
  const shining = new Map<Shown, number>(firstLights);
  const lineOfTopic = (at: number | undefined) =>
    at === undefined ? undefined : `topic-${street.topics[at]?.id}`;
  const clips = createClipsAhead(audio, {
    find: findLine,
    topicOf: (stop) => lineOfTopic(shining.get(stop)),
  });
  const loadPictures = createPicturesAhead((file) => fetch(file));
  let nextClip: ReturnType<typeof setTimeout> | undefined;

  function lightStopFor(at: number): LightStop {
    if (!set().studio.room.isPhone) return "lights";
    return isLightStop(scene) ? scene : stopOfLight(at);
  }

  function shine(at: number): void {
    const stop = lightStopFor(at);
    set().lamps.choose(at, stop);
    fitTopicLine(getStudio());
    if (getStudio().room.isPhone) for (const one of [stop, stopOfLight(at)]) shining.set(one, at);
    clearTimeout(nextClip);
    nextClip = setTimeout(() => clips.load(lineOfTopic(at), choice), stayOnLight);
  }

  function roadLine(): SaidLine {
    return saidWith(street.lines.stop, choice.voice);
  }

  function writeAppLine(): DrawnLine[] {
    const drawn = drawAppLine(saidWith(street.lines.order, choice.voice));
    return copiesOf(page, "screen-line").map((group) => {
      group.innerHTML = drawn.markup;
      return createDrawnLine(group, drawn.strokes);
    });
  }

  function prepareActs(): void {
    const appLines = writeAppLine();
    const roadLines = copiesOf(page, "road-line").map((group) =>
      createDrawnLine(group, set().studio.road.strokes),
    );
    acts = createActs({
      page,
      wardrobe,
      faces: set().studio.faces,
      tea: set().studio.tea,
      app: together(appLines),
      road: together(roadLines),
      ride: set().ride,
      isEnd: () => scene === "end",
    });
    for (const act of Object.values(acts)) act.rest();
  }

  function build(comeBack?: () => void): void {
    building?.abort();
    building = new AbortController();
    const { signal: whileBuilt } = building;
    lines.forget();
    built = buildFilmSet({
      page,
      street: {
        ...street,
        lines: { ...street.lines, stop: { ...street.lines.stop, said: roadLine() } },
      },
      seen,
      isStill,
      wardrobe,
      springs,
      signal: whileBuilt,
    });
    bottom = film.offsetHeight;
    const stop = lightStopFor(choice.topicAt);
    if (set().studio.room.isPhone)
      for (const one of [stop, stopOfLight(choice.topicAt)]) shining.set(one, choice.topicAt);
    prepareActs();
    set().lamps.choose(choice.topicAt, stop);
    comeBack?.();
    watch(whileBuilt);
    loop.wake();
  }

  function watch(whileBuilt: AbortSignal): void {
    const { map, plates } = set();
    watchScenes({
      page,
      map,
      plates,
      wardrobe,
      signal: whileBuilt,
      onMove(at) {
        set().bend(at, hasPulled);
        set().ride.pass(at - map.placeOf("ride") / map.gap);
        if (set().ride.isLeft && voice.said?.act === "road") voice.stop();
        loop.wake();
      },
      onPass(shown) {
        showBar(page, wardrobe, shown);
        shownNow = shown;
        if (voice.said?.line.closest(".scene.is-gone")) voice.stop();
        if (shown === "end" || shown === "questions") set().lightLamps(true);
        if (shown === "questions") return;
        scene = shown;
        const at = set().studio.room.isPhone ? shining.get(shown) : undefined;
        if (at !== undefined && at !== choice.topicAt) onTopic(at);
        clips.loadFrom(shown, choice);
        if (shown === "door" || isLightStop(shown)) loadPictures(street.topics);
      },
      onLeave: talk.leave,
      onArrive(stop) {
        if (stop === "near") hasPulled = true;
        if (stop === "stall" && !isStill) set().studio.faces.wave();
        if (isLightStop(stop)) set().lightLamps(isRebuilt);
        isRebuilt = false;
        talk.arrive(stop);
      },
    });
  }

  function fitWindow(): void {
    clearTimeout(refit);
    const next = look(seen);
    const isTurned = next.width !== seen.width;
    if (!isTurned && next.height === seen.height && next.tallest === seen.tallest) {
      bottom = film.offsetHeight;
      return;
    }
    if (isTurned || !hasMovingBars) rebuild(next);
    else refit = setTimeout(() => rebuild(look(seen)), barsMove);
  }

  function rebuild(next: WindowSeen): void {
    seen = next;
    const { map } = set();
    const below = window.scrollY - bottom;
    const here = map.scenes[Math.round(window.scrollY / map.gap)]?.name ?? "end";
    const isNewLayout = set().studio.room.isPhone !== filmWindow(next.width, next.height).isPhone;
    if (isLightStop(here) && isNewLayout) scene = stopOfLight(choice.topicAt);
    voice.stop();
    isRebuilt = true;
    build(() => {
      if (below > -0.5 * map.gap) {
        if (below < 1 || !listPlace.comeBack()) jumpTo(bottom + Math.max(0, below));
        return;
      }
      jumpTo(set().map.placeOf(isLightStop(here) ? lightStopFor(choice.topicAt) : here));
    });
  }

  signal.addEventListener("abort", () => {
    clearTimeout(refit);
    clearTimeout(nextClip);
    building?.abort();
    ruler.remove();
  });
  writeFurtherTitles(page, signal);
  build(() => {
    if (focused !== undefined) jumpTo(set().map.placeOf(focused));
  });
  window.addEventListener("resize", fitWindow, { signal });
  const getStudio = () => set().studio;
  listenToTouches({
    page,
    signal,
    getStudio,
    getScene: () => scene,
    isSpeaking: () => voice.said !== undefined,
    press: talk.press,
    clink: createClink(signal),
    wake: loop.wake,
  });
  focusFollowedLink(page, signal);
  rememberFollowedLink(page, signal);
  listenToFocus({
    page,
    signal,
    getMap: () => set().map,
    getScene: () => scene,
    isPhone: () => getStudio().room.isPhone,
  });
  listenToTab({ page, signal, getShown: () => shownNow });
  for (const place of findAll(film, "section.scene")) wardrobe.attribute(place, "tabindex", "-1");
  listenToLights({
    page,
    signal,
    getChosen: () => choice.topicAt,
    onChoose: onTopic,
    onPoint: (at) => set().lamps.point(at),
  });
  listenToSteps({
    page,
    signal,
    glide,
    getMap: () => set().map,
    onLead: (to) => focusScene(page, to),
  });
  listenToHandle({
    page,
    signal,
    glide,
    getStudio,
    onPull: () => (hasPulled = true),
    onLetGo(name) {
      talk.say(find<HTMLElement>(page, `#street-tone [data-line="${name}"]`));
    },
  });

  /** The road of the other voice has other tones, so its words and lines come softly. */
  function fadeInRoad(): void {
    for (const { thing, turner } of set().plates)
      if (onRoad.has(thing))
        turner.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
  }

  function goTo(name: StopName): void {
    glide.to(set().map.placeOf(name));
  }

  find(page, "#street-empty-glass").innerHTML = drawEmptyGlass();
  const { room, tea } = getStudio();
  if (!isStill && window.scrollY < 0.4 * room.height)
    tea.dropIce(room.seaTop / room.glassZoom + 16);
  loop.wake();
  void document.fonts.ready.then(() => {
    if (signal.aborted) return;
    lines.forget();
    set().measure();
    talk.arrive(scene ?? "glass");
    loop.wake();
  });

  return {
    say(button) {
      const line =
        button.closest(".say")?.querySelector<HTMLElement>(".tone-line") ??
        button.querySelector<HTMLElement>(".tone-line");
      if (line !== null) talk.press(line);
    },
    sayTopic() {
      const line = page.querySelector<HTMLElement>(chosenTopic);
      if (line !== null) talk.say(line);
    },
    goTo,
    turnSound: talk.turnSound,
    follow(next) {
      const isNewWord = next.voice !== choice.voice;
      const isNewAnswer = next.answer !== choice.answer;
      const isNewTopic = next.topicAt !== choice.topicAt;
      const { voice: roadVoice } = roadLine();
      choice = next;
      if (isNewTopic) shine(next.topicAt);
      if (isNewTopic && voice.said?.line.closest(".topic-card")) voice.stop();
      if (roadLine().voice !== roadVoice) {
        rebuild(seen);
        if (!isStill) fadeInRoad();
        return;
      }
      if (!isNewWord && !isNewAnswer) return;
      voice.stop();
      lines.forget();
      if (isNewWord) prepareActs();
      set().measure();
      loop.wake();
      if (isNewAnswer) talk.answer();
    },
    end() {
      talk.end();
      ending.abort();
      loop.stop();
      wardrobe.undress();
      for (const drawing of ["#street-world", "#street-nearby", "#street-empty-glass"])
        find(page, drawing).replaceChildren();
      for (const added of findAll(film, ".stop")) added.remove();
      audio.stop();
    },
  };
}

const barsMove = 250;
const onRoad: ReadonlySet<string> = new Set([
  "road-words",
  "road",
  "near-words",
  "near-road",
  "vehicle",
  "wheel-back",
  "wheel-front",
  "later-cup",
]);
const stayOnLight = 150;

function together(lines: readonly DrawnLine[]): DrawnLine {
  return {
    pose: (now, times) => {
      for (const line of lines) line.pose(now, times);
    },
    rest: () => {
      for (const line of lines) line.rest();
    },
  };
}
