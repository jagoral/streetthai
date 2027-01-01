import { designTokensCss } from "@streetthai/ui";
import { reviewPageCss, reviewPageScript } from "./data/review-page-assets.ts";
import { decisionKinds, nativeMarkKinds, nativeParts } from "./parse/library-records.ts";
import type {
  ReviewEntry,
  ReviewPageData,
  ReviewTopic,
  SaidText,
  ShownLine,
} from "./review-page-data.ts";

/** One self-contained HTML page that shows the library and exports what its reader decides. */
export function renderReviewPage(data: ReviewPageData): string {
  const isOwner = data.reader === "owner";
  const title = isOwner ? "Library review" : "Native read";
  const count = data.topics.reduce((total, { items }) => total + items.length, 0);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>${designTokensCss}${reviewPageCss}</style>
</head>
<body data-page="${data.fingerprint}" data-reader="${data.reader}">
<header>
<h1>${title}</h1>
<p id="progress" role="status">0 of ${count} marked</p>
${isOwner ? "" : `<label>Your initials <input id="reader" autocomplete="off" maxlength="12"></label>`}
<label><input type="checkbox" id="only-open"> Only what is left</label>
<button type="button" id="export" class="main">Export</button>
</header>
<p id="how">${isOwner ? ownerHelp : nativeHelp}</p>
<section id="exported" hidden>
<p>Save this file and hand it over. Nothing is recorded until then.</p>
<p><a id="download" download="${isOwner ? "decisions" : "native-verdicts"}.json">Download the file</a></p>
<label>Or copy the text <textarea id="export-text" readonly rows="6"></textarea></label>
</section>
<p id="export-problem" role="alert"></p>
<main>
${data.topics.map((topic) => topicHtml(topic, isOwner)).join("\n")}
</main>
<script>${reviewPageScript}</script>
</body>
</html>
`;
}

function topicHtml({ id, title, items }: ReviewTopic, isOwner: boolean): string {
  return `<section class="topic" aria-labelledby="topic-${id}">
<div class="topic-head"><h2 id="topic-${id}">${escaped(title)}</h2><span>${items.length}</span>
${isOwner ? `<button type="button" data-rest>Approve the rest</button>` : ""}</div>
${items.map((entry) => entryHtml(entry, isOwner)).join("\n")}
</section>`;
}

function entryHtml(entry: ReviewEntry, isOwner: boolean): string {
  const { id, textHash, line, female, replies, meaning, speaker, intent, old } = entry;
  return `<article data-id="${escaped(id)}" data-hash="${textHash ?? ""}" data-replies="${entry.replyMeaningsHash ?? ""}" data-state="${entry.state}">
<h3>${escaped(meaning ?? intent)}</h3>
<p class="tags">${tags(isOwner ? entry : { ...entry, proposal: null })
    .map((tag) => `<span>${escaped(tag)}</span>`)
    .join("")}</p>
${line === null ? `<p class="missing">No Thai yet. The brief: ${escaped(intent)}</p>` : lineHtml(line)}
${female === null ? "" : `<p class="label">A woman says</p>${lineHtml(female)}`}
${fact("Said by", speaker)}
${meaning === null ? "" : fact("Brief", intent)}
${fact("Means, read blind", entry.backTranslation)}
${fact("Tip", entry.tip)}
${fact("Said when", entry.cue)}
${replies
  .map(
    (reply) =>
      `<div class="reply"><p class="label">They may say: ${escaped(reply.meaning)}</p>${lineHtml(reply)}${fact("Means, read blind", reply.backTranslation)}</div>`,
  )
  .join("\n")}
${old === null ? "" : oldHtml(old)}
${isOwner ? fact("Proposed", entry.proposal) : ""}
${isOwner ? fact("Blind reviewer", entry.review ?? "Not read yet.") : ""}
${fact("Tone check", entry.tones.length === 0 ? "Every tone follows from the letters." : entry.tones.join(" "))}
${fact("Native speaker", entry.native ?? (entry.mustBeRead.length === 0 ? "Not on the list." : `Must read it (${entry.mustBeRead.join(", ")}).`))}
${isOwner ? ownerControls(entry) : nativeControls(entry)}
</article>`;
}

function tags({
  isFree,
  state,
  mustBeRead,
  old,
  textHash,
  proposal,
}: ReviewEntry): readonly string[] {
  return [
    ...(isFree ? ["Free"] : []),
    ...(state === "undecided" ? [] : [state]),
    ...(old === null ? [] : ["Changed"]),
    ...(proposal === null ? [] : ["Proposal"]),
    ...(textHash === null ? ["No text"] : []),
    ...(mustBeRead.length > 0 ? ["Native reads"] : []),
  ];
}

function lineHtml({ thai, words, wordMeanings }: ShownLine): string {
  const spelled = words.map((word, index) => {
    const syllables = word
      .map(
        ({ soundSpelling, tone }) =>
          `<span class="tone-${tone}" title="${tone}">${escaped(soundSpelling)}</span>`,
      )
      .join("-");
    const meaning = wordMeanings[index];
    return `<span class="word">${syllables}${meaning === undefined ? "" : `<small>${escaped(meaning)}</small>`}</span>`;
  });
  return `<p class="sound">${spelled.join(" ")}</p><p class="thai" lang="th">${escaped(thai)}</p>`;
}

function oldHtml(said: SaidText): string {
  return `<div class="old"><p class="label">Before the change</p>${said.map((row) => `<p>${escaped(row)}</p>`).join("")}</div>`;
}

function fact(label: string, value: string | null): string {
  return value === null
    ? ""
    : `<p class="fact"><span class="label">${label}</span> ${escaped(value)}</p>`;
}

function ownerControls({ id, state, note, blockers }: ReviewEntry): string {
  const current = { undecided: "", approved: "approve", held: "hold", cut: "cut" }[state];
  return `<fieldset><legend>Your decision</legend>
<div class="choices">${decisionKinds
    .map((value) => {
      const isOff = value === "approve" && blockers.length > 0;
      const isOn = value === current;
      return `<label><input type="radio" name="${escaped(id)}" value="${value}"${isOff ? " disabled" : ""}${isOn ? " checked data-current" : ""}><span>${decisionLabels[value]}</span></label>`;
    })
    .join("")}</div>
${blockers.length === 0 ? "" : `<p class="blocked">Cannot be approved yet: ${escaped(blockers.join(" "))}</p>`}
<label class="note">Note <input data-note autocomplete="off" value="${escaped(note ?? "")}"></label></fieldset>`;
}

function nativeControls({ id, replyMeaningsHash }: ReviewEntry): string {
  const parts = replyMeaningsHash === null ? nativeParts : ([...nativeParts, replyPart] as const);
  return `<fieldset><legend>Is it right?</legend>
<button type="button" data-all-good>All good</button>
${parts
  .map(
    (part) =>
      `<div class="choices"><span>${partLabels[part]}</span>${nativeMarkKinds
        .map(
          (value) =>
            `<label><input type="radio" name="${escaped(`${id} ${part}`)}" data-part="${part}" value="${value}"><span>${value === "ok" ? "Good" : "No"}</span></label>`,
        )
        .join("")}</div>`,
  )
  .join("\n")}
<label class="note">What would you say? <input data-note autocomplete="off"></label></fieldset>`;
}

function escaped(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const ownerHelp =
  "Every item needs one decision. Hold and Cut are not recorded, and Change needs a note that says what to write. Look at the items with a Proposal first. Your marks stay in this browser until you export them.";

const nativeHelp =
  'Read each card as if a visitor said it to you today. "All good" marks the three parts at once. The Thai: would people say it here? The Sound Spelling: is every tone and every long or short vowel as you say it? The tip: is it true? The Word Meanings under the answers: does each word mean this here? If something is wrong, choose No and write what you would say. Your marks stay in this browser until you export them.';

const decisionLabels: Readonly<Record<(typeof decisionKinds)[number], string>> = {
  approve: "Approve",
  hold: "Hold",
  change: "Change",
  cut: "Cut",
};

/** Marked apart from the others, because a "no" to it refuses no line. */
const replyPart = "replyMeanings";

const partLabels: Readonly<Record<(typeof nativeParts)[number] | typeof replyPart, string>> = {
  thai: "The Thai",
  soundSpelling: "The Sound Spelling",
  tip: "The tip",
  replyMeanings: "The Word Meanings under the answers",
};
