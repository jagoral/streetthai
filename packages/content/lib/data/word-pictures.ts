/**
 * The words that have a Moving Picture: the picture, how the words sound, and what they must mean in the line, because
 * "go" and "too much" sound the same. Several words have a plus between their meanings. In a line with more than one
 * of them, the picture that stands first here is the one the line is about.
 */
export const wordPictures = [
  ["word-go-to-the-sea", "bpai/mid tá/high-lee/mid", "go + sea"],
  ["word-travel", "bpai/mid tîao/falling", "go + sightsee"],
  ["word-go-to-cafes", "bpai/mid kaa/mid-fêe/falling", "go + café"],
  ["word-walk-around-markets", "dəən/mid dtà/low-làat/low", "walk + market"],
  ["word-listening-to-music", "fang/mid pleeng/mid", "listen + song"],
  ["word-watching-films", "duu/mid nǎng/rising", "watch + film"],
  ["word-watch-series", "duu/mid sii/mid-rîi/falling", "watch + series"],
  ["word-sing", "rɔ́ɔng/high pleeng/mid", "sing + song"],
  ["word-football", "dtè/low bɔn/mid", "kick + ball"],
  ["word-football", "lên/falling fút/high-bɔn/mid", "play + football"],
  ["word-watch-football", "duu/mid bɔn/mid", "watch + football"],
  ["word-do-muay-thai", "dtɔ̀i/low muai/mid", "punch + boxing"],
  ["word-watch-muay-thai", "duu/mid muai/mid", "watch + boxing"],
  ["word-go-to-the-gym", "bpai/mid yim/mid", "go + gym"],
  ["word-swim", "wâai/falling-náam/high", "swim"],
  ["word-yoga", "lên/falling yoo/mid-ká/high", "play + yoga"],
  ["word-hike", "dəən/mid bpàa/low", "walk + forest"],
  ["word-play-games", "lên/falling geem/mid", "play + game"],
  ["word-cooking", "tam/mid aa/mid-hǎan/rising", "make + food"],
  ["word-reading", "àan/low nǎng/rising-sʉ̌ʉ/rising", "read + book"],
  ["word-taking-photos", "tàai/low rûup/falling", "take + photo"],
  ["word-run", "wîng/falling", "run"],

  ["word-hungry", "hǐu/rising", "hungry"],
  ["word-full", "ìm/low", "full"],
  ["word-spicy", "pèt/low", "spicy"],
  ["word-tasty", "à/low-rɔ̀i/low", "delicious"],
  ["word-tired", "nʉ̀ai/low", "tired"],
  ["word-rain", "fǒn/rising", "rain"],
  ["word-hot-weather", "rɔ́ɔn/high", "hot"],
  ["word-happy", "dii/mid-jai/mid", "glad"],
  ["as-a-gift", "fàak/low", "as a gift"],
  ["hello", "sà/low-wàt/low-dii/mid", "hello"],

  ["word-do-sleep", "nɔɔn/mid", "sleep"],
  ["word-do-wake-up", "dtʉ̀ʉn/low", "wake up"],
  ["word-do-eat", "gin/mid", "eat"],
  ["word-do-drink", "dʉ̀ʉm/low", "drink"],
  ["word-do-buy", "sʉ́ʉ/high", "buy"],
  ["word-do-sit", "nâng/falling", "sit"],
  ["word-do-work", "tam/mid-ngaan/mid", "work"],
  ["word-do-wait", "rɔɔ/mid", "wait"],
  ["word-do-walk", "dəən/mid", "walk"],

  ["word-big", "yài/low", "big"],
  ["word-small", "lék/high", "small"],
  ["word-long-length", "yaao/mid", "long"],
  ["word-short-length", "sân/falling", "short"],
  ["word-heavy", "nàk/low", "heavy"],
  ["word-light-weight", "bao/mid", "light"],
  ["word-new", "mài/low", "new"],
  ["word-old-things", "gào/low", "old"],
  ["word-fast", "reo/mid", "fast"],
  ["word-slow", "cháa/high", "slowly"],
  ["word-slow", "cháa/high", "slow"],

  ["word-is-near", "glâi/falling", "near"],
  ["word-is-far", "glai/mid", "far"],
  ["word-is-cheap", "tùuk/low", "cheap"],
  ["word-is-expensive", "pɛɛng/mid", "expensive"],
  ["word-is-quiet", "ngîap/falling", "quiet"],
  ["word-is-noisy", "sǐang/rising-dang/mid", "noisy"],
  ["word-is-the-same", "mʉ̌an/rising-gan/mid", "the same"],
  ["word-is-different", "dtàang/low-gan/mid", "different"],
  ["word-is-strong", "kɛ̌ng/rising-rɛɛng/mid", "strong"],
  ["word-is-weak", "ɔ̀ɔn/low-ɛɛ/mid", "weak"],

  ["word-left-side", "sáai/high", "left"],
  ["word-right-side", "kwǎa/rising", "right"],
  ["word-in-front", "kâang/falling-nâa/falling", "in front"],
  ["word-behind", "kâang/falling-lǎng/rising", "behind"],
  ["word-next-to", "kâang/falling-kâang/falling", "next to"],
  ["word-opposite", "dtrong/mid-kâam/falling", "opposite"],
  ["word-inside", "kâang/falling-nai/mid", "inside"],
  ["word-outside", "kâang/falling-nɔ̂ɔk/falling", "outside"],
  ["word-upstairs", "kâang/falling-bon/mid", "above"],
  ["word-upstairs", "kâang/falling-bon/mid", "upstairs"],
  ["word-downstairs", "kâang/falling-lâang/falling", "below"],
  ["word-downstairs", "kâang/falling-lâang/falling", "downstairs"],
  ["word-over-there", "dtrong/mid-nóon/high", "over there"],
  ["word-here", "dtrong/mid-níi/high", "here"],

  ["home", "bâan/falling", "home"],
  ["word-do-like", "chɔ̂ɔp/falling", "like"],
  ["word-do-go", "bpai/mid", "go"],
  ["word-do-come", "maa/mid", "come"],
] as const satisfies readonly (readonly [picture: string, sounds: string, meaning: string])[];

/** Words that say something else together than each of them alone, so none of them has its picture there. */
export const sayingsWithoutPicture: readonly string[] = [
  "sàng/low à/low-rai/mid bpai/mid",
  "ao/mid glàp/low bâan/falling",
  "sà/low-wàt/low-dii/mid bpii/mid mài/low",
];

/** "Not", "not very", "less", and "stop" as the rain does. */
export const denials: readonly string[] = [
  "mâi/falling",
  "mâi/falling-kɔ̂i/falling",
  "nɔ́ɔi/high",
  "yùt/low",
];

/** After it a line says something new, which is no longer denied. */
export const but = "dtɛ̀ɛ/low";
