const { mine, tones, pics } = DATA;
const app = document.querySelector("#app");
const THINGS = {
  tea: ["Iced tea", "an iced tea"],
  coconut: ["Coconut", "a coconut"],
  juice: ["Orange juice", "an orange juice"],
  padthai: ["Pad thai", "a pad thai"],
  mango: ["Mango with sticky rice", "a mango with sticky rice"],
  satay: ["Grilled pork", "grilled pork"],
};
/** The prices of one rehearsal. The set changes with every purchase. */
const SETS = [
  [20, 50, 100, 120],
  [35, 45, 60, 150],
  [100, 120, 200, 250],
];
const saved = JSON.parse(localStorage.getItem("buy") || "null");
const S = saved || { me: "male", step: "choose", bought: [], missed: [] };
const keep = () => localStorage.setItem("buy", JSON.stringify(S));
const esc = (s) => `${s}`.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const mix = (a) =>
  a
    .map((x) => [Math.random(), x])
    .toSorted((x, y) => x[0] - y[0])
    .map((x) => x[1]);
const lek = () => (S.me === "male" ? "female" : "male");

/** What an amount is made of: "forty-five" is four, ten, five. */
function partsOf(n) {
  const [h, t, o] = [Math.floor(n / 100), Math.floor(n / 10) % 10, n % 10];
  return [
    ...(h > 1 ? [h] : []),
    ...(h > 0 ? [100] : []),
    ...(t === 1 ? [10] : t === 2 ? [20] : t > 2 ? [t, 10] : []),
    ...(o > 0 ? [o] : []),
  ];
}
/** The recordings that say a price: one sentence where there is one, otherwise its words one after another. */
function clipsOf(n) {
  if (PRICE[n]) return [PRICE[n][lek()]];
  if (NUM[n] && n > 20) return [NUM[n][lek()], NUM.baht[lek()]];
  return [...partsOf(n), "baht"].map((x) => NUM[x][lek()]);
}
const spell = (l) =>
  l.w
    .map(
      ([s, t, j]) =>
        `<s class="${j ? "j" : ""}" style="--c:var(--${t})">${esc(s)}${j ? "-" : ""}</s>`,
    )
    .join("");
const strokes = (l) =>
  l.w
    .map(
      ([s, t, j]) =>
        `<span class="${j ? "j" : ""}" style="--c:var(--${t})">${esc(s)}<svg viewBox="0 0 1 1" preserveAspectRatio="none"><path d="${tones[t][0]}"/></svg></span>`,
    )
    .join("");
/** Each number word over what it means. */
const built = (n) =>
  `<div class="tl meant">${[...partsOf(n), "baht"].map((x) => `<span class="w">${strokes(NUM[x][lek()])}<i>${esc(NUM[x][lek()].m)}</i></span>`).join("")}</div>`;
const ear = `<svg class="ear" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/></svg>`;

const player = new Audio();
let turn = 0;
/** Plays the clips one after another. Without sound each takes as long as its recording. */
async function play(clips, from) {
  const own = ++turn;
  document.querySelector(".hearing")?.classList.remove("hearing");
  from?.classList.add("hearing");
  for (const clip of clips) {
    const start = performance.now();
    let failed = false;
    player.src = clip.u;
    player.play().catch(() => {
      failed = true;
    });
    await new Promise((done) => {
      const tick = () => {
        const passed = (performance.now() - start) / 1000;
        if (own !== turn || player.ended || (failed && passed >= clip.n) || passed > clip.n + 3)
          return done();
        requestAnimationFrame(tick);
      };
      tick();
    });
    if (own !== turn) return;
  }
  from?.classList.remove("hearing");
}

const bar = (title, back) =>
  `<div class="top">${back ? `<button data-go="${back}" aria-label="Back"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>` : ""}<b>${title}</b></div>`;
const row = (id, big = "") =>
  `<button class="line ${big}" data-line="${id}"><span>${esc(mine[id][S.me].m)}<em>${spell(mine[id][S.me])}</em></span>${ear}</button>`;
