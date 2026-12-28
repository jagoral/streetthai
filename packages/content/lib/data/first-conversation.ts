/** The Topic whose page opens the first conversation. It holds the lines about work. */
export const conversationTopic = "introducing-yourself";

/** The title of `conversationTopic`, for sentences that tell a Learner where the conversation is. */
export const conversationTopicTitle = "Getting to know people";

/** The Topic that holds "Hello!" and the lines about names and countries. */
export const helloTopic = "greetings";

/** The title of `helloTopic`. After the conversation its page has the way back to it, and a Learner looks there first. */
export const helloTopicTitle = "First words";

/** The phrases that the first conversation cannot do without. */
export const conversationPhrases = {
  hello: "hello",
  myName: "my-name-sam",
  askName: "whats-your-name",
  askWork: "what-do-you-do",
  niceToMeetYou: "nice-to-meet-you",
  /** The example for a Learner whose country has no line. */
  exampleCountry: "from-uk",
} as const;

/**
 * What the neighbour says back: the Reply Variant of a phrase, by its place. Reply Variants have no
 * Word Meanings in their pack, so those of these three are here.
 */
export const conversationReplies = {
  beeName: { to: "whats-your-name", place: 0, wordMeanings: ["name", "Bee"] },
  askCountry: { to: "my-name-sam", place: 1, wordMeanings: ["come", "from", "where"] },
  niceToMeetYouToo: { to: "nice-to-meet-you", place: 0, wordMeanings: ["likewise"] },
} as const;

/**
 * The countries to choose from, in the order they are shown: five of the owner's choice, then by the alphabet.
 * One without both clips is left out.
 */
export const conversationCountries = [
  "from-uk",
  "from-the-us",
  "from-poland",
  "from-australia",
  "from-germany",
  "from-canada",
  "from-france",
  "from-india",
  "from-japan",
] as const;

/**
 * The countries behind "Another country", in the order of the alphabet. One without both clips is left out.
 */
export const moreConversationCountries = [
  "from-austria",
  "from-belgium",
  "from-china",
  "from-denmark",
  "from-finland",
  "from-ireland",
  "from-israel",
  "from-italy",
  "from-south-korea",
  "from-malaysia",
  "from-the-netherlands",
  "from-new-zealand",
  "from-norway",
  "from-the-philippines",
  "from-russia",
  "from-singapore",
  "from-spain",
  "from-sweden",
  "from-switzerland",
] as const;

/** What the Learner may say about their work, in the order it is shown. */
export const conversationOccupations = [
  "work-online",
  "work-at-a-company",
  "studying",
  "retired",
  "on-holiday",
] as const;

/**
 * The jobs behind "Another job", in the order they are shown. One without both clips is left out. Most are whole
 * lines among the words of `conversationTopic`, as the countries are among those of `helloTopic`, and have no page.
 */
export const moreConversationOccupations = [
  "im-a-nurse",
  "im-a-doctor",
  "im-an-engineer",
  "im-a-teacher",
  "im-a-programmer",
  "im-a-chef",
  "my-own-business",
] as const;
