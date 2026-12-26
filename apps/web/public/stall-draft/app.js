const { mine, theirs, tones, pics } = DATA;
const $ = (s) => document.querySelector(s);
const app = $("#app");
let me = localStorage.getItem("stall.me") || "male";
let round = +(localStorage.getItem("stall.round") || 0);
const THINGS = {
  coconut: ["coconut", "a coconut"],
  juice: ["orange juice", "an orange juice"],
  tea: ["iced tea", "an iced tea"],
  padthai: ["pad thai", "a pad thai"],
  mango: ["mango with sticky rice", "a mango with sticky rice"],
  satay: ["grilled pork on sticks", "grilled pork on sticks"],
};
const drinks = ["coconut", "juice", "tea"];
const food = ["padthai", "mango", "satay"];
const sum = (a) => a.reduce((x, y) => x + y, 0);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const mix = (a) =>
  a
    .map((x) => [Math.random(), x])
    .toSorted((x, y) => x[0] - y[0])
    .map((x) => x[1]);
const wait = (ms) =>
  new Promise((done) => {
    setTimeout(done, ms);
  });
const esc = (s) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);
const isPrice = (k) => /^\d+$/.test(k);
const fromMemory = () => round > 0;
/** Prices that the learner did not catch. One of them comes back on the next visit. */
let missed = JSON.parse(localStorage.getItem("stall.missed") || "[]");
function remember(price, caught) {
  missed = missed.filter((x) => x !== price);
  if (!caught) missed.push(price);
  localStorage.setItem("stall.missed", JSON.stringify(missed));
}
let S;
let lastPurse = "";

function open() {
  const purse = pick(
    [[20, 20, 20], [50, 20], [20, 20], [100]].filter((p) => p.join() !== lastPurse),
  );
  lastPurse = purse.join();
  const money = sum(purse);
  let prices;
  do prices = mix([20, 50, 100, 120]).slice(0, 3);
  while (
    !prices.some((x) => x <= money) ||
    !prices.some((x) => x > money) ||
    (missed.length > 0 && !prices.includes(missed[0]))
  );
  const kinds =
    round === 0
      ? drinks
      : round === 1
        ? food
        : [...mix(drinks).slice(0, 1), ...mix(food).slice(0, 2)];
  S = {
    purse,
    goods: mix(kinds).map((k, i) => ({ k, price: prices[i], help: 0, heard: false, known: false })),
    step: "hello",
    used: new Set(),
    put: new Set(),
  };
  draw();
}
const good = () => S.goods[S.at];
const spelled = (l) =>
  l.w
    .map(
      ([s, t, j]) =>
        `<s class="${j ? "j" : ""}" style="--c:var(--${t})">${esc(s)}${j ? "-" : ""}</s>`,
    )
    .join("");

/** The line over its strokes. `look`: words, strokes, or meant (each word over what it means). */
function lineOf(l, look = "words") {
  const groups = [];
  l.w.forEach((w, i) => (i > 0 && l.w[i - 1][2] ? groups.at(-1).push(w) : groups.push([w])));
  return `<div class="tl ${look}">${groups
    .map(
      (g, n) =>
        `<span class="w">${g.map(([s, t, j]) => `<span class="${j ? "j" : ""}" style="--c:var(--${t})">${esc(s)}<svg viewBox="0 0 1 1" preserveAspectRatio="none"><path d="${tones[t][0]}"/></svg></span>`).join("")}${look === "meant" ? `<i>${esc(l.g[n] ?? "polite")}</i>` : ""}</span>`,
    )
    .join("")}</div>`;
}
const wave = `<div class="wave">${Array.from({ length: 13 }, (_, i) => `<i style="animation-delay:-${((i * 37) % 70) / 100}s"></i>`).join("")}</div>`;

function lekSaid() {
  const { k, l, slow } = S.lek;
  if (!isPrice(k)) return `<small>Lek</small>${lineOf(l)}<p>${esc(l.m)}</p>`;
  const { help } = good();
  const who = `<small>${slow ? "Lek says the price slowly" : "Lek said a price"}</small>`;
  if (help === 0) return who + wave;
  if (help === 1) return `${who}${lineOf(l, "strokes")}`;
  if (help === 2) return `${who}${lineOf(l)}`;
  return `<div class="calc"><output aria-label="The calculator shows ${good().price}">${good().price}</output><span>${"<i></i>".repeat(8)}</span></div><small>Lek shows you the price</small>${lineOf(l, "meant")}`;
}

