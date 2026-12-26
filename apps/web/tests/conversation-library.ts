import {
  createContentCatalog,
  libraryFrom,
  moreConversationOccupations,
  parseStudioPack,
  type StudioPack,
  type ConversationCard,
  type FirstConversation,
  type Voice,
  type WordLine,
} from "@streetthai/content";
import fixture from "../../../src/content/fixtures/first-conversation.json";

/**
 * The Topics of the first conversation with the lines it needs, as the library had them on 25 December
 * 2026. Every line has the fixture clip, timed evenly.
 */
export const conversationCatalog = createContentCatalog(
  "internal",
  libraryFrom(fixture.map(parseStudioPack)),
);

const found = await conversationCatalog.getFirstConversation();
if (found === undefined) throw new Error("the fixture has no first conversation");

/** Every clip has an address of its own, as in the library, so that one can replace another. */
const loaded: FirstConversation = {
  ...found,
  lines: {
    hello: withOwnClips(found.lines.hello),
    myName: withOwnClips(found.lines.myName),
    askName: withOwnClips(found.lines.askName),
    beeName: withOwnClips(found.lines.beeName),
    askCountry: withOwnClips(found.lines.askCountry),
    exampleCountry: withOwnClips(found.lines.exampleCountry),
    askWork: withOwnClips(found.lines.askWork),
    niceToMeetYou: withOwnClips(found.lines.niceToMeetYou),
    niceToMeetYouToo: withOwnClips(found.lines.niceToMeetYouToo),
  },
  countries: found.countries.map(withOwnClips),
  occupations: found.occupations.map(withOwnClips),
};

/** The conversation while only one country has clips. */
export const oneCountry: FirstConversation = loaded;

/** All nine countries. They say the line of the UK, because the others were not recorded yet. */
export const conversation: FirstConversation = {
  ...loaded,
  countries: [
    "Australia",
    "Canada",
    "France",
    "Germany",
    "India",
    "Japan",
    "Poland",
    "the UK",
    "the US",
  ].map(fromCountry),
};

/** The same with the countries behind "Another country". */
export const manyCountries: FirstConversation = {
  ...conversation,
  moreCountries: [
    "Austria",
    "Belgium",
    "China",
    "Denmark",
    "Finland",
    "Ireland",
    "Israel",
    "Italy",
    "Korea",
    "Malaysia",
    "the Netherlands",
    "New Zealand",
    "Norway",
    "the Philippines",
    "Russia",
    "Singapore",
    "Spain",
    "Sweden",
    "Switzerland",
  ].map(fromCountry),
};

const jobNames: Readonly<Record<(typeof moreConversationOccupations)[number], string>> = {
  "im-a-nurse": "I'm a nurse.",
  "im-a-doctor": "I'm a doctor.",
  "im-an-engineer": "I'm an engineer.",
  "im-a-teacher": "I'm a teacher.",
  "im-a-programmer": "I'm a programmer.",
  "im-a-chef": "I'm a chef.",
  "my-own-business": "I run my own business.",
};

/**
 * The same Topics with the jobs behind "Another job". Their names are real and their lines are not: each job
 * says "I'm studying", and the last one "I work at a company", because the jobs were not recorded yet. After
 * "Nice to meet you" somebody asks for the job, as in the library of today.
 */
export const jobCatalog = createContentCatalog(
  "internal",
  libraryFrom(
    fixture.map(asksForWork).map((pack) => {
      const say = (id: string) => pack.phrases.find((phrase) => phrase.id === id);
      const [short, long] = [say("studying"), say("work-at-a-company")];
      if (short === undefined || long === undefined) return pack;
      const jobs = moreConversationOccupations.map((id) => {
        const { status, lines } = id === "my-own-business" ? long : short;
        return { id, status, lines, meaning: jobNames[id] };
      });
      const phrases = pack.phrases.filter(({ id }) => !(id in jobNames));
      return { ...pack, phrases, words: [...pack.words, ...jobs] };
    }),
  ),
);

const withJobs = await jobCatalog.getFirstConversation();
if (withJobs === undefined) throw new Error("the jobs have no first conversation");
export const manyJobs: FirstConversation = withJobs;

function asksForWork(pack: unknown): StudioPack {
  const text = JSON.stringify(pack);
  return parseStudioPack(
    JSON.parse(text.replaceAll("Is this your first time in Thailand?", "What do you do?")),
  );
}

function fromCountry(name: string): ConversationCard {
  return {
    ...loaded.lines.exampleCountry,
    id: `from-${name.toLowerCase().replace(" ", "-").replace("the-uk", "uk")}`,
    meaning: `I'm from ${name}.`,
  };
}

function withOwnClips(card: ConversationCard): ConversationCard {
  const own = (voice: Voice): WordLine => {
    const line = card.lines[voice];
    return line.clip === undefined
      ? line
      : { ...line, clip: { ...line.clip, url: `/${card.id}-${voice}.mp3` } };
  };
  return { ...card, lines: { male: own("male"), female: own("female") } };
}
