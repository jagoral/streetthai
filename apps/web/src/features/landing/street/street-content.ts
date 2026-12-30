import {
  particleScript,
  type Clip,
  type ContentCatalog,
  type Syllable,
  type TopicLine,
  type VendorLine,
  type Voice,
} from "@streetthai/content";

export interface StreetContent {
  readonly lines: Readonly<Record<StreetLineId, StreetLine>>;
  readonly sign: string | undefined;
  readonly topics: readonly StreetTopic[];
  readonly phrases: number;
}

export interface StreetTopic {
  readonly id: string;
  readonly title: string;
  readonly isFree: boolean;
  readonly phrases: number;
}

export type TopicSamples = ReadonlyMap<string, StreetLine>;

export type SpokenId = StreetLineId | `topic-${string}`;

export function samplesOf(lines: readonly TopicLine[]): TopicSamples {
  return new Map(
    lines.flatMap(({ topicId, meaning, lines: spoken }) => {
      const [said, other] = [saidBy("male", spoken), saidBy("female", spoken)];
      return said === undefined || other === undefined
        ? []
        : [[topicId, { meaning, said, other }] as const];
    }),
  );
}

export type FindLine = (id: string | undefined) => StreetLine | undefined;

export function lineFinder({ lines }: StreetContent, samples: TopicSamples): FindLine {
  const known = new Map<string, StreetLine>([
    ...Object.entries(lines),
    ...[...samples].map(([topic, line]) => [`topic-${topic}`, line] as const),
  ]);
  return (id) => (id === undefined ? undefined : known.get(id));
}

export interface StreetLine {
  readonly meaning: string;
  readonly said: SaidLine;
  readonly other?: SaidLine;
}

export interface SaidLine {
  readonly voice: Voice;
  readonly syllables: readonly Syllable[];
  readonly wordMeanings: readonly string[];
  readonly clip: Clip;
}

/** The line in the voice that the visitor chose. Before that, each line has a voice of its own. */
export function saidWith({ said, other }: StreetLine, voice: Voice | undefined): SaidLine {
  return other !== undefined && other.voice === voice ? other : said;
}

export async function loadStreet(catalog: ContentCatalog): Promise<StreetContent | undefined> {
  const found = await Promise.all(
    streetLineIds.map(async (id) => [id, await loadLine(catalog, id)] as const),
  );
  const lines = Object.fromEntries(found);
  if (!hasEveryLine(lines)) return undefined;
  return {
    lines,
    sign: await loadSign(catalog),
    topics: catalog.topics.map(({ id, title, access, scenes }) => ({
      id,
      title,
      isFree: access === "free",
      phrases: scenes.reduce((sum, { phrases }) => sum + phrases.length, 0),
    })),
    phrases: catalog.phrases.length,
  };
}

interface FromPhrase {
  readonly phrase: string;
  readonly reply?: string;
}

interface FromWordSet {
  readonly wordSet: string;
  readonly word: string;
}

type Source = (FromPhrase | FromWordSet) & { readonly voice: Voice; readonly isYours?: boolean };

const sources = {
  order: { phrase: "less-sweet", voice: "male", isYours: true },
  sure: { phrase: "less-sweet", reply: "Sure, got it.", voice: "female" },
  percent: { phrase: "less-sweet", reply: "How sweet, in percent?", voice: "female" },
  stop: { phrase: "stop-here", voice: "female", isYours: true },
  ahead: { phrase: "stop-here", reply: "Is just ahead okay?", voice: "male" },
  far: { wordSet: "opposites", word: "word-is-far", voice: "male" },
  near: { wordSet: "opposites", word: "word-is-near", voice: "male" },
  eaten: { phrase: "eaten-already", voice: "male", isYours: true },
  glad: { phrase: "eaten-already", reply: "Good to hear!", voice: "female" },
  hungry: { phrase: "not-yet-hungry", voice: "male", isYours: true },
  come: { phrase: "not-yet-hungry", reply: "Come and eat!", voice: "female" },
} as const satisfies Readonly<Record<string, Source>>;

export type StreetLineId = keyof typeof sources;

const streetLineIds = Object.keys(sources).filter(isStreetLineId);

function isStreetLineId(id: string): id is StreetLineId {
  return id in sources;
}

function hasEveryLine(
  lines: Readonly<Record<string, StreetLine | undefined>>,
): lines is Readonly<Record<StreetLineId, StreetLine>> {
  return streetLineIds.every((id) => lines[id] !== undefined);
}

async function loadLine(
  catalog: ContentCatalog,
  id: StreetLineId,
): Promise<StreetLine | undefined> {
  const source: Source = sources[id];
  const { voice, isYours = false } = source;
  const card = await loadCard(catalog, source);
  const said = card && saidBy(voice, card.lines);
  const other = card && saidBy(voice === "male" ? "female" : "male", card.lines);
  if (card === undefined || said === undefined || other === undefined) return undefined;
  return { meaning: card.meaning, said, ...(isYours && { other }) };
}

interface SpokenCard {
  readonly meaning: string;
  readonly lines: Readonly<Record<Voice, VendorLine>>;
}

async function loadCard(catalog: ContentCatalog, source: Source): Promise<SpokenCard | undefined> {
  if ("wordSet" in source)
    return (await catalog.loadWordSet(source.wordSet))?.find(({ id }) => id === source.word);
  const phrase = await catalog.getPhrase(source.phrase);
  return source.reply === undefined
    ? phrase
    : phrase?.replyVariants?.find(({ meaning }) => meaning === source.reply);
}

function saidBy(
  voice: Voice,
  lines: Readonly<Record<Voice, Omit<VendorLine, "thai" | "particle">>>,
): SaidLine | undefined {
  const { syllables, wordMeanings, clip } = lines[voice];
  if (wordMeanings === undefined || clip === undefined) return undefined;
  return { voice, syllables, wordMeanings, clip };
}

async function loadSign({ getShortOrders }: ContentCatalog): Promise<string | undefined> {
  const line = (await getShortOrders("thai-iced-tea"))?.orders[0].lines.male;
  return line?.thai.replace(particleScript[line.particle], "");
}
