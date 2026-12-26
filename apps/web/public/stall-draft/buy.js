const { mine, tones, pics } = DATA;
const { say, pieces, notEverything } = BUY;
const app = document.querySelector("#app");
/** Its name, its name in a sentence, and the prices of its first and its next purchase, all recorded whole. */
const THINGS = {
  tea: ["Iced tea", "an iced tea", [20, 35, 45, 60]],
  coconut: ["Coconut", "a coconut", [35, 45, 50, 60]],
  juice: ["Orange juice", "an orange juice", [20, 35, 50, 60]],
  padthai: ["Pad thai", "a pad thai", [50, 60, 100, 120]],
  mango: ["Mango with sticky rice", "a mango with sticky rice", [60, 100, 120, 150]],
  satay: ["Grilled pork on sticks", "grilled pork on sticks", [20, 50, 60, 100]],
};
const drinks = ["tea", "coconut", "juice"];
const food = ["padthai", "mango", "satay"];
const rescue = ["say-that-again", "speak-slowly", "dont-understand"];

function stored() {
  try {
    return JSON.parse(localStorage.getItem("buy2") || "null");
  } catch {
    return null;
  }
}
const S = stored() || { me: "male", step: "choose", bought: [], missed: [] };
function keep() {
  try {
    localStorage.setItem("buy2", JSON.stringify(S));
  } catch {
    // The page works without it, for this visit only.
  }
}
const esc = (s) => `${s}`.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const mix = (a) =>
  a
    .map((x) => [Math.random(), x])
    .toSorted((x, y) => x[0] - y[0])
    .map((x) => x[1]);
const capital = (s) => s.replace(/^./, (c) => c.toUpperCase());
/** The seller has the voice that the learner does not have. */
const clipsOf = (n) => (say[n]?.p ?? []).map((i) => pieces[i][S.me === "male" ? "female" : "male"]);

const spell = (l) =>
  l.w
    .map(
      ([s, t, j]) =>
        `<s class="${j ? "j" : ""}" style="--c:var(--${t})">${esc(s)}${j ? "-" : ""}</s>${j ? "\u2060" : " "}`,
    )
    .join("");
/** The words of a price over their strokes, each over what it means. */
function spoken(n, isShort) {
  const groups = clipsOf(n).flatMap((l) => {
    const words = [];
    l.w.forEach((w, i) => (i > 0 && l.w[i - 1][2] ? words.at(-1).push(w) : words.push([w])));
    return words.map((w, i) => [w, l.g[i] ?? "polite word"]);
  });
  const shown = isShort ? groups.filter(([, means]) => means !== "polite word") : groups;
  return `<div class="tl meant">${shown.map(([w, means]) => `<span class="w">${w.map(([s, t, j]) => `<span class="${j ? "j" : ""}" style="--c:var(--${t})">${esc(s)}<svg viewBox="0 0 1 1" preserveAspectRatio="none"><path d="${tones[t][0]}"/></svg></span>`).join("")}<i>${esc(means)}</i></span>`).join("")}</div>`;
}
const sum = (n) => (say[n]?.sum ? `<p class="sum">${say[n].sum} = ${n}</p>` : "");
const baht = (n) => `<span class="baht"><small>฿</small>${n}</span>`;
const ear = `<svg class="ear" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/></svg>`;

