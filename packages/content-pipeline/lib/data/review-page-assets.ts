export const reviewPageCss = `
*{box-sizing:border-box}
body{margin:0;background:var(--st-color-background);color:var(--st-color-foreground);font:16px/1.4 var(--st-font-interface)}
header{position:sticky;top:0;z-index:1;display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;padding:12px max(16px,calc(50vw - 420px));background:var(--st-color-background);box-shadow:0 1px 0 var(--st-color-border)}
h1{font-size:18px;font-weight:600;margin:0}
h2{font-size:24px;font-weight:500;letter-spacing:-.02em;margin:0}
h3{font-size:18px;font-weight:500;margin:0}
p{margin:0}
main,#how,#exported,#export-problem{max-width:872px;margin:0 auto;padding:0 16px}
#progress{margin-right:auto;color:var(--st-color-muted-foreground);font-variant-numeric:tabular-nums}
#export-problem{color:var(--st-color-destructive)}
#how{padding-top:16px;color:var(--st-color-muted-foreground)}
#exported{padding-top:16px}
[data-all-good]{justify-self:start}
textarea{display:block;width:100%;margin-top:4px;font:13px/1.4 ui-monospace,monospace}
input:not([type]),textarea{border:1px solid var(--st-color-input);border-radius:10px;padding:8px 10px;background:var(--st-color-card);color:inherit;font-size:16px}
button{min-height:44px;padding:0 16px;border:0;border-radius:22px;background:var(--st-color-secondary);color:var(--st-color-secondary-foreground);font:inherit;cursor:pointer}
button.main{background:var(--st-color-primary);color:var(--st-color-primary-foreground)}
:focus-visible{outline:2px solid var(--st-color-ring);outline-offset:2px}
.topic{padding:32px 0}
.topic-head{display:flex;gap:12px;align-items:center;margin-bottom:12px}
.topic-head span{color:var(--st-color-muted-foreground);margin-right:auto}
article{display:grid;gap:10px;margin-bottom:12px;padding:20px;border-radius:20px;background:var(--st-color-card)}
article[hidden]{display:none}
.tags{display:flex;flex-wrap:wrap;gap:6px}
.tags:empty{display:none}
.tags span{padding:2px 10px;border-radius:12px;background:var(--st-color-muted);color:var(--st-color-muted-foreground);font-size:13px}
.sound{display:flex;flex-wrap:wrap;gap:4px 16px;font:600 28px/1.3 var(--st-font-sound)}
.word small{display:block;font:400 13px/1.3 var(--st-font-interface);color:var(--st-color-muted-foreground)}
.thai,[lang=th]{font:20px/1.7 var(--st-font-thai)}
.tone-mid{color:var(--st-tone-mid)}.tone-low{color:var(--st-tone-low)}.tone-falling{color:var(--st-tone-falling)}.tone-high{color:var(--st-tone-high)}.tone-rising{color:var(--st-tone-rising)}
.label,legend{color:var(--st-color-muted-foreground);font-size:14px}
.reply,.old{display:grid;gap:4px;padding:12px 16px;border-radius:14px;background:var(--st-color-muted)}
.reply .sound{font-size:20px}
.blocked{color:var(--st-color-destructive)}
fieldset{display:grid;gap:10px;min-width:0;margin:6px 0 0;padding:0;border:0}
legend{padding:0 0 6px}
.choices{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.choices>span{min-width:140px}
.choices label{position:relative}
.choices input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}
.choices label span{display:block;padding:10px 18px;border-radius:22px;background:var(--st-color-secondary);color:var(--st-color-secondary-foreground)}
.choices input:checked+span{background:var(--st-color-primary);color:var(--st-color-primary-foreground)}
.choices input:focus-visible+span{outline:2px solid var(--st-color-ring);outline-offset:2px}
.choices input:disabled+span{opacity:.45}
.note{display:flex;gap:10px;align-items:center}
.note input{flex:1;min-width:0}
`;

