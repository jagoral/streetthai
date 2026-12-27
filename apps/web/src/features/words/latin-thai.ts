import { remembered } from "./remembered.ts";

/** What a Thai word that was typed in Latin letters leads to, by id, the best first. */
export interface LatinThai {
  readonly phrases?: readonly string[];
  readonly words?: readonly string[];
  /**
   * The ways that people write it, in one piece. `simplified` covers many more. The first is the one closest to
   * our Sound Spelling, and every line that it leads to has it in its sound.
   */
  readonly spellings: readonly string[];
}

/**
 * The well-known Thai words that a traveller has heard or read, such as "sawatdee". They are only searched and
 * never shown, because they are neither a translation nor our Sound Spelling. A food stands at the dishes
 * instead, and nothing on allergies ever stands here. A word with two meanings in Latin letters, such as "glai"
 * for near and far, is left out, and so is "ped", which is spicy and duck. An English word that begins like one hides it, as "pet" does, so "chai" stands
 * at the extra words too, because "chair" begins with it.
 */
export const latinThai: readonly LatinThai[] = [
  {
    phrases: ["hello"],
    spellings: [
      "sawatdi",
      "sawasdi",
      "sawadi",
      "swasdi",
      "swatdi",
      "sawaddi",
      "sawati",
      "swadi",
      "savadi",
    ],
  },
  { phrases: ["happy-new-year"], spellings: ["sawatdipimai", "sawasdipimai", "sawadipimai"] },
  {
    phrases: ["thank-you"],
    spellings: ["kopkun", "kobkun", "kapkun", "kabkun", "kawpkun", "korpkun", "korbkun"],
  },
  {
    phrases: ["thank-you-so-much"],
    spellings: ["kopkunmak", "kobkunmak", "kapkunmak", "kabkunmak", "kawpkunmak", "korpkunmak"],
  },
  {
    phrases: ["sorry"],
    spellings: [
      "kotot",
      "kotod",
      "kortot",
      "kortod",
      "kawtot",
      "kawtod",
      "kortort",
      "kotoht",
      "kortoht",
    ],
  },
  { phrases: ["no-worries"], spellings: ["maipenrai", "maibenrai", "maipenlai"] },
  {
    phrases: ["delicious", "really-really-delicious"],
    words: ["word-tasty"],
    spellings: ["aroi", "aloi", "aroimak", "aroimakmak", "aloimak"],
  },
  {
    phrases: ["im-good"],
    spellings: ["sabaidi", "sabai", "sabaidimai", "sabaisabai"],
  },
  { phrases: ["thats-right"], spellings: ["chai", "chaichai"] },
  { phrases: ["it-isnt"], spellings: ["maichai"] },
  { phrases: ["i-cant"], spellings: ["maidai", "tammaidai"] },
  { phrases: ["ok-can-do"], words: ["word-do-can"], spellings: ["dai"] },
  {
    phrases: ["how-much"],
    words: ["word-how-much"],
    spellings: ["taorai", "taolai", "towrai", "taurai"],
  },
  {
    phrases: ["how-much"],
    spellings: ["annitaorai", "nitaorai", "annitaolai", "annitowrai"],
  },
  {
    phrases: ["where-toilet"],
    spellings: ["hongnam", "hongnamyunai", "hongnamyutinai", "hawngnam", "hongnamtinai"],
  },
  {
    phrases: ["dont-understand"],
    spellings: ["maikaojai", "maikaochai", "maikowjai", "maikaujai"],
  },
  {
    phrases: ["i-understand", "do-you-understand"],
    words: ["word-do-understand"],
    spellings: ["kaojai", "kaochai", "kowjai", "kaujai"],
  },
  { phrases: ["not-spicy"], spellings: ["maipet", "maiped"] },
  { phrases: ["less-spicy"], spellings: ["petnoi", "petnitnoi", "pednoi", "pednitnoi"] },
  { words: ["word-spicy"], spellings: ["phet", "phetmak"] },
  { phrases: ["no-chili"], spellings: ["maisaiprik"] },
  { phrases: ["no-sugar"], spellings: ["maisainamtan"] },
  { phrases: ["less-sweet"], spellings: ["wannoi", "wannitnoi"] },
  { phrases: ["bottle-of-water"], spellings: ["namplao", "nampao", "namblao"] },
  { phrases: ["some-ice"], words: ["word-ice"], spellings: ["namkeng", "namkaeng"] },
  {
    phrases: ["check-bill", "bill-in-a-restaurant"],
    spellings: ["chekbin", "checkbin", "chekbil", "checkbil"],
  },
  { phrases: ["help-me"], spellings: ["chuaiduai", "chuaiduay", "chueiduei"] },
  { words: ["word-do-help"], spellings: ["chuai", "chuei"] },
  { phrases: ["speak-a-little-thai", "a-little-sad"], spellings: ["nitnoi", "nidnoi"] },
  {
    phrases: ["so-beautiful", "sea-is-beautiful"],
    spellings: ["suai", "suaimak", "suaimakmak"],
  },
  { phrases: ["so-cute"], spellings: ["narak", "narakmak", "nalak"] },
  { words: ["word-do-love"], spellings: ["rak"] },
  {
    phrases: ["that-was-fun", "is-it-fun", "because-its-fun"],
    spellings: ["sanuk", "sanukmak", "sanug"],
  },
  {
    phrases: ["bit-expensive"],
    words: ["word-is-expensive"],
    spellings: ["peng", "paeng", "paengmak", "pengmak", "paengpai"],
  },
  { phrases: ["lower-the-price"], spellings: ["lotdaimai", "loddaimai", "lotnoi", "lodnoi"] },
  { phrases: ["good-luck"], spellings: ["chokdi", "chogdi"] },
  { phrases: ["cheers"], spellings: ["chonkaeo", "chonkaew", "chongaew", "chongaeo", "chonkew"] },
  {
    phrases: ["whats-your-name"],
    spellings: ["chuarai", "chuearai", "cheuarai", "kunchuarai", "kunchuearai"],
  },
  {
    phrases: ["nice-to-meet-you"],
    spellings: ["yinditidairujak", "yinditidairuchak", "yindi", "yinditi"],
  },
  { phrases: ["where-off-to"], spellings: ["painai", "bainai", "bpainai"] },
  { words: ["word-where"], spellings: ["tinai"] },
  { words: ["word-what"], phrases: ["whats-this"], spellings: ["arai", "alai"] },
  { phrases: ["whats-this"], spellings: ["anniarai", "niarai"] },
  { phrases: ["sorry-what"], spellings: ["araina"] },
  { phrases: ["why"], words: ["word-why-question"], spellings: ["tammai"] },
  { phrases: ["dont-know"], spellings: ["mairu"] },
  { phrases: ["speak-slowly"], spellings: ["putchacha", "pudchacha", "chacha"] },
  { phrases: ["go-straight"], spellings: ["trongpai", "dtrongpai"] },
  {
    phrases: ["turn-left-here"],
    spellings: ["liaosai", "liawsai", "leosai", "liewsai", "lieosai"],
  },
  {
    phrases: ["turn-right-ahead"],
    spellings: ["liaokwa", "liawkwa", "leokwa", "liewkwa", "lieokwa"],
  },
  {
    phrases: ["not-yet-hungry"],
    words: ["word-hungry"],
    spellings: ["hiu", "hiw", "hiumak", "hiukao"],
  },
  {
    phrases: ["eaten-yet", "lets-go-eat"],
    spellings: ["ginkao", "kinkao", "ginkaow", "kinkaow"],
  },
  {
    words: ["word-travel"],
    phrases: ["on-holiday"],
    spellings: ["tiao", "paitiao", "paitiew", "tiew"],
  },
  {
    phrases: ["eaten-yet"],
    spellings: [
      "ginkaoruyang",
      "kinkaoruyang",
      "ginkaorueyang",
      "kinkaorueyang",
      "ginkaoreuyang",
      "kinkaoreuyang",
    ],
  },
  { phrases: ["do-you-understand"], spellings: ["kaojaimai", "kaochaimai", "kowjaimai"] },
  { phrases: ["is-it-fun"], spellings: ["sanukmai"] },
  { phrases: ["bottle-of-water"], words: ["word-water"], spellings: ["naam"] },
  { phrases: ["really"], spellings: ["jing", "jingjing", "chingching"] },
  { phrases: ["congratulations"], spellings: ["yindiduai"] },
  { phrases: ["see-you-later"], spellings: ["joegan", "jergan"] },
  { phrases: ["be-careful"], spellings: ["rawang"] },
];