function draw() {
  if (S.step === "end") return drawEnd();
  const g = good();
  const you =
    S.you &&
    `<div class="said${S.lek ? " old" : ""}" data-who="you"><small>You</small>${lineOf(S.you, S.recalls && !S.shows ? "strokes" : "words")}<p>${esc(S.you.m)}</p></div>`;
  const lek = S.lek && `<div class="said" data-who="lek">${lekSaid()}</div>`;
  /** While the price is not clear yet, only Lek and the thing are in sight, and Lek's words come from Lek. */
  const close = g && !g.known && (S.step === "number" || (S.lek && isPrice(S.lek.k)));
  const talk = close ? you || "" : you || lek ? `${you || ""}${lek || ""}` : intro(g);
  const speaks = close || (S.busy && S.lek);
  app.className = `${S.busy ? "busy" : ""}`;
  app.innerHTML = `<div class="top"><a href="/" aria-label="Back"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></a><b>Lek's stall</b>${g?.known ? `<span class="purse">You have ${sum(S.purse)} baht</span>` : ""}</div>
<div class="stall${close ? " close" : ""}"><div class="goods${S.at === undefined ? "" : " some"}">${S.goods.map((x, i) => `<button class="good${i === (S.lekAt ?? S.at) ? " on" : ""}${i === S.lekAt ? " lek" : ""}" data-good="${i}" aria-label="${THINGS[x.k][0]}${x.help === 3 ? `, ${x.price} baht` : ""}" aria-pressed="${i === S.at}">${pics[x.k].replace("<svg", '<svg preserveAspectRatio="xMidYMax meet"')}<span class="tag">${x.help === 3 ? `<i>${x.price} baht</i>` : ""}</span></button>`).join("")}</div><div class="cat${speaks ? " up" : ""}" aria-hidden="true">${speaks ? pics.awake : pics.asleep}</div>${close && lek ? `<div class="bubble" aria-live="polite">${lek}</div>` : ""}</div>
<div class="talk" aria-live="polite">${talk}</div><div class="acts">${acts(g)}</div>`;
  app
    .querySelectorAll(".say")
    .forEach((b, i) => b.insertAdjacentHTML("beforeend", `<kbd>${i + 1}</kbd>`));
}

function intro(g) {
  if (g !== undefined)
    return `<h1>${THINGS[g.k][1].replace(/^./, (c) => c.toUpperCase())}.</h1><p class="dim">It has no price on it.</p>`;
  if (S.step === "point") return `<h1>Point at what you want.</h1>`;
  const what = [
    [
      "You are thirsty. Buy a drink from Lek.",
      "Nothing at the stall has a price on it, so you have to ask.",
    ],
    [
      "You are hungry. Today Lek has food.",
      "This time you say your lines from memory. You can show the words.",
    ],
    ["Lek has a lot to do today.", "Look at what Lek takes. It may not be what you pointed at."],
  ][Math.min(round, 2)];
  return `<h1>${what[0]}</h1><p class="dim">${what[1]}</p>`;
}

const words = (id) => (fromMemory() ? "" : `<em>${spelled(mine[id][me])}</em>`);
const say = (id) =>
  `<button class="say" data-say="${id}"><span>${esc(mine[id][me].m)}${words(id)}</span></button>`;
const lost = () =>
  `<div class="lost"><p class="q">If you did not understand the price</p><div><button data-say="say-that-again">Please say that again.${words("say-that-again")}</button><button data-say="speak-slowly">Please speak a bit slower.${words("speak-slowly")}</button><button data-say="dont-understand">I don't understand.${words("dont-understand")}</button></div></div>`;

function acts(g) {
  if (S.recalls)
    return `<p class="q">Say it in Thai. Then listen.</p><button class="big" data-do="said">Listen</button>${S.shows ? "" : '<button class="quiet" data-do="show">Show me the words</button>'}`;
  const ask = `<p class="q">${S.busy ? "&nbsp;" : "What do you say?"}</p>`;
  switch (S.step) {
    case "hello":
      return `${round === 0 && !S.busy ? `<div class="polite"><span>Your polite word</span><button data-me="male" aria-pressed="${me === "male"}">kráp <small>men</small></button><button data-me="female" aria-pressed="${me === "female"}">kâ <small>women</small></button></div>` : ""}${ask}${say("hello")}`;
    case "point":
      if (g === undefined)
        return S.busy || !S.lek ? "" : `<h1 class="ask">Point at what you want.</h1>`;
      return g.known
        ? ask + say("have-this-one") + say("no-thank-you")
        : ask + say("how-much") + say("have-this-one");
    case "number":
      return `<p class="q">${S.busy ? "&nbsp;" : "Show Lek the price you heard."}</p><div class="keys">${[20, 50, 100, 120].map((n) => `<button data-number="${n}" aria-label="${n} baht">${n}</button>`).join("")}</div>${lost()}`;
    case "right":
      return ask + say("thats-right") + say("it-isnt");
    case "pay": {
      const put = sum([...S.put].map((i) => S.purse[i]));
      return `<p class="q">Give Lek the money.</p><div class="notes">${S.purse.map((n, i) => `<button class="note n${n}${S.put.has(i) ? " put" : ""}" data-note="${i}" aria-pressed="${S.put.has(i)}" aria-label="${n} baht">${n}</button>`).join("")}</div><button class="big" data-do="give"${put ? "" : " disabled"}>${put ? `Give ${put} baht` : "Give"}</button>${S.short || sum(S.purse) < g.price ? say("sorry") : ""}`;
    }
    case "thanks":
      return S.busy
        ? ""
        : `${S.change ? `<p class="back">Lek gives you ${S.change} baht back.</p>` : ""}${ask}${say("thank-you")}`;
    default:
      return "";
  }
}