const bought = () =>
  S.bought.length === 0
    ? ""
    : `<h2>What you bought</h2>${S.bought
        .slice(-4)
        .toReversed()
        .map(
          (b) =>
            `<button class="line" data-price="${b.price}"><span>${THINGS[b.thing][0]}<em>${clipsOf(b.price).map(spell).join(" ")}</em></span><b>${b.price} baht</b>${ear}</button>`,
        )
        .join("")}`;

const pages = {
  choose: () =>
    `${bar("Buy something today")}<h1>What will you buy today?</h1><p class="dim">Practise it for two minutes. Then go and buy it in Thai.</p><div class="things">${Object.entries(
      THINGS,
    )
      .map(([k, [name]]) => `<button data-thing="${k}">${pics[k]}<span>${name}</span></button>`)
      .join("")}</div>${bought()}`,
  prices: () =>
    `${bar("The price", "choose")}<h1>These are prices you may hear.</h1><p class="dim">Tap each one and listen for the number.</p><div class="stack">${S.set.map((n) => `<button class="line price" data-price="${n}"><b>${n}</b><span>${built(n)}</span>${ear}</button>`).join("")}</div><div class="foot2"><button class="big" data-go="listen">Now try it without the numbers</button></div>`,
  listen: () => {
    const { ask, at, chosen } = S.quiz;
    const price = ask[at];
    const right = chosen === price;
    return `${bar("The price", "prices")}<p class="q">${at + 1} of ${ask.length}</p><div class="hear">${
      chosen === undefined
        ? `<button class="ring" data-do="hear" aria-label="Listen again">${ear}</button><h1>Which price do you hear?</h1>`
        : `<h1>${right ? `Yes, ${price} baht.` : `It was ${price} baht.`}</h1>${built(price)}${right ? "" : `<p class="dim">You will hear it once more before you go.</p>`}`
    }</div><div class="foot2">${
      chosen === undefined
        ? `<div class="keys">${S.set.map((n) => `<button data-number="${n}">${n}</button>`).join("")}</div>`
        : `<button class="big" data-do="next">${at + 1 < ask.length ? "Next price" : "Now what you say"}</button><button class="quiet" data-do="hear">Listen again</button>`
    }</div>`;
  },
  lines: () =>
    `${bar("What you say", "prices")}<h1>Say these two lines aloud.</h1><div class="polite"><span>Your polite word</span><button data-me="male" aria-pressed="${S.me === "male"}">kráp <small>men</small></button><button data-me="female" aria-pressed="${S.me === "female"}">kâ <small>women</small></button></div><div class="stack">${row("how-much", "xl")}${row("have-this-one", "xl")}</div><p class="dim">Point at the thing when you say them.</p><div class="foot2"><button class="big" data-go="card">I'm ready to go</button></div>`,
  card: () =>
    `${bar("At the stall", "lines")}<div class="want">${pics[S.thing]}<p>You want to buy<br><b>${THINGS[S.thing][1]}</b>.</p></div><div class="stack">${row("how-much", "xl")}${row("have-this-one", "xl")}</div><h2>If you did not catch the price</h2><div class="stack">${row("say-that-again")}${row("speak-slowly")}${row("dont-understand")}</div><div class="foot2"><button class="big" data-go="cost">I have bought it</button><button class="quiet" data-go="choose">I did not buy it today</button></div>`,
  cost: () =>
    `${bar("After the stall", "card")}<h1>How much was it?</h1><p class="dim">You will hear this price in Thai once more.</p><form class="amount"><input inputmode="numeric" pattern="[0-9]*" maxlength="3" aria-label="Price in baht" autocomplete="off" /><span>baht</span></form><p class="dim" id="hint"></p><div class="foot2"><button class="big" data-do="cost">Hear the price</button></div>`,
  heard: () =>
    `${bar("After the stall", "cost")}<h1>${S.price} baht</h1><p class="dim">The seller said something like this.</p><button class="line price wide" data-price="${S.price}"><span>${built(S.price)}</span>${ear}</button><div class="foot2"><p class="q">Did you catch it at the stall?</p><button class="say" data-caught="yes">Yes, I understood the price.</button><button class="say" data-caught="part">I caught a part of it.</button><button class="say" data-caught="no">No, I looked at the number or asked.</button></div>`,
  done: () => {
    const last = S.bought.at(-1);
    return `${bar("After the stall")}<div class="got">${pics[last.thing]}</div><h1>${last.caught === "yes" ? "You understood a real price in Thai." : `You bought ${THINGS[last.thing][1]} in Thai.`}</h1><p class="dim">${last.caught === "yes" ? "Next time you practise other prices." : `Next time you practise ${last.price} baht too, so that you know it when you hear it again.`}</p>${bought()}<div class="foot2"><button class="big" data-go="choose">Choose the next thing</button></div>`;
  },
};
function go(step) {
  turn += 1;
  player.pause();
  S.step = step;
  if (step === "listen") {
    S.quiz = { ask: questions(), at: 0, chosen: undefined, again: [] };
  }
  keep();
  draw();
  scrollTo(0, 0);
  if (step === "listen") hear();
}
/** Three of the prices, and among them always the one that the learner did not catch at a stall. */
function questions() {
  const back = S.set.filter((n) => S.missed.includes(n)).slice(0, 1);
  return mix([...back, ...mix(S.set.filter((n) => !back.includes(n))).slice(0, 3 - back.length)]);
}
function draw() {
  app.className = `buy ${S.step}`;
  app.innerHTML = pages[S.step]();
}
function hear() {
  void play(clipsOf(S.quiz.ask[S.quiz.at]), app.querySelector('[data-do="hear"]'));
}
function newSet() {
  const base = SETS[S.bought.length % SETS.length];
  const first = S.missed.filter((n) => !base.includes(n)).slice(0, 1);
  S.set = [...first, ...base.slice(first.length)].toSorted((a, b) => a - b);
}
function takeCost() {
  const n = Number(app.querySelector("input").value);
  const hint = app.querySelector("#hint");
  if (!Number.isInteger(n) || n < 5 || n > 999)
    hint.textContent = "Type the price as a number from 5 to 999.";
  else if (n > 10 && n % 10 === 1)
    hint.textContent = "This draft cannot say a price that ends in 1 yet.";
  else {
    S.price = n;
    go("heard");
    void play(clipsOf(n), app.querySelector("[data-price]"));
  }
}

