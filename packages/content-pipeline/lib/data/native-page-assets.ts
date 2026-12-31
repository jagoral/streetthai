export const nativePageCss = `
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;color-scheme:light}
html.dark{color-scheme:dark}
body{margin:0;background:var(--st-color-background);color:var(--st-color-foreground);font:16px/1.5 var(--st-font-interface)}
[lang=th],.thai{font-family:var(--st-font-thai)}
h1,h2,h3,p{margin:0}
button,input,textarea{font:inherit;color:inherit}
button{min-height:44px;padding:8px 18px;border:0;border-radius:22px;background:var(--st-color-secondary);color:var(--st-color-secondary-foreground);cursor:pointer;touch-action:manipulation}
button:disabled{opacity:.45;cursor:default}
button.main{background:var(--st-color-primary);color:var(--st-color-primary-foreground);font-weight:600}
button.quiet{background:none;color:var(--st-color-muted-foreground);padding:8px 12px}
button[aria-pressed=true]{background:var(--st-color-primary);color:var(--st-color-primary-foreground)}
:focus-visible{outline:3px solid var(--st-color-ring);outline-offset:2px}
input[type=text],textarea{width:100%;border:1px solid var(--st-color-input);border-radius:12px;padding:10px 14px;background:var(--st-color-card);font-size:18px;line-height:1.6}
label{display:grid;gap:6px}
.muted,.label{color:var(--st-color-muted-foreground)}
.label{font-size:14px}
.problem{color:var(--st-color-destructive)}
.when{margin-top:4px}
.notice{padding:12px 16px;border-radius:14px;background:var(--st-color-muted)}
.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}

.start{max-width:600px;margin:0 auto;padding:12px 20px 60px;display:grid;gap:18px}
.starts{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.starts button{min-height:56px;font-size:18px;border-radius:28px}
.start h1{font-size:32px;line-height:1.25;font-weight:600}
.start header{display:flex;justify-content:flex-end}

.top{position:sticky;top:0;z-index:2;display:flex;gap:8px;align-items:center;padding:8px 16px;background:var(--st-color-background);box-shadow:0 1px 0 var(--st-color-border)}
.top .where{flex:1;min-width:0}
.top .where b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}
.top .where span{font-size:14px;color:var(--st-color-muted-foreground);font-variant-numeric:tabular-nums}
.bar{height:4px;background:var(--st-color-muted)}
.bar i{display:block;height:100%;background:var(--st-color-ring)}
.shell{display:grid;grid-template-columns:minmax(0,1fr)}
.side{display:none}
dialog .sets{min-width:min(520px,calc(100vw - 72px))}
.sets>div>button{display:flex}
.sets button{display:flex;width:100%;gap:8px;text-align:left;background:none;border-radius:12px;padding:8px 12px;align-items:center}
.sets button:hover{background:var(--st-color-muted)}
.sets button[aria-current=true]{background:var(--st-color-secondary);font-weight:600}
.sets button span:first-child{flex:1;min-width:0}
.sets .n{font-size:14px;color:var(--st-color-muted-foreground);font-variant-numeric:tabular-nums}
.sets ul{list-style:none;margin:0 0 8px;padding:0 0 0 12px}
.sets li button{font-size:15px;min-height:44px}

main{max-width:760px;width:100%;margin:0 auto;padding:20px 16px 150px;display:grid;gap:18px;align-content:start}
.card{display:grid;gap:18px;padding:24px;border-radius:20px;background:var(--st-color-card)}
.card h2{font-size:22px;line-height:1.35;font-weight:500}
.line{display:grid;gap:6px}
.line .thai{font-size:32px;line-height:1.6;font-weight:500}
.sound{display:flex;flex-wrap:wrap;gap:4px 16px;font:600 24px/1.35 var(--st-font-sound)}
.sound small{display:block;font:400 14px/1.35 var(--st-font-interface);color:var(--st-color-muted-foreground)}
.reply .thai{font-size:24px}.reply .sound{font-size:19px}
.reply{display:grid;gap:10px;padding:16px;border-radius:16px;background:var(--st-color-muted)}
.reply button.play{background:var(--st-color-card)}
.tone-mid{color:var(--st-tone-mid)}.tone-low{color:var(--st-tone-low)}.tone-falling{color:var(--st-tone-falling)}.tone-high{color:var(--st-tone-high)}.tone-rising{color:var(--st-tone-rising)}
.play{display:inline-flex;gap:8px;align-items:center}
.play svg{width:16px;height:16px;fill:currentColor}
.play.on{background:var(--st-color-primary)!important;color:var(--st-color-primary-foreground)}
.play .tick{font-size:14px}
.question{display:grid;gap:4px;padding:14px 16px;border-radius:14px;background:var(--st-color-secondary)}
.wrongs{display:grid;gap:10px;padding:20px;border-radius:20px;background:var(--st-color-card)}
.kind{display:grid;gap:12px}
.kind>button{justify-self:stretch;text-align:left;border-radius:14px;min-height:50px}
.fields{display:grid;gap:14px;padding:4px 4px 12px}
.pick{font:600 20px/1.3 var(--st-font-sound);border-radius:12px;padding:8px 12px}
.pick[aria-pressed=true]{outline:3px solid var(--st-color-ring);outline-offset:1px}
.choices button{padding:8px 14px}
.choices button,.kind .play{background:var(--st-color-muted)}
.choices button[aria-pressed=true]{background:var(--st-color-primary)}
.actions{position:fixed;left:0;right:0;bottom:0;z-index:3;padding:10px 16px calc(12px + env(safe-area-inset-bottom));background:var(--st-color-background);box-shadow:0 -1px 0 var(--st-color-border)}
.actions>div{max-width:728px;margin:0 auto;display:flex;flex-wrap:nowrap;gap:8px;align-items:stretch}
.actions button{min-height:58px;border-radius:29px}
.actions .main{flex:1.4;font-size:19px;line-height:1.2}
.actions .main small{display:block;font-weight:400;font-size:13px}
.actions .no{flex:1;line-height:1.2}
.actions .problem{display:block;max-width:728px;margin:0 auto 8px}
dialog{border:0;border-radius:20px;padding:24px;max-width:min(620px,calc(100vw - 24px));background:var(--st-color-popover);color:var(--st-color-popover-foreground)}
dialog::backdrop{background:var(--st-color-overlay)}
dialog>div{display:grid;gap:16px}
.check{display:flex;gap:12px;align-items:flex-start}
.check input{width:24px;height:24px;flex:none;accent-color:var(--st-color-primary)}
.check b,.check .muted{display:block}
.check b{font-weight:600}
.heading{padding:16px 12px 4px}
dialog h2{font-size:22px;font-weight:600}
dialog h3{font-size:16px;font-weight:600}
dl{display:grid;grid-template-columns:repeat(auto-fill,minmax(116px,1fr));gap:6px 12px;margin:0}
dl div{display:flex;gap:10px;align-items:baseline}
dt{font:600 18px/1.5 var(--st-font-sound)}
dd{margin:0;font-family:var(--st-font-thai)}
.done{padding:48px 0;display:grid;gap:18px;justify-items:start}
.done h1{font-size:28px}
.settings{gap:8px 28px;padding:0 8px;color:var(--st-color-muted-foreground)}
.settings label{min-height:44px;align-items:center;cursor:pointer}
.polite{color:var(--st-color-muted-foreground)}
.wrongs{scroll-margin-top:80px}
.sets .language button{width:auto;font-weight:400}
.keys{font-size:14px}
@media (pointer:coarse){.keys{display:none}}
[tabindex="-1"]:focus:not(:focus-visible){outline:none}
label .thai{display:block}
#more{display:block;min-height:36px;margin:0 auto 8px;padding:4px 16px;font-size:14px}
#more[hidden]{display:none}
.head{display:flex;gap:12px;justify-content:space-between;align-items:flex-start}
dialog ol{margin:0;padding-left:22px}
.thai,h2,p{overflow-wrap:anywhere}
button{max-width:100%}
.about{position:sticky;top:64px;z-index:1;margin:-20px -20px 0;padding:14px 20px 8px;background:var(--st-color-card);border-radius:20px 20px 0 0}
.about .thai,.fields .thai{font-size:22px;font-weight:500;line-height:1.6}
@media (min-width:1000px){
.shell{grid-template-columns:300px minmax(0,1fr)}
.side{display:block;position:sticky;top:64px;height:calc(100vh - 64px);overflow:auto;padding:12px 12px 40px}
.top .menu{display:none}
.actions{left:300px}
}
@media (max-width:300px),(max-height:420px){
.top,.actions,.about{position:static}
.top,.actions>div{flex-wrap:wrap}
.actions .main,.actions .no{flex:1 1 100%}
main{padding:8px 4px 20px}
.card,.wrongs,.reply{padding:12px 10px}
.about{margin:0;padding:0}
.top .where{flex-basis:100%}
.settings label{min-width:0}
}
@media (max-width:480px){
.top{padding:8px}.top button{padding:8px 12px}
main{padding:12px 8px 150px}.card{padding:18px 16px}
.line .thai{font-size:28px}
.actions{padding-left:8px;padding-right:8px}
.actions .quiet{padding:8px 6px}
}
`;

