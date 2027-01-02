import committedIndex from "../../../src/content/index.json" with { type: "json" };
import { parseLibraryIndex, type LibraryIndex } from "./library-index.ts";

/** Lazy loader for one committed Studio Pack JSON file. */
export interface PackEntry {
  readonly id: string;
  load(): Promise<unknown>;
}

/** Packs that load on demand, and an index that is there at once. */
export interface PackLibrary {
  /** Loads the lines that a Learner says after ordering a dish. */
  loadOrderLines(): Promise<unknown>;
  /** Loads the lines that show how people use a verb. */
  loadVerbLines(): Promise<unknown>;
  /** Loads the phrase that everybody hears of each Topic. */
  loadTopicLines(): Promise<unknown>;
  /** Loads the words of the Word Sets and the names of the dishes. */
  loadLists(): Promise<unknown>;
  /** Loads the lines that the talks, the days and the dishes name. */
  loadTalkLines(): Promise<unknown>;
  /** Loads the English of every reply. */
  loadReplies(): Promise<unknown>;
  readonly index: LibraryIndex;
  readonly entries: readonly PackEntry[];
}

/** The committed Studio Packs, in the order of the library map, which is the order of the Topics. */
const committedPackEntries: readonly PackEntry[] = [
  {
    id: "greetings",
    async load() {
      const module = await import("../../../src/content/packs/greetings.json");
      return module.default;
    },
  },
  {
    id: "introducing-yourself",
    async load() {
      const module = await import("../../../src/content/packs/introducing-yourself.json");
      return module.default;
    },
  },
  {
    id: "first-days",
    async load() {
      const module = await import("../../../src/content/packs/first-days.json");
      return module.default;
    },
  },
  {
    id: "reactions",
    async load() {
      const module = await import("../../../src/content/packs/reactions.json");
      return module.default;
    },
  },
  {
    id: "about-me",
    async load() {
      const module = await import("../../../src/content/packs/about-me.json");
      return module.default;
    },
  },
  {
    id: "street-food",
    async load() {
      const module = await import("../../../src/content/packs/street-food.json");
      return module.default;
    },
  },
  {
    id: "shopping",
    async load() {
      const module = await import("../../../src/content/packs/shopping.json");
      return module.default;
    },
  },
  {
    id: "getting-around",
    async load() {
      const module = await import("../../../src/content/packs/getting-around.json");
      return module.default;
    },
  },
  {
    id: "opinions",
    async load() {
      const module = await import("../../../src/content/packs/opinions.json");
      return module.default;
    },
  },
  {
    id: "weather",
    async load() {
      const module = await import("../../../src/content/packs/weather.json");
      return module.default;
    },
  },
  {
    id: "free-time",
    async load() {
      const module = await import("../../../src/content/packs/free-time.json");
      return module.default;
    },
  },
  {
    id: "fruit",
    async load() {
      const module = await import("../../../src/content/packs/fruit.json");
      return module.default;
    },
  },
  {
    id: "colours-clothes",
    async load() {
      const module = await import("../../../src/content/packs/colours-clothes.json");
      return module.default;
    },
  },
  {
    id: "transport",
    async load() {
      const module = await import("../../../src/content/packs/transport.json");
      return module.default;
    },
  },
  {
    id: "hotel",
    async load() {
      const module = await import("../../../src/content/packs/hotel.json");
      return module.default;
    },
  },
  {
    id: "out-and-about",
    async load() {
      const module = await import("../../../src/content/packs/out-and-about.json");
      return module.default;
    },
  },
  {
    id: "home",
    async load() {
      const module = await import("../../../src/content/packs/home.json");
      return module.default;
    },
  },
  {
    id: "errands",
    async load() {
      const module = await import("../../../src/content/packs/errands.json");
      return module.default;
    },
  },
  {
    id: "plans",
    async load() {
      const module = await import("../../../src/content/packs/plans.json");
      return module.default;
    },
  },
  {
    id: "sea",
    async load() {
      const module = await import("../../../src/content/packs/sea.json");
      return module.default;
    },
  },
  {
    id: "visiting",
    async load() {
      const module = await import("../../../src/content/packs/visiting.json");
      return module.default;
    },
  },
  {
    id: "special-days",
    async load() {
      const module = await import("../../../src/content/packs/special-days.json");
      return module.default;
    },
  },
  {
    id: "health",
    async load() {
      const module = await import("../../../src/content/packs/health.json");
      return module.default;
    },
  },
  {
    id: "muay-thai",
    async load() {
      const module = await import("../../../src/content/packs/muay-thai.json");
      return module.default;
    },
  },
  {
    id: "numbers",
    async load() {
      const module = await import("../../../src/content/packs/numbers.json");
      return module.default;
    },
  },
  {
    id: "building-numbers",
    async load() {
      const module = await import("../../../src/content/packs/building-numbers.json");
      return module.default;
    },
  },
  {
    id: "countries",
    async load() {
      const module = await import("../../../src/content/packs/countries.json");
      return module.default;
    },
  },
  {
    id: "family",
    async load() {
      const module = await import("../../../src/content/packs/family.json");
      return module.default;
    },
  },
  {
    id: "foods",
    async load() {
      const module = await import("../../../src/content/packs/foods.json");
      return module.default;
    },
  },
  {
    id: "coffee",
    async load() {
      const module = await import("../../../src/content/packs/coffee.json");
      return module.default;
    },
  },
  {
    id: "drinks",
    async load() {
      const module = await import("../../../src/content/packs/drinks.json");
      return module.default;
    },
  },
  {
    id: "fruits",
    async load() {
      const module = await import("../../../src/content/packs/fruits.json");
      return module.default;
    },
  },
  {
    id: "colours",
    async load() {
      const module = await import("../../../src/content/packs/colours.json");
      return module.default;
    },
  },
  {
    id: "times",
    async load() {
      const module = await import("../../../src/content/packs/times.json");
      return module.default;
    },
  },
  {
    id: "days",
    async load() {
      const module = await import("../../../src/content/packs/days.json");
      return module.default;
    },
  },
  {
    id: "question-words",
    async load() {
      const module = await import("../../../src/content/packs/question-words.json");
      return module.default;
    },
  },
  {
    id: "joining-words",
    async load() {
      const module = await import("../../../src/content/packs/joining-words.json");
      return module.default;
    },
  },
  {
    id: "useful-verbs",
    async load() {
      const module = await import("../../../src/content/packs/useful-verbs.json");
      return module.default;
    },
  },
  {
    id: "everyday-actions",
    async load() {
      const module = await import("../../../src/content/packs/everyday-actions.json");
      return module.default;
    },
  },
  {
    id: "speaking-and-thinking",
    async load() {
      const module = await import("../../../src/content/packs/speaking-and-thinking.json");
      return module.default;
    },
  },
  {
    id: "counting-words",
    async load() {
      const module = await import("../../../src/content/packs/counting-words.json");
      return module.default;
    },
  },
  {
    id: "transport-words",
    async load() {
      const module = await import("../../../src/content/packs/transport-words.json");
      return module.default;
    },
  },
  {
    id: "places-in-town",
    async load() {
      const module = await import("../../../src/content/packs/places-in-town.json");
      return module.default;
    },
  },
  {
    id: "where-things-are",
    async load() {
      const module = await import("../../../src/content/packs/where-things-are.json");
      return module.default;
    },
  },
  {
    id: "toiletries",
    async load() {
      const module = await import("../../../src/content/packs/toiletries.json");
      return module.default;
    },
  },
  {
    id: "size-weight-age-speed",
    async load() {
      const module = await import("../../../src/content/packs/size-weight-age-speed.json");
      return module.default;
    },
  },
  {
    id: "good-bad-easy-difficult",
    async load() {
      const module = await import("../../../src/content/packs/good-bad-easy-difficult.json");
      return module.default;
    },
  },
  {
    id: "in-your-room",
    async load() {
      const module = await import("../../../src/content/packs/in-your-room.json");
      return module.default;
    },
  },
  {
    id: "when-and-how-often",
    async load() {
      const module = await import("../../../src/content/packs/when-and-how-often.json");
      return module.default;
    },
  },
  {
    id: "feelings",
    async load() {
      const module = await import("../../../src/content/packs/feelings.json");
      return module.default;
    },
  },
  {
    id: "free-time-activities",
    async load() {
      const module = await import("../../../src/content/packs/free-time-activities.json");
      return module.default;
    },
  },
  {
    id: "i-you-we",
    async load() {
      const module = await import("../../../src/content/packs/i-you-we.json");
      return module.default;
    },
  },
  {
    id: "people",
    async load() {
      const module = await import("../../../src/content/packs/people.json");
      return module.default;
    },
  },
  {
    id: "animals",
    async load() {
      const module = await import("../../../src/content/packs/animals.json");
      return module.default;
    },
  },
  {
    id: "weather-and-nature",
    async load() {
      const module = await import("../../../src/content/packs/weather-and-nature.json");
      return module.default;
    },
  },
  {
    id: "clothes",
    async load() {
      const module = await import("../../../src/content/packs/clothes.json");
      return module.default;
    },
  },
  {
    id: "tastes",
    async load() {
      const module = await import("../../../src/content/packs/tastes.json");
      return module.default;
    },
  },
  {
    id: "thai-dishes",
    async load() {
      const module = await import("../../../src/content/packs/thai-dishes.json");
      return module.default;
    },
  },
  {
    id: "on-the-table",
    async load() {
      const module = await import("../../../src/content/packs/on-the-table.json");
      return module.default;
    },
  },
  {
    id: "jobs",
    async load() {
      const module = await import("../../../src/content/packs/jobs.json");
      return module.default;
    },
  },
  {
    id: "minutes-hours-years",
    async load() {
      const module = await import("../../../src/content/packs/minutes-hours-years.json");
      return module.default;
    },
  },
  {
    id: "more-everyday-verbs",
    async load() {
      const module = await import("../../../src/content/packs/more-everyday-verbs.json");
      return module.default;
    },
  },
  {
    id: "opposites",
    async load() {
      const module = await import("../../../src/content/packs/opposites.json");
      return module.default;
    },
  },
  {
    id: "fried-grilled-boiled",
    async load() {
      const module = await import("../../../src/content/packs/fried-grilled-boiled.json");
      return module.default;
    },
  },
  {
    id: "sound-spelling-intro",
    async load() {
      const module = await import("../../../src/content/packs/sound-spelling-intro.json");
      return module.default;
    },
  },
  {
    id: "thin-slice",
    async load() {
      const module = await import("../../../src/content/packs/thin-slice.json");
      return module.default;
    },
  },
];

/** What the app shows. `content:topics` writes the index, and the web build refuses a stale one. */
export const committedLibrary: PackLibrary = {
  index: parseLibraryIndex(committedIndex),
  entries: committedPackEntries,
  async loadOrderLines() {
    const module = await import("../../../src/content/order-lines.json");
    return module.default;
  },
  async loadVerbLines() {
    const module = await import("../../../src/content/verb-lines.json");
    return module.default;
  },
  async loadTopicLines() {
    const module = await import("../../../src/content/topic-lines.json");
    return module.default;
  },
  async loadLists() {
    const module = await import("../../../src/content/lists.json");
    return module.default;
  },
  async loadTalkLines() {
    const module = await import("../../../src/content/talk-lines.json");
    return module.default;
  },
  async loadReplies() {
    const module = await import("../../../src/content/replies.json");
    return module.default;
  },
};