app.addEventListener("submit", (event) => {
  event.preventDefault();
  takeCost();
});
app.addEventListener("click", ({ target }) => {
  const button = target.closest("button");
  if (button === null) return;
  const d = button.dataset;
  const q = S.quiz;
  if (d.go) go(d.go);
  else if (d.thing) {
    S.thing = d.thing;
    newSet();
    go("prices");
  } else if (d.price) void play(clipsOf(+d.price), button);
  else if (d.line) void play([mine[d.line][S.me]], button);
  else if (d.me) {
    S.me = d.me;
    keep();
    draw();
  } else if (d.number) {
    q.chosen = +d.number;
    const price = q.ask[q.at];
    if (q.chosen !== price && !q.again.includes(price)) {
      q.again.push(price);
      q.ask.push(price);
    }
    keep();
    draw();
    hear();
  } else if (d.do === "next") {
    if (q.at + 1 >= q.ask.length) return go("lines");
    q.at += 1;
    q.chosen = undefined;
    draw();
    hear();
  } else if (d.do === "hear") hear();
  else if (d.do === "cost") takeCost();
  else if (d.caught) {
    S.bought.push({ thing: S.thing, price: S.price, caught: d.caught });
    S.missed = S.missed.filter((n) => n !== S.price);
    if (d.caught !== "yes") S.missed.unshift(S.price);
    go("done");
  }
});
document.addEventListener("visibilitychange", () => document.hidden && player.pause());
if (S.step === "listen") S.step = "prices";
draw();