/** The well-known Thai word that `text` is, with or without a polite word behind it, also in one piece with it. */
export const latinThaiFor = remembered((text: string): LatinThai | undefined => {
  const whole = simplified(text);
  return (
    bySpelling.get(whole) ??
    bySpelling.get(simplified(text.trim().replace(politeWords, ""))) ??
    bySpelling.get(whole.replace(politeEnd, ""))
  );
});

/**
 * One piece of small letters, in which the usual ways to write one sound are the same: "kh", "ph" and "th" are
 * "k", "p" and "t", a double letter is one, "ee" is "i", "oo" is "u", and "y" behind a vowel is "i".
 */
export function simplified(text: string): string {
  return text
    .normalize("NFD")
    .toLowerCase()
    .replaceAll(/[^a-z]/g, "")
    .replaceAll("ee", "i")
    .replaceAll("oo", "u")
    .replaceAll(/([kpt])h/g, "$1")
    .replaceAll(/(.)\1+/g, "$1")
    .replaceAll(/(?<=[aeou])y/g, "i");
}

/** "Krap", "khrub", "ka" and "na kha", as people write them after a space. */
const politeWords = /(?:\s+na)?\s+(?:kh?[rl]?[au]+[pb]|kh?a+|na)[\s.!?]*$/i;

/** The same at the end of one piece. */
const politeEnd = /(?:na)?(?:k[rl]?[au][pb]|ka)$/;

const bySpelling: ReadonlyMap<string, LatinThai> = new Map(
  latinThai.flatMap((one) => one.spellings.map((spelling) => [simplified(spelling), one] as const)),
);
