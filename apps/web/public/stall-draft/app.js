const { mine, theirs, tones, pics } = DATA,
  $ = (s) => document.querySelector(s),
  app = $("#app"),
  q = new URLSearchParams(location.search);
const me = q.get("me") === "female" ? "female" : "male",
  NAMES = { coconut: "coconut", juice: "orange juice", tea: "iced tea" },
  A = { coconut: "a coconut", juice: "an orange juice", tea: "an iced tea" };
const pick = (a) => a[Math.floor(Math.random() * a.length)],
  mix = (a) =>
    a
      .map((x) => [Math.random(), x])
      .toSorted((x, y) => x[0] - y[0])
      .map((x) => x[1]),
  sum = (a) => a.reduce((x, y) => x + y, 0);
let round = +(localStorage.getItem("stall.round") || 0),
  S,
  last = "";
const esc = (s) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);

function open() {
  const purse = pick([[20, 20, 20], [50, 20], [20, 20], [100]].filter((p) => p.join() !== last));
  last = purse.join();
  const money = sum(purse);
  let p;
  do p = mix([20, 50, 100, 120]).slice(0, 3);
  while (!p.some((x) => x <= money) || !p.some((x) => x > money));
  S = {
    voice: me === "male" ? "female" : "male",
    purse,
    goods: mix(Object.keys(pics)).map((k, i) => ({ k, price: p[i], shown: false, heard: false })),
    at: undefined,
    step: "hello",
    you: undefined,
    lek: undefined,
    used: new Map(),
    put: new Set(),
    busy: false,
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
const strokes = (l) =>
  `<div class="tl" aria-hidden="true">${l.w.map(([s, t, j]) => `<span class="${j ? "j" : ""}" style="--c:var(--${t})">${esc(s)}<svg viewBox="0 0 1 1" preserveAspectRatio="none"><path d="${tones[t][0]}"/></svg></span>`).join("")}</div>`;
const isPrice = (k) => /^\d+$/.test(k);

function draw() {
  if (S.step === "end") return drawEnd();
  const g = good();
  const hidden = S.lek && isPrice(S.lek.k) && !g?.shown;
  const lek =
    S.lek &&
    `<div class="said" data-who="lek"><small>Lek${hidden ? (S.busy ? "" : " said a price") : ""}</small>${hidden ? `<div class="wave">${Array.from({ length: 13 }, (_, i) => `<i style="animation-delay:-${((i * 37) % 70) / 100}s"></i>`).join("")}</div>` : `${strokes(S.lek.l)}<p>${esc(S.lek.l.m)}</p>`}</div>`;
  const isHidden = S.recalls && !S.shows;
  const you =
    S.you &&
    `<div class="said${S.lek ? " old" : ""}${isHidden ? " hid" : ""}" data-who="you"><small>You</small>${strokes(S.you.l)}<p>${esc(S.you.l.m)}</p></div>`;
  app.className = S.busy ? "busy" : "";
  app.innerHTML = `<div class="top"><a href="/" aria-label="Back"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></a><b>Lek's stall</b><span class="purse" aria-label="You have ${sum(S.purse)} baht">You have ${sum(S.purse)} baht</span></div>
  <div class="stall"><div class="goods${S.at === undefined ? "" : " some"}">${S.goods.map((x, i) => `<button class="good${i === S.at ? " on" : ""}" data-good="${i}" aria-label="${NAMES[x.k]}${x.shown ? `, ${x.price} baht` : ""}" aria-pressed="${i === S.at}">${pics[x.k]}<span class="tag">${x.shown ? `<i>${x.price} baht</i>` : ""}</span></button>`).join("")}</div>${S.showsCalc ? `<div class="calc${S.calcStays ? " stays" : ""}" aria-label="The calculator shows ${g.price}"><output>${g.price}</output><span>${"<i></i>".repeat(12)}</span></div>` : ""}</div>
  <div class="talk" aria-live="polite">${you || ""}${lek || ""}${!you && !lek ? `<h1>You are thirsty. Buy a drink from Lek.</h1><p style="color:var(--dim)">You have ${sum(S.purse)} baht. The drinks have no price on them, so you have to ask.</p>` : ""}</div>
  <div class="acts">${acts()}</div>`;
  S.calcStays = !!S.showsCalc;
  let n = 0;
  app
    .querySelectorAll("[data-say]")
    .forEach((b) =>
      b.insertAdjacentHTML("beforeend", b.classList.contains("say") ? `<kbd>${++n}</kbd>` : ""),
    );
}
const isFromMemory = () => round > 0;
const words = (id) => (isFromMemory() ? "" : `<em>${spelled(mine[id][me])}</em>`);
const say = (id) =>
  `<button class="say" data-say="${id}"><span>${esc(mine[id][me].m)}${words(id)}</span></button>`;
/** The second time the Learner says a line before they see its words. */
const recall = () =>
  `<p class="q">Say it in Thai.</p><button class="big" data-do="said">I said it</button>${S.shows ? "" : `<button class="quiet" data-do="show">Show me the words</button>`}`;
const lost = () =>
  `<div class="lost"><p class="q">If you did not understand:</p><div><button data-say="say-that-again">Please say that again.</button><button data-say="speak-slowly">Please speak a bit slower.</button><button data-say="dont-understand">I don't understand.</button></div></div>`;

function acts() {
  if (S.recalls) return recall();
  const g = good(),
    ask = `<p class="q">${S.busy ? "&nbsp;" : "What do you say?"}</p>`;
  if (S.step === "hello") return ask + say("hello");
  if (S.step === "point" && !g)
    return '<h1 style="padding:0 0 26px;font-size:24px">Point at a drink.</h1>';
  if (S.step === "point")
    return (
      ask +
      (g.heard
        ? say("have-this-one") + say("no-thank-you") + lost()
        : say("how-much") + say("have-this-one"))
    );
  if (S.step === "pay")
    return `<p class="q">Give Lek the money for ${A[g.k].replace(/^an? /, "the ")}.</p><div class="notes">${S.purse.map((n, i) => `<button class="note n${n}${S.put.has(i) ? " put" : ""}" data-note="${i}" aria-pressed="${S.put.has(i)}" aria-label="${n} baht">${n}</button>`).join("")}</div><button class="big" data-do="give"${S.put.size ? "" : " disabled"}>${S.put.size ? `Give ${sum([...S.put].map((i) => S.purse[i]))} baht` : "Choose your money"}</button><button class="say" data-say="sorry"><span>${esc(mine.sorry[me].m)} <span style="font-weight:400;color:var(--dim)">I don't have enough.</span>${words("sorry")}</span></button>${lost()}`;
  if (S.step === "thanks")
    return `${S.change ? `<p class="back">Lek gives you ${S.change} baht back.</p>` : ""}${ask}${say("thank-you")}`;
  return "";
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  player = new Audio();
let turn = 0;
player.preservesPitch = true;
async function play(l, who, rate = 1) {
  const mineTurn = ++turn,
    box = () => $(`[data-who="${who}"]`),
    start = performance.now();
  let sounded = true;
  player.src = l.u;
  player.playbackRate = rate;
  player.play().catch(() => {
    sounded = false;
  });
  await new Promise((done) => {
    const tick = () => {
      if (mineTurn !== turn) return done();
      const t =
          sounded && player.currentTime > 0
            ? player.currentTime
            : sounded && performance.now() - start < 2500
              ? 0
              : ((performance.now() - start) / 1000) * rate - (sounded ? 2.5 : 0),
        b = box();
      if (b) {
        b.querySelector(".tl")?.classList.add("run");
        b.querySelector(".wave")?.classList.add("run");
        b.querySelectorAll(".tl span").forEach((x, i) => x.classList.toggle("past", t >= l.s[i]));
      }
      if ((sounded && player.ended) || t >= l.n) {
        b?.querySelector(".run")?.classList.remove("run");
        return done();
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
}
async function lekSays(k, { rate = 1 } = {}) {
  S.lek = { k, l: theirs[k][S.voice], rate };
  draw();
  await play(S.lek.l, "lek", rate);
  await wait(150);
}
async function youSay(id) {
  S.used.set(id, true);
  S.you = { l: mine[id][me] };
  S.lek = undefined;
  S.showsCalc = false;
  if (isFromMemory()) {
    S.busy = false;
    S.recalls = true;
    S.shows = false;
    draw();
    await new Promise((resolve) => {
      S.said = resolve;
    });
    S.recalls = false;
    S.busy = true;
  }
  draw();
  await play(S.you.l, "you");
  await wait(280);
}
async function price(o) {
  const g = good();
  await lekSays(`${g.price}`, o);
  g.heard = true;
}

async function speak(id) {
  if (S.busy || S.recalls) return;
  const before = S.lek && isPrice(S.lek.k) ? S.lek : undefined,
    st = S;
  S.busy = true;
  S.short = S.step === "pay" && S.short;
  await youSay(id);
  const g = good();
  if (st !== S) return;
  switch (id) {
    case "hello":
      await lekSays("hello");
      S.step = "point";
      break;
    case "how-much":
      await price();
      break;
    case "no-thank-you":
      await lekSays("look");
      S.at = undefined;
      S.step = "point";
      break;
    case "have-this-one":
      await price();
      S.step = "pay";
      S.put.clear();
      S.short = false;
      break;
    case "say-that-again":
      await lekSays("sure");
      await price();
      break;
    case "speak-slowly":
      await lekSays("slower");
      await price({ rate: 0.7 });
      break;
    case "dont-understand":
      await lekSays("thatsOk");
      g.shown = true;
      S.showsCalc = true;
      await price();
      break;
    case "sorry":
      await lekSays("fine");
      S.at = undefined;
      S.step = "point";
      S.short = false;
      break;
    case "thank-you":
      await lekSays("again");
      await wait(500);
      S.step = "end";
      round++;
      localStorage.setItem("stall.round", round);
      break;
  }
  S.busy = false;
  void before;
  draw();
}
/** The money after Lek took what the drink costs. */
function change(back, purse) {
  const kept = purse.filter((_, i) => !S.put.has(i));
  let left = back;
  for (const n of [50, 20, 10]) for (; left >= n; left -= n) kept.push(n);
  S.put.clear();
  return kept;
}
async function give() {
  const g = good(),
    given = sum([...S.put].map((i) => S.purse[i]));
  S.busy = true;
  S.you = undefined;
  if (given < g.price) {
    S.short = true;
    S.put.clear();
    g.shown = true;
    S.showsCalc = true;
    await price();
  } else {
    S.change = given - g.price;
    g.shown = true;
    S.paid = given;
    S.showsCalc = false;
    S.purse = change(S.change, S.purse);
    await lekSays("thanks");
    S.step = "thanks";
  }
  S.busy = false;
  draw();
}
function drawEnd() {
  const g = good();
  app.className = "";
  app.innerHTML = `<div class="end"><div class="got">${pics[g.k]}</div><h1>You bought ${A[g.k]} for ${g.price} baht.</h1><p>${S.change ? `You gave ${S.paid} baht and got ${S.change} back.` : ""}</p><ul>${[...S.used.keys()].map((id) => `<li><button data-hear="${id}"><span>${esc(mine[id][me].m)}</span><small><em style="font:600 15px/20px Noto Sans">${spelled(mine[id][me])}</em></small></button></li>`).join("")}</ul><button class="big" data-do="again">Buy another drink</button><p style="text-align:center;margin:8px 0 2px;font-size:15px">The prices and your money change, and you say your lines from memory.</p><a class="quiet" style="display:grid;place-items:center;color:inherit;text-decoration:none" href="/">Done</a></div>`;
  scrollTo(0, 0);
}
app.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.hear) return void play(mine[d.hear][me], "none");
  if (d.do === "again") return open();
  if (d.do === "said") return S.said();
  if (d.do === "show") {
    S.shows = true;
    return draw();
  }
  if (S.busy || S.recalls) return;
  if (d.say) speak(d.say);
  else if (d.do === "give") give();
  else if (d.note) {
    const i = +d.note;
    if (S.put.has(i)) S.put.delete(i);
    else S.put.add(i);
    draw();
  } else if (d.good && S.step !== "hello" && S.step !== "thanks") {
    S.at = +d.good;
    S.step = "point";
    S.you = S.lek = undefined;
    S.showsCalc = false;
    S.short = false;
    draw();
  }
});
addEventListener("keydown", (e) => {
  const n = +e.key;
  if (n) document.querySelectorAll(".say")[n - 1]?.click();
});
document.addEventListener("visibilitychange", () => document.hidden && player.pause());
open();