const player = new Audio();
/** Every clip that this purchase needs, held on the phone, so that the card speaks without a signal. */
const held = new Map();
async function hold() {
  const urls = [
    ...["how-much", "have-this-one", ...rescue].map((id) => mine[id][S.me].u),
    ...S.set.flatMap((n) => clipsOf(n).map(({ u }) => u)),
  ];
  await Promise.all(
    urls.map(async (url) => {
      if (held.has(url)) return;
      const answer = await fetch(url).catch(() => undefined);
      if (answer?.ok) held.set(url, URL.createObjectURL(await answer.blob()));
    }),
  );
}
let turn = 0;
/** Plays the clips one after another. Without sound each takes as long as its recording. */
async function play(clips, from) {
  const own = ++turn;
  document.querySelector(".hearing")?.classList.remove("hearing");
  from?.classList.add("hearing");
  for (const clip of clips) {
    const start = performance.now();
    let failed = false;
    player.src = held.get(clip.u) ?? clip.u;
    player.play().catch(() => {
      failed = true;
    });
    await new Promise((done) => {
      const tick = () => {
        const passed = (performance.now() - start) / 1000;
        const isOver = player.ended || (failed && passed >= clip.n) || passed > clip.n + 3;
        if (own !== turn || isOver) return done();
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
const row = (id) =>
  `<button class="line xl" data-line="${id}"><span>${esc(mine[id][S.me].m)}<em>${spell(mine[id][S.me])}</em></span>${ear}</button>`;
const bought = () =>
  S.bought.length === 0
    ? ""
    : `<h2>What you bought</h2><div class="stack">${S.bought
        .slice(-4)
        .toReversed()
        .map((b) =>
          clipsOf(b.price).length > 0
            ? `<button class="line" data-price="${b.price}"><span>${THINGS[b.thing][0]}</span><b>${b.price} baht</b>${ear}</button>`
            : `<p class="line"><span>${THINGS[b.thing][0]}</span><b>${b.price} baht</b></p>`,
        )
        .join("")}</div><p class="dim small">This list stays on your phone.</p>`;
const things = (kinds) =>
  `<div class="things">${kinds.map((k) => `<button data-thing="${k}">${pics[k]}<span>${THINGS[k][0]}</span></button>`).join("")}</div>`;

const pages = {
  choose: () =>
    `${bar("Buy something today")}<h1>What will you buy today?</h1><p class="dim">Practise it for two minutes, then take your card to the stall. Still at home? Practise now, and use the card on your first day in Thailand.</p>${bought()}<h2>Drinks</h2>${things(drinks)}<h2>Food</h2><p class="small">${notEverything}</p>${things(food)}`,
  prices: () =>
    `${bar("The price", "choose")}<h1>Hear the price before you go.</h1><p class="dim">The seller may say a number like these. Tap each one and listen.</p><div class="stack">${S.set.map((n) => `<button class="line price" data-price="${n}">${baht(n)}<span>${spoken(n, true)}${sum(n)}</span>${ear}</button>`).join("")}</div><div class="foot2"><button class="big" data-go="listen">Now only listen</button></div>`,
  listen: () => {
    const { ask, at, chosen } = S.quiz;
    const price = ask[at];
    const isOpen = chosen === undefined;
    const look = (n) =>
      isOpen
        ? ""
        : n === price
          ? ' data-is="right"'
          : n === chosen
            ? ' data-is="picked"'
            : ' data-is="out"';
    return `${bar(`${at + 1} of ${ask.length}`, "prices")}<h1>${isOpen ? "Which price did you hear?" : chosen === price ? "Right" : "Not quite"}</h1><div class="hear">${isOpen ? `<button class="ring" data-do="hear" aria-label="Listen again">${ear}</button>` : `${spoken(price)}${sum(price)}`}</div><div class="tiles">${S.set.map((n) => `<button data-number="${n}" aria-label="${n} baht"${look(n)}>${baht(n)}</button>`).join("")}</div><div class="foot2 two">${isOpen ? "" : `<button class="big" data-do="next">Next</button><button class="again" data-do="hear" aria-label="Listen again">${ear}</button>`}</div>`;
  },
  lines: () =>
    `${bar("What you say", "prices")}<h1>Say these two lines aloud.</h1><p class="dim">Point at the thing when you say them.</p><div class="polite"><span>Your polite word</span><button data-me="male" aria-pressed="${S.me === "male"}">kráp <small>men</small></button><button data-me="female" aria-pressed="${S.me === "female"}">kâ <small>women</small></button></div><div class="stack">${row("how-much")}${row("have-this-one")}</div><div class="foot2"><button class="big" data-go="card">Show my card</button><button class="quiet" data-go="later">I am not in Thailand yet</button></div>`,
  later: () =>
    `${bar("Before your trip", "lines")}<h1>Your card is ready for your first day.</h1><p class="dim">Open this page when you want to buy ${THINGS[S.thing][1]} in Thailand. Your lines are on this phone and need no signal.</p><p class="dim">Until then you can learn more prices. That is the part that is hard at a real stall.</p><div class="foot2"><button class="big" data-do="more">Practise other prices</button><button class="quiet" data-go="card">Look at the card</button></div>`,
  card: () =>
    `<div class="top"><button data-go="lines" aria-label="Back"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><b>${THINGS[S.thing][0]}</b></div><div class="two-lines">${["how-much", "have-this-one"].map((id) => `<button data-line="${id}"><span>${esc(mine[id][S.me].m)}</span><em>${spell(mine[id][S.me])}</em>${ear}</button>`).join("")}</div><div class="rescue"><p>If you did not catch the price</p><div>${rescue.map((id) => `<button data-line="${id}"><span>${esc(mine[id][S.me].m)}</span><em>${spell(mine[id][S.me])}</em></button>`).join("")}</div></div><div class="foot2 ends"><button data-go="choose">Not today</button><button class="big" data-go="cost">I bought it</button></div>`,
  cost: () =>
    `${bar("After the stall", "card")}<h1>How much was it?</h1><p class="dim">Hear the price in Thai once more.</p><form class="amount"><input inputmode="numeric" pattern="[0-9]*" maxlength="3" aria-label="Price in baht" autocomplete="off" /><span>baht</span></form><p class="dim" id="hint" role="status"></p><div class="foot2"><button class="big" data-do="cost">Hear the price</button></div>`,
  heard: () => {
    const n = S.price;
    if (clipsOf(n).length === 0)
      return `${bar("After the stall", "cost")}<h1>${n} baht</h1><p class="dim">The app has no recording of this price yet.</p><div class="foot2"><button class="big" data-caught="none">Go on</button></div>`;
    return `${bar("After the stall", "cost")}<h1>${n} baht</h1><p class="dim">${say[n].j ? "These are single words, one after another. The seller says them faster." : "This is how a seller says it."}</p><button class="line price wide" data-price="${n}"><span>${spoken(n)}${sum(n)}</span>${ear}</button><div class="foot2"><p class="q">Did you understand the seller?</p><button class="say" data-caught="yes">Yes, I understood the price.</button><button class="say" data-caught="part">I understood a part of it.</button><button class="say" data-caught="no">Not this time.</button></div>`;
  },
  done: () => {
    const { caught, price, thing } = S.bought.at(-1);
    const next = caught === "part" || caught === "no";
    return `${bar("After the stall")}<div class="got">${pics[thing]}</div><h1>${caught === "yes" ? "You understood a price at a real stall." : `${capital(THINGS[thing][1])} for ${price} baht.`}</h1><p class="dim">${next ? `Before your next purchase you will hear ${price} baht again.` : "Before your next purchase you will hear other prices."}</p>${bought()}<div class="foot2"><button class="big" data-go="choose">Buy something else</button></div>`;
  },
};
function go(step) {
  turn += 1;
  player.pause();
  S.step = step;
  if (step === "listen") S.quiz = { ask: questions(), at: 0, chosen: undefined };
  keep();
  draw();
  scrollTo(0, 0);
  if (step === "listen") hear();
}
/** Three of the prices, and among them always the one that the learner did not understand at a stall. */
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
/** The prices of this purchase: those of the thing at first, then others, and always one that was missed. */
function newSet() {
  const own = THINGS[S.thing][2];
  const others = [11, 12, 14, 16, 20, 35, 45, 50, 60, 95, 100, 105, 120, 150, 200, 250];
  const seen = S.practised ?? [];
  const isNear = (n) => n > own[0] * 0.6 && n < own.at(-1) * 1.7;
  const fresh = mix(others.filter((n) => isNear(n) && !seen.includes(n) && !own.includes(n)));
  const base = own.some((n) => !seen.includes(n)) ? own : [...fresh, ...mix(own)].slice(0, 4);
  const back = S.missed.filter((n) => !base.includes(n)).slice(0, 1);
  S.set = [...back, ...base.slice(back.length)].toSorted((a, b) => a - b);
  S.practised = [...new Set([...seen, ...S.set])];
  void hold();
}
function takeCost() {
  const n = Number(app.querySelector("input").value);
  if (!Number.isInteger(n) || n < 1) {
    app.querySelector("#hint").textContent = "Type the price as a number.";
    return;
  }
  S.price = n;
  go("heard");
  void play(clipsOf(n), app.querySelector("[data-price]"));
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
  } else if (d.do === "more") {
    newSet();
    go("prices");
  } else if (d.price) void play(clipsOf(+d.price), button);
  else if (d.line) void play([mine[d.line][S.me]], button);
  else if (d.me) {
    S.me = d.me;
    keep();
    draw();
    void hold();
  } else if (d.number) {
    if (q.chosen !== undefined) return;
    q.chosen = +d.number;
    const price = q.ask[q.at];
    if (q.chosen !== price && q.ask.filter((n) => n === price).length < 2) q.ask.push(price);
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
    if (d.caught === "part" || d.caught === "no") S.missed.unshift(S.price);
    go("done");
  }
});
document.addEventListener("visibilitychange", () => document.hidden && player.pause());
if (S.step === "listen") S.step = "prices";
/** The address with `?card` opens the card at once, so that somebody can look at it alone. */
if (location.search === "?card" && !S.set) {
  S.thing = "tea";
  newSet();
  S.step = "card";
}
if (S.set) void hold();
draw();
void navigator.serviceWorker?.register("buy-worker.js").catch(() => undefined);
