import type { ContentCatalog, Particle, TopicPhrase } from "../index.ts";

export const maleLine = {
  thai: "จอดตรงหน้าตลาดข้างซ้ายนะครับ",
  particle: "kráp",
  syllables: [
    { soundSpelling: "jɔ̀ɔt", tone: "low" },
    { soundSpelling: "sáai", tone: "high" },
    { soundSpelling: "ná", tone: "high" },
    { soundSpelling: "kráp", tone: "high" },
  ],
} as const;

export const femaleLine = {
  thai: "ข้าวซอยไก่หมดแล้วหรือยังคะ",
  particle: "ká",
  syllables: [
    { soundSpelling: "kâao", tone: "falling" },
    { soundSpelling: "sɔɔi", tone: "mid", joinsNext: false },
    { soundSpelling: "ká", tone: "high" },
  ],
} as const;

export const femaleStatementLine = {
  thai: "ไม่รู้ว่าข่าวนี้จริงหรือเปล่าค่ะ",
  particle: "kâ",
  syllables: [
    { soundSpelling: "mâi", tone: "falling" },
    { soundSpelling: "kâ", tone: "falling" },
  ],
} as const;

export function phraseCard(overrides: Record<string, unknown> = {}) {
  return {
    id: "pull-over",
    status: "generated",
    meaning: "Please pull over right in front of the market on the left.",
    tip: "Men always end with kráp.",
    lines: { male: maleLine, female: femaleLine },
    ...overrides,
  };
}

export const malePriceLine = {
  thai: "ค่าเข้าชม ๙๕ บาทครับ",
  particle: "kráp",
  syllables: [
    { soundSpelling: "gâao", tone: "falling" },
    { soundSpelling: "sìp", tone: "low" },
    { soundSpelling: "hâa", tone: "falling" },
    { soundSpelling: "kráp", tone: "high" },
  ],
} as const;

export function priceItem(overrides: Record<string, unknown> = {}) {
  return {
    id: "baht-95",
    status: "generated",
    amount: 95,
    lines: { male: malePriceLine },
    ...overrides,
  };
}

export function dish(overrides: Record<string, unknown> = {}) {
  return {
    slug: "pad-kra-pao",
    status: "generated",
    name: "Pad kra pao",
    kind: "rice",
    description: "Minced pork stir-fried with chili and holy basil, over rice",
    sentences: {
      male: { ...maleLine, thai: "ผัดกะเพราหมูสับ ไม่ใส่พริก เพิ่มไข่ดาว ครับ" },
      female: { ...femaleStatementLine, thai: "ผัดกะเพราหมูสับ ไม่ใส่พริก เพิ่มไข่ดาว ค่ะ" },
    },
    ...overrides,
  };
}

interface PackOverrides extends Record<string, unknown> {
  readonly phrases?: readonly Record<string, unknown>[];
}

/** A pack whose Topic holds all its phrases in one Scene, unless `topic` says otherwise. */
export function pack({ phrases = [phraseCard()], ...overrides }: PackOverrides = {}) {
  const ids = phrases.map(({ id }) => id);
  const best = phrases.find(({ status }) => status !== "placeholder") ?? phrases[0];
  return {
    id: "pack",
    automatedChecksPassed: true,
    spotCheck: null,
    isWhole: true,
    ...(ids.length === 0
      ? {}
      : { topic: topic({ scenes: [scene({ phrases: ids })], bestKnown: best?.id }) }),
    phrases,
    prices: [priceItem()],
    dishes: [dish()],
    ...overrides,
  };
}

export function topic(overrides: TopicOverrides = {}) {
  const scenes = overrides.scenes ?? [scene()];
  return {
    title: "Getting around",
    access: "free",
    story: "You take a taxi to the market.",
    cultureNotes: [],
    scenes,
    bestKnown: scenes[0]?.phrases[0],
    ...overrides,
  };
}

interface TopicOverrides extends Record<string, unknown> {
  readonly scenes?: readonly BuiltScene[];
}

interface BuiltScene {
  readonly id: string;
  readonly title: string;
  readonly phrases: readonly unknown[];
}

export function scene(overrides: Partial<BuiltScene> = {}): BuiltScene {
  return { id: "in-the-taxi", title: "In the taxi", phrases: ["pull-over"], ...overrides };
}

/** Every card of the catalog, in the order of its list. */
export async function cardsOf(catalog: ContentCatalog): Promise<readonly TopicPhrase[]> {
  const cards = await Promise.all(catalog.phrases.map(({ id }) => catalog.getPhrase(id)));
  return cards.filter((card) => card !== undefined);
}

export function withParticle(line: object, particle: Particle) {
  return { ...line, particle };
}