const player = new Audio();
player.preservesPitch = true;
let turn = 0;
/** Plays a line and lets its words follow the voice. Without sound the line takes as long as its clip. */
async function play(l, who, rate = 1) {
  const mineTurn = ++turn;
  const start = performance.now();
  let sounded = true;
  player.src = l.u;
  player.playbackRate = rate;
  player.play().catch(() => {
    sounded = false;
  });
  await new Promise((done) => {
    const tick = () => {
      if (mineTurn !== turn) return done();
      const passed = (performance.now() - start) / 1000;
      const t =
        sounded && (player.currentTime > 0 || passed < 2.5) ? player.currentTime : passed * rate;
      const box = $(`[data-who="${who}"]`);
      box?.querySelector(".tl, .wave")?.classList.add("run");
      box
        ?.querySelectorAll(".tl .w > span")
        .forEach((x, i) => x.classList.toggle("past", t >= l.s[i]));
      if ((sounded && player.ended) || t >= l.n) {
        box?.querySelector(".run")?.classList.remove("run");
        return done();
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
}
async function lekSays(k, rate = 1) {
  S.lek = { k, l: theirs[k][me === "male" ? "female" : "male"], slow: rate < 1 };
  draw();
  await play(S.lek.l, "lek", rate);
  await wait(200);
}
async function saysPrice(rate) {
  await lekSays(`${good().price}`, rate);
  good().heard = true;
}
async function youSay(id) {
  S.used.add(id);
  S.you = mine[id][me];
  S.lek = undefined;
  if (fromMemory()) {
    S.busy = false;
    S.recalls = true;
    S.shows = false;
    draw();
    await new Promise((done) => {
      S.said = done;
    });
    S.recalls = false;
    S.busy = true;
  }
  draw();
  await play(S.you, "you");
  await wait(280);
}
function leaveGood() {
  S.at = undefined;
  S.step = "point";
  S.short = false;
}
async function takes() {
  await saysPrice();
  S.put.clear();
  S.short = false;
  if (good().known) S.step = "pay";
  else asksNumber("pay");
}
function asksNumber(next) {
  S.next = next;
  S.step = "number";
}
function knows() {
  good().known = true;
  good().help = 3;
}
async function show(number) {
  const visit = S;
  const { price } = good();
  S.busy = true;
  S.you = undefined;
  remember(price, number === price);
  knows();
  await saysPrice();
  if (visit !== S) return;
  S.step = S.next;
  S.busy = false;
  draw();
}

async function speak(id) {
  if (S.busy || S.recalls) return;
  const visit = S;
  S.busy = true;
  await youSay(id);
  if (visit !== S) return;
  const g = good();
  switch (id) {
    case "hello":
      await lekSays("hello");
      S.step = "point";
      break;
    case "how-much":
      await saysPrice();
      asksNumber("point");
      break;
    case "no-thank-you":
      await lekSays("ok");
      leaveGood();
      break;
    case "have-this-one":
      if (round >= 2 && !S.asked) {
        S.asked = true;
        S.lekAt = pick(S.goods.map((_, i) => i).filter((i) => i !== S.at));
        await lekSays("thisOne");
        S.step = "right";
      } else await takes();
      break;
    case "thats-right":
      if (S.lekAt !== undefined) S.at = S.lekAt;
      S.lekAt = undefined;
      await takes();
      break;
    case "it-isnt":
      S.lekAt = undefined;
      await lekSays("whichThen");
      leaveGood();
      break;
    case "say-that-again":
      await lekSays("sure");
      await saysPrice();
      break;
    case "speak-slowly":
      g.help = Math.max(g.help, 1);
      await lekSays("slower");
      await saysPrice(0.65);
      break;
    case "dont-understand":
      if (g.help < 2) {
        g.help = 2;
        await lekSays("slowly");
        await saysPrice(0.65);
      } else {
        await lekSays("thatsOk");
        remember(g.price, false);
        knows();
        await saysPrice();
        if (S.step === "number") S.step = S.next;
      }
      break;
    case "sorry":
      await lekSays("fine");
      leaveGood();
      break;
    case "thank-you":
      await lekSays("again");
      await wait(400);
      S.step = "end";
      round += 1;
      localStorage.setItem("stall.round", round);
      break;
  }
  S.busy = false;
  if (S.step === "point" && good() === undefined) S.you = undefined;
  draw();
}
async function give() {
  const g = good();
  const given = sum([...S.put].map((i) => S.purse[i]));
  S.busy = true;
  S.you = undefined;
  if (given < g.price) {
    S.short = true;
    S.put.clear();
    knows();
    await saysPrice();
  } else {
    S.change = given - g.price;
    S.given = given;
    S.purse = S.purse.filter((_, i) => !S.put.has(i));
    let left = S.change;
    for (const n of [50, 20, 10]) for (; left >= n; left -= n) S.purse.push(n);
    S.step = "thanks";
    await lekSays("thanks");
  }
  S.busy = false;
  draw();
}

const row = (kind, id, l) =>
  `<li><button data-hear="${kind}:${id}"><span>${esc(l.m)}</span><em>${spelled(l)}</em><svg class="ear" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/></svg></button></li>`;
function drawEnd() {
  const g = good();
  const other = me === "male" ? "female" : "male";
  const next = [
    "Next time Lek has food, and you say your lines from memory.",
    "Next time Lek may take the wrong thing.",
    "The things, the prices and your money change.",
  ][Math.min(round - 1, 2)];
  const back = missed.length > 0 ? ` Lek will say ${missed[0]} baht again.` : "";
  app.className = "";
  app.innerHTML = `<div class="end"><div class="got">${pics[g.k]}</div><h1>You bought ${THINGS[g.k][1]} for ${g.price} baht.</h1>${S.change ? `<p>You gave ${S.given} baht and got ${S.change} back.</p>` : ""}<h2>Lek's prices</h2><ul>${S.goods
    .filter((x) => x.heard)
    .map((x) => row("theirs", x.price, theirs[x.price][other]))
    .join(
      "",
    )}</ul><h2>What you said</h2><ul>${[...S.used].map((id) => row("mine", id, mine[id][me])).join("")}</ul><div class="foot"><p>${next}${back}</p><button class="big" data-do="again">Go to the stall again</button><button class="quiet" data-do="done">Done</button></div></div>`;
  scrollTo(0, 0);
}

app.addEventListener("click", ({ target }) => {
  const button = target.closest("button");
  if (button === null) return;
  const d = button.dataset;
  if (d.hear) {
    const [kind, id] = d.hear.split(":");
    const other = me === "male" ? "female" : "male";
    app.querySelector(".hearing")?.classList.remove("hearing");
    button.classList.add("hearing");
    const line = kind === "mine" ? mine[id][me] : theirs[id][other];
    void play(line, "none").then(() => {
      if (player.src === line.u) button.classList.remove("hearing");
    });
  } else if (d.do === "again") open();
  else if (d.do === "done")
    app.innerHTML = `<div class="end bye"><div class="got">${pics.asleep}</div><h1>The stall is closed for now.</h1><button class="big" data-do="again">Go to the stall again</button></div>`;
  else if (d.do === "said") S.said();
  else if (d.do === "show") {
    S.shows = true;
    draw();
  } else if (S.busy || S.recalls) return;
  else if (d.me) {
    me = d.me;
    localStorage.setItem("stall.me", me);
    draw();
  } else if (d.number) void show(+d.number);
  else if (d.say) void speak(d.say);
  else if (d.do === "give") void give();
  else if (d.note) {
    const i = +d.note;
    if (S.put.has(i)) S.put.delete(i);
    else S.put.add(i);
    draw();
  } else if (d.good && !["hello", "thanks", "right"].includes(S.step)) {
    S.at = +d.good;
    S.step = "point";
    S.you = undefined;
    S.lek = undefined;
    S.short = false;
    draw();
  }
});
addEventListener("keydown", ({ key }) => document.querySelectorAll(".say")[+key - 1]?.click());
document.addEventListener("visibilitychange", () => document.hidden && player.pause());
open();