/** Runs in the reader's browser: shows a card, plays it, keeps the answers and builds the exported file. */
export const nativePageScript = `
"use strict";
const { topics } = JSON.parse(document.getElementById("cards").textContent);
const allWords = JSON.parse(document.getElementById("words").textContent);
const app = document.getElementById("app");
const player = document.getElementById("player");
const storeKey = "thai review";
const toneNames = ["mid", "low", "falling", "high", "rising"];
const clipFaults = ["badTone", "badWord", "unclear", "cut", "unnatural"];
document.documentElement.classList.toggle("dark", matchMedia("(prefers-color-scheme: dark)").matches);

const topicName = ({ title }) => title[saved.lang];
const cards = topics.flatMap((topic) => topic.items.map((card) => ({ ...card, topic })));
const cardOf = new Map(cards.map((card) => [card.id, card]));

let saved = { reader: "", lang: navigator.language.startsWith("th") ? "th" : "en", auto: true, slow: false, spelling: false, shortcuts: true, drafts: {}, unsent: false, answers: {}, heard: {} };
let keeps = true;
function readStore() {
  const stored = localStorage.getItem(storeKey);
  if (stored !== null) saved = { ...saved, ...JSON.parse(stored) };
}
try { readStore(); localStorage.setItem(storeKey, JSON.stringify(saved)); } catch { keeps = false; }
function keep() {
  try { localStorage.setItem(storeKey, JSON.stringify(saved)); keeps = true; } catch { keeps = false; }
}
addEventListener("storage", (event) => { if (event.key === storeKey && event.newValue !== null) { try { readStore(); } catch {} } });
addEventListener("beforeunload", (event) => { if (saved.unsent) event.preventDefault(); });

const t = (key) => allWords[saved.lang][key];
const english = (key) => allWords.en[key];

/* A mark counts only for the text and the recordings it was given for, so a newer page asks again only about what changed. */
const stampOf = (card) => [card.textHash, card.replyMeaningsHash ?? "", ...clipsOf(card).map(({ url }) => url.slice(-16))].join(" ");
function answerOf(card) {
  const answer = saved.answers[card.id];
  return answer !== undefined && answer.stamp === stampOf(card) ? answer : null;
}
const isWrong = (card) => { const answer = answerOf(card); return answer !== null && Object.keys(answer.wrong).some((kind) => kind !== "note"); };
function clipsOf(card) {
  const places = [{ name: "phrase", lines: card.lines }, ...card.replies.map(({ lines }, index) => ({ name: "answer", number: index + 1, lines }))];
  return places.flatMap(({ name, number, lines }) => lines.flatMap(({ voices }) => voices.flatMap(({ voice, clip }) => clip === null ? [] : [{ name, number, voice, url: clip }])));
}
const placeName = ({ name, number }, say) => say(name) + (number === undefined ? "" : " " + number);
const clipName = (clip, say) => placeName(clip, say) + ", " + say(clip.voice === "male" ? "man" : "woman").toLowerCase();

/* Rounds of ten, so that a friend with five minutes finishes something. Each round mixes what we ask about
   with other cards, the free ones first. The name decides where somebody starts, so that friends don't
   all check the same cards. */
const roundSize = 10;
const questionsOf = (card) => [...card.questions, ...(saved.auto ? card.listenFor : []), ...(saved.spelling ? card.toneQuestions : [])];
const isUnheard = (card) => saved.auto && card.listenFor.length > 0 && phraseClips(card).some((url) => !answerOf(card).verdict.clips.some((clip) => clip.url === url));
const isLeft = (card) => { const answer = answerOf(card); return answer === null || (saved.spelling && !answer.spelling) || (isUnheard(card) && !answer.sound); };
/* One from each group in turn, so that cards of one kind never stand in a row. */
function inTurn(found, groupOf) {
  const groups = [...Map.groupBy(found, groupOf).values()].map((group) => [...group]);
  const mixed = [];
  while (mixed.length < found.length) for (const group of groups) if (group.length > 0) mixed.push(group.shift());
  return mixed;
}
function rounds() {
  const isAsked = (card) => questionsOf(card).length > 0;
  const asked = inTurn(cards.filter(isAsked), (card) => questionsOf(card)[0].en.slice(0, 24));
  const free = inTurn(cards.filter((card) => !isAsked(card) && card.topic.isFree), ({ topic }) => topic);
  const others = inTurn(cards.filter((card) => !isAsked(card) && !card.topic.isFree), ({ topic }) => topic);
  const all = [];
  while (asked.length + free.length + others.length > 0) {
    const some = [free.splice(0, 3), asked.splice(0, 3), others.splice(0, 4)];
    const round = inTurn(some.flat(), (card) => some.findIndex((pile) => pile.includes(card)));
    all.push(round.map(({ id }) => id));
  }
  const first = Math.min(all.length, 15);
  const start = [...saved.reader.toLowerCase()].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)) % 9973, 7) % first;
  const order = [...all.slice(start, first), ...all.slice(0, start), ...all.slice(first)].flat();
  return Array.from({ length: Math.ceil(order.length / roundSize) }, (_, at) => order.slice(at * roundSize, (at + 1) * roundSize));
}
const nextRound = () => rounds().find((ids) => ids.some((id) => isLeft(cardOf.get(id))));

let view = { name: "start", id: null, list: null, draft: null, problem: "" };

function el(tag, options, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(options || {})) {
    if (value === undefined || value === false || value === null) continue;
    if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...children.flat(Infinity).filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}
const button = (label, onclick, options) => el("button", { type: "button", onclick, ...options }, label);
const pressed = (label, isOn, onclick, options) => button(label, onclick, { "aria-pressed": String(isOn), ...options });
/* English stays English for a screen reader, also on the Thai page. */
const inEnglish = (tag, options, ...children) => el(tag, { lang: "en", ...options }, ...children);
const icon = (isOn) => {
  const holder = el("span", { "aria-hidden": "true" });
  holder.innerHTML = isOn ? '<svg viewBox="0 0 16 16"><rect x="3" y="3" width="10" height="10" rx="1"/></svg>' : '<svg viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5z"/></svg>';
  return holder;
};
function area(label, value, oninput, options) {
  const box = el("textarea", { rows: "2", oninput: (event) => oninput(event.target.value), ...options });
  box.value = value;
  return el("label", {}, el("span", {}, label), box);
}

/* Sound */
let queue = [];
let playing = null;
let hasFailed = false;
function stop() { queue = []; playing = null; player.pause(); showPlaying(); }
function playUrls(urls) { queue = urls.slice(1); playing = urls[0] ?? null; hasFailed = false; showPlaying(); if (playing !== null) sound(playing); }
function sound(url) {
  player.src = url;
  player.playbackRate = saved.slow ? 0.7 : 1;
  player.play().catch((error) => { if (url === playing && error.name !== "AbortError") { if (error.name === "NotAllowedError") stop(); else failed(); } });
}
function failed() { stop(); hasFailed = true; showPlaying(); }
player.addEventListener("ended", () => {
  if (playing === null) return;
  saved.heard[playing] = 1;
  keep();
  playing = queue.shift() ?? null;
  if (playing !== null) sound(playing);
  showPlaying();
});
player.addEventListener("error", () => { if (playing !== null) failed(); });
function playButton(url, label, spoken) {
  const press = (event) => { if (playing === url) stop(); else playUrls([url]); if (event.detail > 0) document.querySelector("article h2")?.focus({ preventScroll: true }); };
  return button([icon(false), label === "" ? null : el("span", {}, label), el("span", { class: "tick", "aria-hidden": "true" })], press, { class: "play", "data-url": url, "data-name": t("listen") + ": " + spoken });
}
function showPlaying() {
  for (const each of document.querySelectorAll("[data-url]")) {
    const isOn = each.dataset.url === playing;
    const isHeard = saved.heard[each.dataset.url];
    each.classList.toggle("on", isOn);
    each.setAttribute("aria-pressed", String(isOn));
    each.setAttribute("aria-label", each.dataset.name + (isHeard ? ", " + t("heardIt") : ""));
    each.firstChild.replaceWith(icon(isOn));
    each.querySelector(".tick").textContent = isHeard ? "✓" : "";
  }
  const trouble = document.getElementById("trouble");
  if (trouble) trouble.textContent = hasFailed ? t("clipFailed") : "";
}
function preload(card) {
  if (card === undefined) return;
  for (const { url } of clipsOf(card).slice(0, 2)) { const early = new Audio(); early.preload = "auto"; early.src = url; }
}

/* Moving between cards */
const phraseClips = (card) => card.lines.flatMap(({ voices }) => voices.flatMap(({ clip }) => clip === null ? [] : [clip]));
/* What somebody began to write about a card stays until they mark it, also after Cancel, Back or a reload. */
function draftOf(id) {
  const draft = saved.drafts[id];
  return draft !== undefined && draft.stamp === stampOf(cardOf.get(id)) ? draft.wrong : null;
}
/* What somebody wrote about a card, finished or not. Enter opens it again and never replaces it with Correct. */
const reportOf = (id) => draftOf(id) ?? structuredClone(answerOf(cardOf.get(id))?.wrong ?? {});
const isBegun = (id) => Object.keys(reportOf(id)).length > 0;
function keepDraft() { if (view.draft !== null) { saved.drafts[view.id] = { stamp: stampOf(cardOf.get(view.id)), wrong: view.draft }; keep(); } }
let openedAt = 0;
function open(id, list, name) {
  stop();
  closeDialogs();
  openedAt = performance.now();
  const card = cardOf.get(id);
  const answer = answerOf(card);
  const isMarked = answer !== null && Object.keys(answer.wrong).length > 0;
  hasFailed = false;
  view = { name: "card", id, list, title: name, draft: isMarked ? reportOf(id) : null, problem: "" };
  render();
  scrollTo(0, 0);
  document.querySelector("article h2").focus({ preventScroll: true });
  watchEnd();
  if (saved.auto && answer === null) playUrls(phraseClips(card));
  preload(cardOf.get(list[list.indexOf(id) + 1]));
}
/* Says so while the end of a long card was not on the screen yet. */
let endWatcher = null;
function watchEnd() {
  endWatcher?.disconnect();
  const end = document.getElementById("trouble");
  endWatcher = new IntersectionObserver(([{ isIntersecting }]) => {
    const more = document.getElementById("more");
    if (more) more.hidden = isIntersecting || view.draft !== null;
    if (isIntersecting) endWatcher.disconnect();
  }, { rootMargin: "0px 0px -90px 0px" });
  endWatcher.observe(end);
}
function openList(ids, name) { open(ids.find((id) => isLeft(cardOf.get(id))) ?? ids[0], ids, name); }
function move(step) {
  const id = view.list[view.list.indexOf(view.id) + step];
  if (id !== undefined) open(id, view.list, view.title);
  else if (step > 0) finish();
}
const skip = () => move(1);
const back = () => move(-1);
function finish() { stop(); closeDialogs(); view = { name: "done", id: null, list: null, title: null, draft: null, problem: "", count: view.list.filter((id) => answerOf(cardOf.get(id)) !== null).length }; render(); scrollTo(0, 0); document.querySelector("h1").focus(); }
function begin() {
  const round = nextRound();
  if (round) openList(round, null);
  else { view.list = []; finish(); }
}
function answer(wrong) {
  const card = cardOf.get(view.id);
  saved.answers[card.id] = { stamp: stampOf(card), wrong, spelling: saved.spelling, sound: saved.auto, at: Date.now() };
  saved.answers[card.id].verdict = verdictOf(card);
  saved.unsent = true;
  delete saved.drafts[card.id];
  keep();
  skip();
}
function correct() { answer({}); }
function openWrong() {
  stop();
  view.draft = reportOf(view.id);
  render();
  document.querySelector(".wrongs").scrollIntoView({ block: "start" });
  document.querySelector(".kind button").focus({ preventScroll: true });
}
function closeWrong() { view.draft = null; view.problem = ""; render(); document.getElementById("wrong").focus({ preventScroll: true }); watchEnd(); }
function saveWrong() {
  const { draft } = view;
  const filled = (text) => typeof text === "string" && text.trim() !== "";
  const problem =
    Object.keys(draft).length === 0 ? "needKind"
    : draft.say && !Object.values(draft.say).some(filled) ? "needSay"
    : draft.clip && Object.keys(draft.clip.urls).length === 0 ? "needClip"
    : draft.spell && !filled(draft.spell.text) && (Object.keys(draft.spell.picks).length === 0 || Object.entries(draft.spell.picks).some(([key, picks]) => picks.length === 0 || (picks.includes("otherSound") && !filled(draft.spell.other[key])))) ? "needSpell"
    : "note" in draft && !filled(draft.note) ? "needNote"
    : "";
  view.problem = problem;
  if (problem === "") answer(draft);
  else { const shown = document.getElementById("problem"); shown.textContent = t(problem); }
}

/* The card */
const polite = /(ครับ|ค่ะ|คะ)$/;
const nameOf = (voice) => t(voice === "male" ? "man" : "woman");
/* A man and a woman mostly differ only in the polite word, so one row shows both endings. */
function sharedStem([his, hers]) {
  if (hers === undefined || !polite.test(his.thai) || !polite.test(hers.thai)) return null;
  const stem = his.thai.replace(polite, "");
  const spelled = ({ words }) => JSON.stringify(words.slice(0, -1));
  return stem === hers.thai.replace(polite, "") && spelled(his) === spelled(hers) ? stem : null;
}
function lineNodes(lines, isReply) {
  const stem = sharedStem(lines);
  if (stem === null) return lines.map((line) => lineNode(line.thai, line.words, null, line.wordMeanings, line.voices, lines.length > 1, isReply));
  const [his, hers] = lines;
  return lineNode([stem, el("span", { class: "polite" }, his.thai.slice(stem.length) + " / " + hers.thai.slice(stem.length))], his.words, hers.words.at(-1), his.wordMeanings, [...his.voices, ...hers.voices], false, isReply);
}
function lineNode(thai, words, herEnding, wordMeanings, voices, showVoice, isReply) {
  const syllables = (word) => word.flatMap(({ soundSpelling, tone }, at) => [at === 0 ? null : "-", el("span", { class: "tone-" + tone }, soundSpelling)]);
  const spelled = words.map((word, index) =>
    el("span", {}, syllables(word), herEnding !== null && index === words.length - 1 ? [" / ", syllables(herEnding)] : null,
      wordMeanings[index] === undefined ? null : inEnglish("small", {}, wordMeanings[index])));
  const meanings = !isReply && wordMeanings.length > 1 ? inEnglish("p", { class: "label" }, wordMeanings.join(" · ")) : null;
  const plays = voices.map(({ voice, clip }) => clip === null ? (showVoice ? el("span", { class: "label" }, nameOf(voice)) : null) : playButton(clip, nameOf(voice), nameOf(voice)));
  return el("div", { class: "line" }, el("p", { class: "thai", lang: "th" }, thai), saved.spelling ? el("p", { class: "sound" }, spelled) : meanings, el("div", { class: "row" }, plays));
}
function cardNode(card) {
  return el("article", { class: "card", "data-id": card.id },
    questionsOf(card).length === 0 ? null : el("div", { class: "question" }, el("b", {}, t("notSure")), questionsOf(card).map((question) => el("p", {}, question[saved.lang]))),
    el("div", {}, inEnglish("h2", { tabindex: "-1", "aria-describedby": "place" }, card.meaning), card.saidWhen === null ? null : el("p", { class: "when" }, el("span", { class: "label" }, t("saidWhen") + ": "), card.saidWhen[saved.lang])),
    lineNodes(card.lines, false),
    clipsOf(card).length === 0 ? el("p", { class: "notice" }, t("noClip")) : null,
    card.replies.length === 0 ? null : el("p", { class: "label" }, t("answers")),
    card.replies.map((reply, index) => el("section", { class: "reply" }, el("p", {}, (index + 1) + ". ", inEnglish("span", {}, reply.meaning)), lineNodes(reply.lines, true))),
    card.tip === null ? null : el("p", {}, el("span", { class: "label" }, t("tip") + ": "), inEnglish("span", {}, card.tip)),
    el("p", { class: "problem", id: "trouble", role: "status" }));
}

/* What is wrong */
function kindNode(kind, label, start, fields) {
  const { draft } = view;
  const isOn = kind in draft;
  const toggle = () => { if (isOn) delete draft[kind]; else draft[kind] = start(); view.problem = ""; redrawWrongs(isOn ? null : kind); };
  return el("div", { class: "kind", "data-kind": kind }, pressed(label, isOn, toggle), isOn ? el("div", { class: "fields" }, fields()) : null);
}
/* Draws the form again. The focus stays on the button that was pressed, or goes to the first field of a new part. */
function redrawWrongs(opened) {
  const buttonsOf = () => [...document.querySelectorAll(".wrongs button")];
  const placeOf = (node) => node.closest("[data-kind]")?.dataset.kind + "|" + (node.dataset.key ?? node.textContent);
  const here = buttonsOf().find((each) => each === document.activeElement);
  const place = here && placeOf(here);
  keepDraft();
  document.querySelector(".wrongs").replaceWith(wrongsNode(cardOf.get(view.id)));
  showPlaying();
  document.getElementById("problem").textContent = "";
  const field = opened && document.querySelector('[data-kind="' + opened + '"] .fields textarea:first-of-type, [data-kind="' + opened + '"] .fields button');
  (field || buttonsOf().find((each) => placeOf(each) === place))?.focus({ preventScroll: !field });
}
/* The lines whose syllables can be marked. What a man and a woman share stands there once. */
function spelledLines(place) {
  if (sharedStem(place.lines) === null) return place.lines.map((line, lineAt) => ({ line, voices: line.voices, voice: place.lines.length === 1 ? null : line.voices[0].voice, syllables: line.words.flat().map((syllable, at) => ({ ...syllable, lineAt, at })) }));
  const [his, hers] = place.lines;
  const count = hers.words.flat().length;
  const ending = hers.words.at(-1).map((syllable, index) => ({ ...syllable, lineAt: 1, at: count - hers.words.at(-1).length + index }));
  return [{ line: his, voices: [...his.voices, ...hers.voices], voice: null, syllables: [...his.words.flat().map((syllable, at) => ({ ...syllable, lineAt: 0, at })), ...ending] }];
}
function wrongsNode(card) {
  const { draft } = view;
  const places = [{ key: "phrase", name: "phrase", lines: card.lines }, ...card.replies.map(({ lines }, index) => ({ key: "answer " + (index + 1), name: "answer", number: index + 1, lines }))];
  const text = (kind, label) => () => area(t(label), draft[kind], (value) => { draft[kind] = value; });
  const sayFields = () => [
    places.length === 1 ? null : el("div", { class: "row choices" }, el("span", {}, t("sayWhich")), places.map((place) => pressed(placeName(place, t), place.key in draft.say, () => { if (place.key in draft.say) delete draft.say[place.key]; else draft.say[place.key] = ""; redrawWrongs("say"); }))),
    places.filter(({ key }) => key in draft.say).map((place) => area([place.key === "phrase" ? null : el("span", { class: "thai", lang: "th" }, place.lines[0].thai), el("span", {}, (places.length === 1 ? "" : placeName(place, t) + ": ") + t("sayHow"))], draft.say[place.key], (value) => { draft.say[place.key] = value; }, { lang: "th" })),
  ];
  const clipFields = () => [
    el("p", {}, t("clipWhich")),
    clipsOf(card).map((clip) => {
      const chosen = draft.clip.urls[clip.url];
      const toggle = () => { if (chosen) delete draft.clip.urls[clip.url]; else draft.clip.urls[clip.url] = []; redrawWrongs(); };
      return el("div", { class: "fields" }, el("div", { class: "row" }, pressed(clipName(clip, t), chosen !== undefined, toggle, { "data-clip": clip.url }), playButton(clip.url, "", clipName(clip, t))),
        chosen === undefined ? null : el("div", { class: "row choices" }, clipFaults.map((fault) => pressed(t(fault), chosen.includes(fault), () => { draft.clip.urls[clip.url] = chosen.includes(fault) ? chosen.filter((each) => each !== fault) : [...chosen, fault]; redrawWrongs(); }, { "data-key": clip.url + fault }))));
    }),
    area(t("explain"), draft.clip.text, (value) => { draft.clip.text = value; }),
  ];
  const spellFields = () => [
    el("p", {}, t("spellHow")),
    places.flatMap((place) => spelledLines(place).map(({ line, voice, voices, syllables }) => el("div", { class: "fields" },
      el("div", { class: "row" }, el("span", { class: "thai", lang: "th" }, line.thai), voice === null ? null : el("span", { class: "label" }, nameOf(voice)), voices.map(({ voice: who, clip }) => clip === null ? null : playButton(clip, nameOf(who), placeName(place, t) + ", " + nameOf(who)))),
      el("div", { class: "row" }, syllables.map(({ soundSpelling, tone, lineAt, at }) => {
        const key = [place.key, lineAt, at].join("/");
        const isOn = key in draft.spell.picks;
        return pressed(soundSpelling, isOn, () => { if (isOn) delete draft.spell.picks[key]; else draft.spell.picks[key] = []; redrawWrongs(); }, { class: "pick tone-" + tone, "data-key": key });
      })),
      syllables.map(({ soundSpelling, tone: now, lineAt, at }) => {
        const key = [place.key, lineAt, at].join("/");
        const picks = draft.spell.picks[key];
        if (picks === undefined) return null;
        const choose = (value, group) => { const rest = picks.filter((each) => !group.includes(each)); draft.spell.picks[key] = picks.includes(value) ? rest : [...rest, value]; redrawWrongs(); };
        const choice = (value, group) => pressed(t(value), picks.includes(value), () => choose(value, group), { "data-key": key + value, disabled: value === now });
        return el("div", { class: "row choices", role: "group", "aria-label": soundSpelling }, el("b", { class: "sound" }, soundSpelling + " →"),
          toneNames.map((tone) => choice(tone, toneNames)), ["short", "long"].map((length) => choice(length, ["short", "long"])), choice("otherSound", ["otherSound"]),
          !picks.includes("otherSound") ? null : area(t("howSounds"), draft.spell.other[key] ?? "", (value) => { draft.spell.other[key] = value; }, { rows: "1" }));
      })))),
    area(t("explain"), draft.spell.text, (value) => { draft.spell.text = value; }),
  ];
  return el("section", { class: "wrongs", "aria-label": t("wrong"), oninput: () => { keepDraft(); document.getElementById("problem").textContent = ""; } },
    el("div", { class: "about" }, el("p", { class: "thai", lang: "th" }, card.lines[0].thai), inEnglish("p", { class: "label" }, card.meaning)),
    el("h3", {}, t("what")),
    kindNode("say", t("say"), () => (questionsOf(card).length > 0 && places.length > 1 ? {} : { phrase: "" }), sayFields),
    clipsOf(card).length === 0 ? null : kindNode("clip", t("clip"), () => ({ urls: {}, text: "" }), clipFields),
    !saved.spelling ? null : kindNode("spell", t("spell"), () => ({ picks: {}, other: {}, text: "" }), spellFields),
    kindNode("meaning", t("meaning"), () => "", text("meaning", "explainMeaning")),
    card.tip === null ? null : kindNode("tip", t("tipWrong"), () => "", text("tip", "explainTip")),
    card.replyMeaningsHash === null || !saved.spelling ? null : kindNode("words", t("words"), () => "", text("words", "explainWords")),
    Object.keys(draft).some((kind) => kind !== "note") && !("note" in draft) ? null : kindNode("note", t("note"), () => "", text("note", "comment")));
}

/* The screens */
function render() {
  document.documentElement.lang = saved.lang;
  document.title = t("title");
  app.replaceChildren(...(view.name === "start" ? startScreen() : workScreen()));
  showPlaying();
}
const languageButton = () => button(t("other"), () => { saved.lang = saved.lang === "en" ? "th" : "en"; keep(); closeDialogs(); render(); }, { lang: saved.lang === "en" ? "th" : "en", class: "quiet" });
/* Each person keeps their own answers, so that a file never holds those of somebody else. */
const placeOf = (name) => storeKey + " of " + name;
function hasPlace(reader) { try { return localStorage.getItem(placeOf(reader)) !== null; } catch { return false; } }
function changePerson(reader) {
  const { answers, heard, drafts, unsent } = saved;
  try {
    localStorage.setItem(placeOf(saved.reader), JSON.stringify({ answers, heard, drafts, unsent }));
    saved = { ...saved, answers: {}, heard: {}, drafts: {}, unsent: false, ...JSON.parse(localStorage.getItem(placeOf(reader)) ?? "{}") };
  } catch { saved = { ...saved, answers: {}, heard: {}, drafts: {}, unsent: false }; }
}
function startScreen() {
  const count = cards.filter((card) => answerOf(card) !== null).length;
  const problem = el("p", { class: "problem", role: "alert" });
  const name = el("input", { type: "text", id: "reader", maxlength: "40", autocomplete: "name", value: saved.reader });
  const file = el("input", { type: "file", accept: ".json,.txt", hidden: true, onchange: async (event) => { problem.textContent = ""; try { resume(await event.target.files[0].text()); } catch { problem.textContent = t("badFile"); } } });
  const spelling = el("input", { type: "checkbox", id: "spelling", checked: saved.spelling });
  const begins = (hasSound) => {
    const reader = name.value.trim();
    if (reader === "") { problem.textContent = t("needName"); name.focus(); return; }
    const start = () => { saved.reader = reader; saved.spelling = spelling.checked; saved.auto = hasSound; keep(); begin(); };
    if (saved.reader === "" || saved.reader === reader) { start(); return; }
    const startAsOther = () => { changePerson(reader); start(); };
    if (Object.keys(saved.answers).length === 0 || hasPlace(reader)) { startAsOther(); return; }
    showDialog(el("h2", {}, t("whoseAnswers") + " " + saved.reader), el("div", { class: "row" },
      button(t("mine"), start, { id: "mine" }), button(t("notMine"), startAsOther, { id: "not-mine" })));
  };
  const submit = (event) => { event.preventDefault(); begins(true); };
  return [el("form", { class: "start", onsubmit: submit },
    el("header", {}, languageButton()),
    el("h1", {}, t("hello")), el("p", {}, t("intro")),
    el("label", {}, el("span", {}, t("initials")), name),
    el("label", { class: "check" }, spelling, el("span", {}, el("b", {}, t("spellingToo")), el("span", { class: "muted" }, t("spellingWhy")))),
    problem,
    count === 0 ? null : el("p", { class: "label" }, t("sendCount") + ": " + count),
    el("div", { class: "starts" }, el("button", { type: "submit", class: "main" }, t("start")), button(t("startSilent"), () => begins(false), { id: "silent" })),
    el("p", { class: keeps ? "muted" : "notice" }, t(keeps ? "keeps" : "noKeep")),
    el("div", { class: "row" }, button(t("guide"), guide), button(t("resume"), () => file.click()), file))];
}
function workScreen() {
  const card = cardOf.get(view.id);
  const bar = el("i", {});
  const at = card ? view.list.indexOf(card.id) : 1;
  const size = card ? view.list.length : 1;
  bar.style.width = (100 * at) / size + "%";
  return [
    el("header", { class: "top" },
      button(t("allCards"), () => showDialog(setsNode()), { class: "menu", "aria-haspopup": "dialog" }),
      el("div", { class: "where" }, card ? [el("b", { id: "place" }, at + 1 + " / " + size), el("span", {}, view.title ?? topicName(card.topic))] : null),
      Object.keys(saved.answers).length === 0 || !card ? null : button(t("send"), sendDialog, { id: "send" })),
    el("div", { class: "bar" }, bar),
    el("div", { class: "shell" }, el("div", { class: "side" }, setsNode()), card ? el("main", {}, cardNode(card), view.draft === null ? null : wrongsNode(card), settings(card)) : doneNode()),
    card ? actions() : "",
  ];
}
function settings(card) {
  const toggle = (key, label, onchange) => el("label", { class: "check" }, el("input", { type: "checkbox", id: key, checked: saved[key], onchange: (event) => { saved[key] = event.target.checked; keep(); onchange(); } }), el("span", {}, t(label)));
  return el("div", { class: "row settings" },
    clipsOf(card).length === 0 ? null : [
      toggle("auto", "auto", () => (saved.auto ? playUrls(phraseClips(card)) : stop())),
      toggle("slow", "slow", () => { player.playbackRate = saved.slow ? 0.7 : 1; })],
    el("div", { class: "keys" }, toggle("shortcuts", "shortcuts", () => {})),
    saved.spelling ? button(t("guide"), guide, { class: "quiet" }) : null);
}
function actions() {
  const isAsked = questionsOf(cardOf.get(view.id)).length > 0;
  const problem = el("p", { class: "problem", id: "problem", role: "alert" }, view.problem ? t(view.problem) : "");
  const more = button(t("moreBelow") + " ↓", () => document.getElementById("trouble").scrollIntoView({ block: "center" }), { id: "more", hidden: true });
  return el("div", { class: "actions" }, more, problem, el("div", {}, view.draft === null
    ? [button(t("back"), back, { class: "quiet", disabled: view.list.indexOf(view.id) === 0 }), isBegun(view.id)
      ? [button(t("correct"), correct, { class: "no", id: "correct" }), button(t("finishReport"), openWrong, { class: "main", id: "wrong" })]
      : [button(t(isAsked ? "noWrong" : "wrong"), openWrong, { class: "no", id: "wrong" }), button(t(isAsked ? "yesCorrect" : "correct"), correct, { class: "main", id: "correct" })], button(t("skip"), skip, { class: "quiet" })]
    : [button(t("cancel"), closeWrong, { class: "no" }), button(t("save"), saveWrong, { class: "main", id: "save" })]));
}
function setsNode() {
  const wrong = cards.filter(isWrong).map(({ id }) => id);
  const row = (label, count, onclick, isCurrent) => button([el("span", {}, label), el("span", { class: "n" }, count)], onclick, { "aria-current": isCurrent ? "true" : undefined });
  const mark = (card) => (draftOf(card.id) !== null && Object.keys(draftOf(card.id)).length > 0 ? "…" : isWrong(card) ? "✗" : answerOf(card) !== null ? "✓" : "");
  const round = view.title === null && view.list;
  const list = (ids, name) => el("ul", {}, ids.map((id) => cardOf.get(id)).map((card) => el("li", {}, row(inEnglish("span", {}, card.meaning), mark(card), () => open(card.id, ids, name), card.id === view.id))));
  return el("nav", { class: "sets", "aria-label": t("allCards") },
    el("div", { class: "language" }, languageButton()),
    row(t("thisRound"), "", begin, false), round ? list(view.list, null) : null,
    wrong.length === 0 ? null : row(t("wrongList"), String(wrong.length), () => open(wrong[0], wrong, t("wrongList")), false),
    el("p", { class: "label heading" }, t("byTopic")),
    topics.map((topic) => {
      const { items } = topic;
      const title = topicName(topic);
      const ids = items.map(({ id }) => id);
      const count = ids.filter((id) => answerOf(cardOf.get(id)) !== null).length;
      return el("div", {}, row(title, count + " / " + ids.length, () => openList(ids, title), false), view.title === title ? list(ids, title) : null);
    }));
}
function doneNode() {
  const isMore = nextRound() !== undefined;
  const total = cards.filter((card) => answerOf(card) !== null).length;
  return el("main", {}, el("div", { class: "done" },
    el("h1", { tabindex: "-1" }, isMore ? t("setDone") : t("allDone")), el("p", {}, t(isMore ? "setDoneText" : "allDoneText")), el("p", { class: "muted" }, t("sendCount") + ": " + total),
    el("div", { class: "row" }, button(t("send"), sendDialog, { class: "main", id: "send" }), isMore ? button(t("nextSet"), begin, { id: "next-set" }) : null)));
}

/* Dialogs */
function closeDialogs() { for (const dialog of document.querySelectorAll("dialog")) dialog.close(); }
function showDialog(...children) {
  stop();
  const title = children[0].tagName === "H2" ? children.shift() : el("h2", {}, t("allCards"));
  const dialog = el("dialog", { "aria-label": title.textContent, onclose: () => dialog.remove() }, el("div", {}, el("div", { class: "head" }, title, el("form", { method: "dialog" }, el("button", {}, t("close")))), children));
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}
const guideTones = [["a", "mid", "กา"], ["à", "low", "ก่า"], ["â", "falling", "ก้า"], ["á", "high", "ก๊า"], ["ǎ", "rising", "ก๋า"]];
const guideConsonants = [["bp", "ป"], ["p", "ผ พ ภ"], ["b", "บ"], ["dt", "ต ฏ"], ["t", "ถ ท ธ ฐ ฑ ฒ"], ["d", "ด ฎ"], ["g", "ก"], ["k", "ข ค ฆ"], ["j", "จ"], ["ch", "ฉ ช ฌ"], ["ng", "ง"], ["y", "ย ญ"]];
const guideVowels = [["a · aa", "อะ · อา"], ["i · ii", "อิ · อี"], ["ʉ · ʉʉ", "อึ · อือ"], ["u · uu", "อุ · อู"], ["e · ee", "เอะ · เอ"], ["ɛ · ɛɛ", "แอะ · แอ"], ["o · oo", "โอะ · โอ"], ["ɔ · ɔɔ", "เอาะ · ออ"], ["ə · əə", "เออะ · เออ"], ["ia", "เอีย"], ["ʉa", "เอือ"], ["ua", "อัว"], ["ai · aai", "ไอ · อาย"], ["ao · aao", "เอา · อาว"]];
const guideFinals = [["-p", "แม่กบ"], ["-t", "แม่กด"], ["-k", "แม่กก"]];
function guide() {
  const table = (rows) => el("dl", {}, rows.map(([sound, thai]) => el("div", {}, el("dt", {}, sound), el("dd", { lang: "th" }, thai))));
  showDialog(el("h2", {}, t("guide")), el("p", {}, t("guideIntro")),
    el("h3", {}, t("tones")), el("dl", {}, guideTones.map(([sound, tone, thai]) => el("div", {}, el("dt", { class: "tone-" + tone }, "g" + sound + "a"), el("dd", { lang: "th" }, thai + " · " + t(tone))))),
    el("h3", {}, t("consonants")), table(guideConsonants), el("h3", {}, t("finals")), table(guideFinals), el("h3", {}, t("vowels")), table(guideVowels));
}
function noteOf(card, wrong) {
  const lines = [];
  const add = (label, text) => { const said = (text ?? "").trim(); lines.push(label + (said === "" ? "" : ": " + said)); };
  for (const [place, text] of Object.entries(wrong.say ?? {})) if (text.trim() !== "") add("Say instead (" + place + ")", text);
  if (wrong.clip) {
    for (const clip of clipsOf(card)) if (wrong.clip.urls[clip.url]) add("Recording (" + clipName(clip, english) + ")", wrong.clip.urls[clip.url].map(english).join(", ") || "wrong");
    if (wrong.clip.text.trim() !== "") add("About the recording", wrong.clip.text);
  }
  if (wrong.spell) {
    for (const [key, picks] of Object.entries(wrong.spell.picks)) {
      const [place, lineAt, at] = key.split("/");
      const lines = place === "phrase" ? card.lines : card.replies[Number(place.split(" ")[1]) - 1].lines;
      const line = lines[Number(lineAt)];
      add("Sound Spelling (" + place + (lines.length === 1 || (sharedStem(lines) !== null && Number(at) < line.words.slice(0, -1).flat().length) ? "" : ", " + line.voices[0].voice) + ", syllable " + (Number(at) + 1) + ")", line.words.flat()[Number(at)].soundSpelling + " → " + ([...picks.map(english), wrong.spell.other[key]].filter(Boolean).join(", ") || "wrong"));
    }
    if (wrong.spell.text.trim() !== "") add("About the Sound Spelling", wrong.spell.text);
  }
  if ("meaning" in wrong) add("The English is wrong", wrong.meaning);
  if ("tip" in wrong) add("The tip is not true", wrong.tip);
  if ("words" in wrong) add("A Word Meaning of an answer is wrong", wrong.words);
  if ("note" in wrong) add("Comment", wrong.note);
  return lines.length === 0 ? null : lines.join("\\n");
}
function verdictOf(card) {
  const { wrong, spelling } = answerOf(card);
  const mark = (...kinds) => (kinds.some((kind) => kind in wrong) ? "no" : "ok");
  return {
    id: card.id,
    textHash: card.textHash,
    marks: { thai: mark("say", "meaning"), soundSpelling: "spell" in wrong ? "no" : spelling ? "ok" : "unread", tip: mark("tip") },
    replyMeanings: card.replyMeaningsHash === null || !(spelling || "words" in wrong) ? null : { hash: card.replyMeaningsHash, mark: mark("words") },
    clips: clipsOf(card).flatMap(({ url }) => wrong.clip?.urls[url] ? [{ url, mark: "no" }] : saved.heard[url] ? [{ url, mark: "ok" }] : []),
    note: noteOf(card, wrong),
  };
}
function answerFile() {
  const now = new Date();
  const date = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const { answers, heard } = saved;
  const text = JSON.stringify({ kind: "native-verdicts", reader: saved.reader, date, verdicts: Object.values(answers).flatMap(({ verdict }) => verdict ?? []), work: { answers, heard } });
  const name = "thai-review-" + saved.reader.replace(/[^\\p{L}\\p{M}\\p{N}]+/gu, "-") + "-" + date;
  return { text, name };
}
function resume(text) {
  const { kind, reader, work } = JSON.parse(text);
  if (kind !== "native-verdicts" || typeof work?.answers !== "object") throw new TypeError("not an answer file");
  if (saved.reader !== "" && saved.reader !== reader) changePerson(reader);
  saved.reader = reader;
  for (const [id, answer] of Object.entries(work.answers)) if (!(saved.answers[id]?.at >= answer.at)) saved.answers[id] = answer;
  saved.heard = { ...work.heard, ...saved.heard };
  keep();
  render();
}
function sendDialog() {
  const count = Object.keys(saved.answers).length;
  if (count === 0) { showDialog(el("h2", {}, t("send")), el("p", {}, t("nothing"))); return; }
  const { text, name } = answerFile();
  const status = el("p", { role: "status" });
  const href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const files = [new File([text], name + ".txt", { type: "text/plain" })];
  const canShare = navigator.canShare?.({ files }) === true && matchMedia("(pointer: coarse)").matches;
  const sent = () => { saved.unsent = false; keep(); };
  const download = el("a", { href, download: name + ".json", id: "download", "data-file": text, hidden: true });
  const found = cards.filter((card) => answerOf(card)?.verdict.note);
  const summary = [saved.reader + ": " + count + " checked, " + cards.filter(isWrong).length + " wrong", ...found.map((card) => "\\n" + card.meaning + " — " + card.lines[0].thai + "\\n" + answerOf(card).verdict.note)].join("\\n");
  const copy = () => navigator.clipboard.writeText(summary).then(() => { status.textContent = t("copied"); }, () => {});
  showDialog(el("h2", {}, t("send")),
    el("p", {}, t("sendCount") + ": " + count + " · " + t("sendWrong") + ": " + cards.filter(isWrong).length),
    canShare ? null : el("ol", {}, el("li", {}, t("sendStep1")), el("li", {}, t("sendStep2"))), el("p", { class: canShare ? undefined : "muted" }, t(canShare ? "shareText" : "sendText")),
    el("div", { class: "row" },
      canShare ? button(t("share"), () => navigator.share({ files }).then(sent, () => {}), { class: "main" }) : null,
      button(t("download"), () => { download.click(); sent(); status.textContent = t("saved"); }, { class: canShare ? undefined : "main" }), download,
      button(t("copy"), copy)),
    status);
}

addEventListener("keydown", (event) => {
  if (view.name !== "card" || document.querySelector("dialog[open]") || event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
  const isTyping = event.target.matches("textarea, input[type=text]");
  if (event.key === "Escape" && view.draft !== null) { closeWrong(); return; }
  if (isTyping || !saved.shortcuts || matchMedia("(pointer: coarse)").matches || event.target.matches("input")) return;
  const isOnButton = event.target.matches("button") && event.target.id !== "correct";
  if (event.key === " " && !isOnButton) { event.preventDefault(); if (playing === null) playUrls(phraseClips(cardOf.get(view.id))); else stop(); }
  else if (event.key === "ArrowLeft" && view.draft === null) back();
  else if (view.draft === null && event.key === "Enter" && !isOnButton) { event.preventDefault(); if (performance.now() - openedAt > 400) { if (isBegun(view.id)) openWrong(); else correct(); } }
  else if (/^[1-9]$/.test(event.key)) { const clip = clipsOf(cardOf.get(view.id))[Number(event.key) - 1]; if (clip) playUrls([clip.url]); }
  else if (view.draft === null && event.code === "KeyX") { event.preventDefault(); openWrong(); }
});
render();
`;