/** Runs in the reader's browser: counts what is marked, keeps a draft and builds the exported file. */
export const reviewPageScript = `
const { page, reader } = document.body.dataset;
const isOwner = reader === "owner";
const articles = [...document.querySelectorAll("article")];
const byId = (id) => document.getElementById(id);
const draftKey = "review " + page;
document.documentElement.classList.toggle("dark", matchMedia("(prefers-color-scheme: dark)").matches);

const noteOf = (article) => article.querySelector("[data-note]").value.trim() || null;
function answerOf(article) {
  const chosen = [...article.querySelectorAll("input[type=radio]:checked")];
  const answer = { id: article.dataset.id, textHash: article.dataset.hash || null };
  if (isOwner) {
    const [choice] = chosen;
    const isOld = choice === undefined || ("current" in choice.dataset && !("touched" in article.dataset));
    return isOld ? null : { ...answer, decision: choice.value, note: noteOf(article) };
  }
  if (chosen.length < article.querySelectorAll(".choices").length) return null;
  const { replyMeanings, ...marks } = Object.fromEntries(chosen.map((input) => [input.dataset.part, input.value]));
  const { replies: hash } = article.dataset;
  return { ...answer, marks, replyMeanings: hash ? { hash, mark: replyMeanings } : null, note: noteOf(article) };
}
const isDone = (article) => article.querySelector("input[data-current]:checked") !== null || answerOf(article) !== null;

function refresh() {
  const done = articles.filter(isDone).length;
  byId("progress").textContent = done + " of " + articles.length + " marked";
  for (const article of articles) article.hidden = byId("only-open").checked && isDone(article);
  byId("exported").hidden = true;
}
function keepDraft() {
  try { localStorage.setItem(draftKey, JSON.stringify(articles.map(answerOf).filter(Boolean))); } catch {}
}
function restoreDraft() {
  let draft = [];
  try { draft = JSON.parse(localStorage.getItem(draftKey) ?? "[]"); } catch {}
  for (const { id, decision, marks, replyMeanings, note } of draft) {
    const article = articles.find((candidate) => candidate.dataset.id === id);
    if (article === undefined) continue;
    article.dataset.touched = "";
    for (const input of article.querySelectorAll("input[type=radio]")) {
      if (!input.disabled) input.checked = input.value === (isOwner ? decision : { ...marks, replyMeanings: replyMeanings?.mark }[input.dataset.part]);
    }
    article.querySelector("[data-note]").value = note ?? "";
  }
}

document.querySelector("main").addEventListener("input", (event) => {
  event.target.closest("article").dataset.touched = "";
  keepDraft();
  if (event.target.type === "radio" && !byId("only-open").checked) refresh();
});
byId("only-open").addEventListener("change", refresh);
for (const button of document.querySelectorAll("[data-rest]")) {
  button.addEventListener("click", () => {
    for (const article of button.closest(".topic").querySelectorAll("article")) {
      if (isDone(article)) continue;
      for (const input of article.querySelectorAll("input[value=approve]:not(:disabled)")) {
        input.checked = true;
        article.dataset.touched = "";
      }
    }
    keepDraft();
    refresh();
  });
}
for (const button of document.querySelectorAll("[data-all-good]")) {
  button.addEventListener("click", () => {
    const article = button.closest("article");
    for (const input of article.querySelectorAll("input[value=ok]")) input.checked = true;
    article.dataset.touched = "";
    keepDraft();
    refresh();
  });
}
byId("export").addEventListener("click", () => {
  const answers = articles.map(answerOf).filter(Boolean);
  const unexplained = answers.filter(({ decision, note }) => decision === "change" && note === null);
  const initials = isOwner ? "" : byId("reader").value.trim();
  const problem =
    answers.length === 0 ? "Nothing is marked yet."
    : unexplained.length > 0 ? "Say what to change in: " + unexplained.map(({ id }) => id).join(", ") + "."
    : !isOwner && initials === "" ? "Write your initials first."
    : "";
  byId("export-problem").textContent = problem;
  if (problem !== "") return;
  const now = new Date();
  const date = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const file = isOwner
    ? { kind: "owner-decisions", page, date, decisions: answers }
    : { kind: "native-verdicts", reader: initials, date, verdicts: answers };
  const text = JSON.stringify(file, null, 2);
  byId("export-text").value = text;
  byId("download").href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  byId("exported").hidden = false;
  byId("exported").scrollIntoView({ block: "center" });
});
restoreDraft();
refresh();
`;
