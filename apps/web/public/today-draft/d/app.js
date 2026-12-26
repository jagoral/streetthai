(() => {
const D = window.DATA, B = /\/b\//.test(location.pathname), q = new URLSearchParams(location.search), P = D.phrases;
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const wide = () => innerWidth >= 1000, calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, bare = m => m.replace(/[.]$/, '');
const free = D.topics.filter(t => t.free), course = free.flatMap(t => t.scenes.flatMap(s => s.ids));
const topicOf = id => D.topics.find(t => t.id === P[id].topic), sceneOf = id => topicOf(id).scenes.find(s => s.ids.includes(id));

/* ---- the learner ---- */
const day = q.get('d') || '4', FIRST = ['from-uk', 'on-holiday', 'nice-to-meet-you'];
const S = { done: new Set(course.slice(0, { 1: 0, 4: 12, 11: 15, all: 999 }[day]).concat(day === '1' ? [] : FIRST)), saved: ['where-toilet'], late: [], voice: 'f', slow: false, theme: q.get('theme') || 'same', part: 'Phrases', find: '', begun: null };
if (day === '1') S.saved = [];
const OLD = { 1: [], 4: ['how-much', 'nice-to-meet-you', 'dont-understand'], 11: ['how-much', 'whats-your-name', 'on-holiday', 'speak-slowly', 'check-bill'], all: ['where-toilet', 'pay-by-scan', 'where-from', 'no-chili', 'stop-here'] }[day];
const keep = { get: k => { try { return localStorage.getItem('st-draft-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('st-draft-' + k, v); } catch {} } };
S.voice = q.get('voice') || keep.get('voice') || ''; const asked = S.voice !== ''; S.voice ||= '';
const mine = p => S.voice === 'f' ? p.f : p.m_, theirs = p => S.voice === 'f' ? p.m_ : p.f;
function setTheme(t) { S.theme = t; const dark = t === 'dark' || (t === 'same' && matchMedia('(prefers-color-scheme:dark)').matches); document.documentElement.classList.toggle('dark', dark); $('meta[name=theme-color]').content = dark ? '#060607' : '#f9f7f7'; }
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => setTheme(S.theme));

/* ---- icons and pictures of the app ---- */
const gear = 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z';
const sun = '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2M12 19.200v2M2.800 12h2M19.200 12h2M5.500 5.500l1.400 1.400M17.100 17.100l1.400 1.400M18.500 5.500l-1.400 1.400M6.900 17.100l-1.400 1.400"/>';
const I = { Today: sun, Library: '<rect x="4" y="7" width="16" height="13" rx="2"/><path d="M7 4h10"/>', Food: '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M9 3v4M13 2v5M17 4l-3 4"/>', Settings: `<path d="${gear}"/><circle cx="12" cy="12" r="3"/>`, Search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', back: '<path d="M14.500 5.500L8 12l6.500 6.500"/>', go: '<path d="M9.500 5.500L16 12l-6.500 6.500"/>', lock: '<rect x="5.500" y="11" width="13" height="9" rx="2"/><path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>', save: '<path d="M6.500 4h11v16L12 15.800 6.500 20z"/>', slow: '<circle cx="12" cy="12" r="8.500"/><path d="M12 6.500V12l3.500 2"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', menu: '<path d="M4 8.500h16M4 15.500h10"/>', wave: '<path d="M3 13c3-7 6-7 9 0s6 7 9 0"/>' };
const FULL = { Today: '<circle cx="12" cy="12" r="4.700" fill="currentColor"/>' + sun.slice(sun.indexOf('<path')), Library: '<path d="M7 4h10"/><rect x="4" y="7" width="16" height="13" rx="2" fill="currentColor"/>', Food: '<path fill="currentColor" d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M9 3v4M13 2v5M17 4l-3 4"/>', Settings: `<path fill="currentColor" fill-rule="evenodd" stroke-width="1.200" d="${gear}M15.800 12a3.800 3.800 0 1 0-7.600 0a3.800 3.800 0 1 0 7.600 0z"/>` };
const ic = (n, s = 24, full) => `<svg aria-hidden="true" class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${full === 'fill' ? I[n].replace('<path', '<path fill="currentColor"') : full ? FULL[n] : I[n]}</svg>`;
const tri = s => `<svg aria-hidden="true" class="tri" viewBox="0 0 24 24" width="${s}" height="${s}" fill="currentColor"><path d="M8 5.500v13l10.500-6.500z" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>`;
const logo = '<svg aria-hidden="true" class="logo" viewBox="16 23 88 70"><path fill="currentColor" d="M37.570 64.880 L37.570 85.180 A7.760 7.760 0 0 0 45.330 92.940 L47.060 92.940 A7.760 7.760 0 0 0 54.820 85.180 C55.040 77.350 56.460 70.880 59.330 63.580 C61.790 57.350 65.990 49.440 70.700 44.670 C74.210 41.120 79.620 40.770 83.340 44.090 C87.040 47.390 86.750 52.500 86.750 57.030 L86.750 85.180 A7.760 7.760 0 0 0 94.510 92.940 L96.240 92.940 A7.760 7.760 0 0 0 104 85.180 L104 60.640 C104 51.820 104.340 44.800 99.760 36.750 C95.530 29.310 88.350 24.750 79.770 24.320 C75.450 24.110 71.820 24.850 68.120 27.160 C65.200 28.980 62.600 31.700 59.560 36 C57.640 38.590 54.110 38.240 52.740 35.330 A18.980 18.980 0 1 0 34 61 C36.150 61.280 37.460 62.710 37.570 64.880 Z"/><path fill="var(--red)" d="M23.870 42.040 A11.110 11.110 0 0 1 46.090 42.040 A11.110 11.110 0 0 1 23.870 42.040 Z"/></svg>';
const pic = (n, c = '') => `<svg aria-hidden="true" class="pic ${c}"><use href="../pics/${n}.svg#${c === 'l' ? 'large' : 'small'}"/></svg>`;
const dishPic = s => `<svg aria-hidden="true" class="plate" viewBox="0 0 200 200"><use href="../dishes/${s}.svg#large" width="200" height="200"/></svg>`;

/* ---- words over tone strokes, with the sizes of packages/ui/lib/tone-strokes.ts ---- */
const TONE = { mid: [.52, .515, .53], low: [.72, .93, 1.02], falling: [.2, -.41, .86], high: [.38, .39, .04], rising: [.78, 1.49, .24] };
const SZ = [[48, 62.4, 88, 14, 179.5, 73.8, -7.8, 34, 6], [30, 39, 46, 10, 108, 50.3, -2.3, 19.4, 3.4], [23, 29.9, 27, 8, 75, 41, 0, 15.7, 2.7]];
function size(w) { if (w >= 48) return SZ[0].map(v => v * w / 48); const [a, b] = w >= 30 ? [SZ[0], SZ[1]] : [SZ[1], SZ[2]], k = (w - b[0]) / (a[0] - b[0]); return a.map((v, i) => b[i] + (v - b[i]) * k); }
const pt = (t, k) => { const [a, c, e] = TONE[t], r = 1 - k; return r * r * a + 2 * r * k * c + k * k * e; };
const path = (t, k = 1) => { const [a, c] = TONE[t]; return `M0 ${a}Q${k / 2} ${a + (c - a) * k} ${k} ${pt(t, k)}`; };
const WG = .34, JG = .27; let ctx = document.createElement('canvas').getContext('2d');
const adv = s => { ctx.font = '600 100px "Noto Sans"'; return ctx.measureText(s).width / 100; };
const grouped = l => { const g = []; let c = []; l.s.forEach((x, i) => { c.push([...x, i]); if (!x[2]) { g.push(c); c = []; } }); if (c.length) g.push(c); return g; };
function rowsAt(l, w, W) { let n = 1, x = 0; for (const g of grouped(l)) { const a = g.reduce((t, y) => t + adv(y[0]) * w + (y[2] ? JG * w : 0), 0); if (a > W) return 99; if (x && x + WG * w + a > W) { n++; x = a; } else x += (x ? WG * w : 0) + a; } return n; }
function best(l, W, H, max, min = 22, rows = 4) { let w = max; while (w > min && (rowsAt(l, w, W) > rows || rowsAt(l, w, W) * size(w)[4] > H)) w -= 1; const n = rowsAt(l, w, W); if (n > 1) for (let k = w - 1; k >= w * .8 && k >= min; k--) if (rowsAt(l, k, W) < n) return k; return w; }
function tune(l, w, o = {}) {
  const [, lh, hi, st, row, top, wt] = size(w); let n = 0;
  return `<div class="tl ${o.c || ''}" style="font-size:${w}px;line-height:${lh}px;--row:${row}px;--wt:${wt}px;--st:${top}px;--hi:${hi}px;--sw:${st}px;--wg:${WG}em;--jg:${JG}em;--rg:${size(w)[7]}px;--rl:${size(w)[8]}px">${grouped(l).map(g => `<span class="tw">${g.map(([s, t, j], k) => `<span class="ts${k ? ' jd' : ''}${j ? ' js' : ''}" data-t="${t}" style="--c:var(--${t});--d:${n++}"><b>${esc(s)}${j ? '<i></i>' : ''}</b><svg aria-hidden="true" viewBox="0 0 1 1" preserveAspectRatio="none"><path class="un" d="${path(t)}"/><path class="fi"/></svg>${o.ring && n === 1 ? `<em class="ring" style="top:${top + TONE[t][0] * hi}px"></em>` : ''}</span>`).join('')}</span>`).join('')}</div>`;
}

/* ---- the ball rides while the clip sounds ---- */
const au = new Audio(), ball = $('#ball'); let ride = null;
function stop() { if (!ride) return; cancelAnimationFrame(ride.f); au.pause(); ride.end(); ride = null; }
function play(l, box, home, after) {
  stop(); const r = S.slow ? .75 : 1, t0 = performance.now(); let heard = !l.u, was = 0, wasAt = t0, mute = !l.u;
  if (l.u) { au.src = l.u; au.playbackRate = r; au.preservesPitch = true; au.play().then(() => { heard = true; }).catch(() => { mute = true; }); }
  const y = box ? $$('.ts', box) : [], st = l.t, en = l.e, tl = box && $('.tl', box) || box; if (!st) return;
  const total = en.at(-1), sz = box && y[0] ? parseFloat(getComputedStyle(tl).getPropertyValue('--rg')) : 0, bw = home ? Math.min(home.offsetWidth, 92) : 30;
  const mid = e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  const on = (i, k) => { const b = $('svg', y[i]).getBoundingClientRect(); return [b.left + b.width * k, b.top + b.height * pt(y[i].dataset.t, k)]; };
  const put = (x, z, w) => { ball.style.transform = `translate(${x - 50}px,${z - 50}px) scale(${w / 100})`; };
  tl?.classList.add('riding'); home?.classList.add('away'); if (y.length && !calm()) { ball.classList.add('on'); if (home) put(...mid(home), bw); }
  const me = ride = { f: 0, end() { tl?.classList.remove('riding'); home?.classList.remove('away'); ball.classList.remove('on'); $$('.fi', box || ball).forEach(p => p.removeAttribute('d')); } };
  const step = now => {
    if (ride !== me) return; if (!heard && !mute) { if (now - t0 > 4000) mute = true; wasAt = now; me.f = requestAnimationFrame(step); return; }
    const t = !mute && au.currentTime && !au.ended ? au.currentTime : was + Math.max(0, now - wasAt) / 1000 * r; was = t; wasAt = now;
    if (y.length) {
      let i = st.findIndex((s, n) => t < en[n]); if (i < 0) i = y.length;
      y.forEach((e, n) => { const k = n < i ? 1 : n === i ? Math.min(1, Math.max(0, (t - st[n]) / (en[n] - st[n]))) : 0; const f = $('.fi', e); k ? f.setAttribute('d', path(e.dataset.t, k)) : f.removeAttribute('d'); e.classList.toggle('past', k > 0); });
      if (i < y.length) { if (t >= st[i]) put(...on(i, (t - st[i]) / (en[i] - st[i])), sz); else { const from = i ? on(i - 1, 1) : home ? mid(home) : on(0, 0), a = i ? en[i - 1] : 0, k = (t - a) / Math.max(.01, st[i] - a), to = on(i, 0), e = k * k * (3 - 2 * k); put(from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e - (i ? 10 : 0) * Math.sin(Math.PI * k), i ? sz : bw + (sz - bw) * e); } }
      else { const k = Math.min(1, (t - total) / .32), a = on(y.length - 1, 1), to = home ? mid(home) : a, e = 1 - (1 - k) ** 3; put(a[0] + (to[0] - a[0]) * e, a[1] + (to[1] - a[1]) * e, sz + (bw - sz) * e); }
    }
    if (t < total + .32) me.f = requestAnimationFrame(step); else { me.end(); ride = null; after?.(); }
  };
  me.f = requestAnimationFrame(step);
}

const soon = new Map(), load = l => { if (l?.u && !soon.has(l.u)) { const a = new Audio(); a.preload = 'auto'; a.src = l.u; soon.set(l.u, a); } };
function ahead() { const r = S.run; if (!r) return; for (const x of r.it.slice(r.i, r.i + 2)) load(x.k === 'n' || x.k === 'o' ? mine(P[x.id]) : x.k === 't' ? (x.w === 'you' ? mine(x.p) : theirs(x.p)) : x.l || theirs(x.r)); }

/* ---- what comes today ---- */
const left = ids => ids.filter(i => !S.done.has(i));
const nextNew = () => (S.begun && left(free.find(t => t.id === S.begun).scenes.flatMap(s => s.ids))[0]) || left(course)[0];
const TALK = [['you', P.hello], ['bee', P.hello.r[1]], ['you', P['my-name-sam']], ['you', P['whats-your-name']], ['bee', P['whats-your-name'].r[0]], ['bee', P['my-name-sam'].r[1]], ['you', P['from-uk']], ['bee', P['what-do-you-do']], ['you', P['on-holiday']], ['you', P['nice-to-meet-you']]];
const talk = () => TALK.map(([w, p], i) => ({ k: 't', w, p, last: i && TALK[i - 1][0] === 'bee' ? TALK[i - 1][1] : null }));
function questions(ids, also = []) {
  const all = [...S.done, ...ids, ...also].filter((i, n, a) => a.indexOf(i) === n && P[i].r?.length), pool = all.flatMap(i => P[i].r);
  return ids.filter(i => P[i].r?.length).map((id, k) => { const r = P[id].r[k % P[id].r.length], bad = pool.filter((x, n, a) => x.m !== r.m && !P[id].r.some(y => y.m === x.m) && a.findIndex(y => y.m === x.m) === n), o = [bad[(k * 5 + 2) % bad.length], bad[(k * 5 + 4) % bad.length]]; o.splice(k * 2 % 3, 0, r); return { k: 'a', id, r, o: o.map(x => x.m) }; });
}
const NAMES = { o: 'Remember', n: 'New', a: 'Listen', t: 'Talk' };
function lineUp(more) {
  const id = nextNew(), sc = id && sceneOf(id), n = sc ? left(sc.ids) : [], old = more ? [] : [...OLD];
  const met = [...n, ...[...S.done].reverse()].filter(i => P[i].r?.length), o = old.map(id => ({ k: 'o', id })), w = n.map((id, i) => ({ k: 'n', id, first: i === 0 && left(sc.ids).length === sc.ids.length }));
  let it;
  if (B) it = [...o, ...w, ...(day === '1' && !more ? talk() : questions(met.slice(0, 3))), ...(n.length ? [] : talk())];
  else { it = []; const a = questions(met.slice(0, 3)); if (!n.length) it = [...o.slice(0, 2), a[0], ...o.slice(2, 4), a[1], ...o.slice(4)]; else if (o.length) { while (o.length || w.length) { if (o.length) it.push(o.shift()); if (w.length) it.push(w.shift()); if (it.length === 4 && a.length) it.push(a.shift()); } it.push(a.shift()); } else w.forEach((x, i) => { it.push(x); if (i === 2 || i === w.length - 1) it.push(...questions([x.id], n)); }); it = it.filter(Boolean); }
  S.run = { it, i: 0, title: sc?.title, main: true };
}
const steps = r => { const g = []; r.it.forEach((x, i) => { if (g.at(-1)?.k !== x.k) g.push({ k: x.k, from: i, it: [] }); g.at(-1).it.push(x); }); return g; };

/* ---- places ---- */
const TABS = ['Today', 'Library', 'Food', 'Settings'], HOME = B ? 'Today' : 'Now';
let at = { v: asked ? q.get('v') || HOME : 'Polite', id: q.get('id') || undefined }, acts = [], way = 0, tilt = null;
const act = f => { acts.push(f); return `data-a="${acts.length - 1}"`; };
const btn = (html, f, c = '', label, more = '') => `<button type="button" class="${c}" ${label ? `aria-label="${esc(label)}"` : ''} ${more} ${act(f)}>${html}</button>`;
const note = o => { if (q.get('t')) fetch('../log', { method: 'POST', keepalive: true, body: JSON.stringify({ t: q.get('t'), k: B ? 'b' : 'd', d: day, w: innerWidth, ...o }) }).catch(() => {}); };
function go(v, p = {}, o = {}) { stop(); way = o.way ?? (o.back ? -1 : 1); S.sheet = null; at = { v, ...p }; history[o.same ? 'replaceState' : 'pushState'](at, ''); render(); if (!o.stay) scrollTo(0, 0); }
addEventListener('popstate', e => { if (!e.state) return; stop(); S.sheet = null; way = -1; at = e.state; render(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; note({ tap: (b.getAttribute('aria-label') || b.innerText).replace(/\s+/g, ' ').trim().slice(0, 80), on: at.v, id: at.id }); acts[+b.dataset.a](b); });
document.addEventListener('keydown', e => { if (e.target.matches('input') || e.metaKey || e.ctrlKey) return; const k = { ' ': '.big', ArrowRight: '.pl.go', Escape: '.x' }[e.key]; if (k && $(k)) { e.preventDefault(); $(k).click(); } if (e.key === '/' && $('.field input')) { e.preventDefault(); $('.field input').focus(); } });

const tabOf = () => TABS.includes(at.v) ? at.v : at.tab || 'Library';
const tabBar = () => `<nav class="tabs" aria-label="Main">${TABS.map(t => { const on = tabOf() === t; return btn(`${on ? '<span class="lens" data-flip="lens"></span>' : ''}<span class="face${tilt === t ? ' tilt' : ''}">${ic(t, 24, on)}<span>${t}</span></span>`, () => { tilt = t; go(t, {}, { way: 0 }); tilt = null; }, 'tab' + (on ? ' on' : ''), t, on ? 'aria-current="page"' : ''); }).join('')}</nav>`;
const composer = () => btn(`${ic('Search', 22)}<span>What do you want to say?</span>`, () => { go('Search'); $('.field input')?.focus(); }, 'composer');
const sq = n => `<span class="pic sq">${ic(n)}</span>`;
const row = (p, t, s, f, o = {}) => btn(`${p}<span class="tx"><strong>${esc(t)}</strong>${s ? `<small>${esc(s)}</small>` : ''}</span>${o.end ?? ic(o.lock ? 'lock' : 'go', 20)}`, f, 'row' + (o.lock ? ' lock' : '') + (o.sel ? ' sel' : ''), `${t}${s ? '. ' + s : ''}${o.lock ? ', locked' : ''}`);
const back = (t, f) => btn(ic('back') + `<span>${esc(t)}</span>`, f, 'back x', 'Back to ' + t);
const saveBtn = id => { const on = S.saved.includes(id); return btn(ic('save', 24, on ? 'fill' : 0), () => { S.saved = on ? S.saved.filter(x => x !== id) : [id, ...S.saved]; render(true); }, 'round keep', on ? 'Saved. Remove' : 'Save phrase'); };

/* ---- one stage for everything that sounds ---- */
const mini = (list, i, c = '') => `<span class="mini ${c}" aria-hidden="true">${list.map((x, n) => { const t = (x.k === 'a' ? theirs(x.r) : x.k === 't' ? mine(x.p) : x.k === 'p' ? x.l : mine(P[x.id])).s[0][1]; return `<i style="--c:var(--${t})" class="${n < i ? 'ok' : ''}"><svg viewBox="0 0 1 1" preserveAspectRatio="none"><path d="${path(t)}"/></svg>${n === i ? `<em data-flip="step" style="top:${TONE[t][0] * 100}%"></em>` : ''}</i>`; }).join('')}</span>`;
const plan = r => `<div class="plan" role="group" aria-label="The steps of today">${steps(r).map(g => { const n = g.it.length, i = r.i - g.from, on = i >= 0 && i < n, ok = i >= n; return btn(`${mini(g.it, i)}<span class="nm">${NAMES[g.k]} <small>${on && n > 1 ? `${i + 1} of ${n}` : ok ? ic('check', 16) : n}</small></span>`, () => jump(g.from), on ? 'on' : ok ? 'ok' : '', `${NAMES[g.k]}, ${on ? `${i + 1} of ${n}, now` : ok ? 'done' : n + ' to come'}`, `style="flex:${Math.max(3, Math.min(n, 6)) } 1 auto"`); }).join('')}</div>`;
function jump(i) { S.run.i = i; clear(); go(at.v, { ...at, n: (at.n || 0) + 1 }, { way: 1 }); sound(); }
const clear = () => { S.shown = false; S.pick = null; S.sel = null; };
function sound() { const x = S.run?.it[S.run.i]; if (!x) return; if (x.k === 'n' || (x.k === 't' && x.w === 'bee')) play(x.k === 'n' ? mine(P[x.id]) : theirs(x.p), $('.words'), $('.big')); else if (x.k === 'a' || x.k === 'p') play(x.l || theirs(x.r), null, null); }
function onward() {
  const r = S.run, x = r.it[r.i]; if (x.id && x.k !== 'a') { S.done.add(x.id); S.late = [x.id, ...S.late.filter(i => i !== x.id)].slice(0, 4); } if (x.k === 'n') (r.fresh ||= []).push(x.id); if (x.k === 'o') (r.old ||= []).push(x.id);
  if (r.i + 1 >= r.it.length && !r.main) { S.run = null; clear(); return r.done(); }
  jump(r.i + 1);
}
function face(x) {
  if (x.k === 'n') { const p = P[x.id], s = S.sel, r = s === null || s === undefined ? null : p.r[s]; return { who: r ? 'They may say' : 'You say', h: r ? r.m : p.m, l: r ? theirs(r) : mine(p), id: x.id, tip: p.tip, lines: [...(r ? [['You say', p.m, null]] : []), ...(p.r || []).map((y, i) => [r ? 'They may say' : i ? 'or' : 'They may say', y.m, i]).filter(y => y[2] !== s)].slice(0, 2), foot: x.first && S.run.main ? (day === '1' && S.run.i === 0 ? 'You have said the first lines to Bee. Now say them one by one.' : `“${esc(sceneOf(x.id).title)}” begins here.`) : '' }; }
  if (x.k === 'o') { const p = P[x.id]; return { who: S.shown ? 'You say' : day === '11' && S.run.main && !S.run.i ? 'Welcome back. Can you still say this?' : 'Can you still say this in Thai?', h: p.m, l: mine(p), hide: !S.shown, ask: 1, id: x.id, foot: S.shown ? '' : 'Say it aloud. Then play it.' }; }
  if (x.k === 't') { const me = x.w === 'you'; return { who: me ? 'Your turn. Say it to Bee in Thai.' : 'Bee says', h: x.p.m, l: me ? mine(x.p) : theirs(x.p), hide: me && !S.shown, ask: 1, foot: me && !S.shown ? 'Say it aloud. Then play it.' : '', lines: me && x.last ? [['Bee said', x.last.m, 'bee']] : [] }; }
  const l = x.k === 'p' ? x.l : theirs(x.r), good = x.k === 'p' ? x.m : x.r.m;
  if (!S.pick) return { who: x.k === 'p' ? 'Listen to the price' : 'You say', h: x.k === 'p' ? 'How much is it?' : P[x.id].m, l, silent: 1, o: x.o, good, foot: x.k === 'p' ? 'Then choose the price that you heard.' : 'Play the answer. Then choose what it means.' };
  return { who: x.k === 'p' ? 'They say' : 'They answer', h: good, l, o: null, foot: S.pick === good ? `<b class="right">${ic('check', 20)}That's right.</b>` : `You chose “${esc(bare(S.pick))}”.` };
}
function stage(top, bottom, o = {}) {
  const r = S.run, x = r.it[r.i], f = face(x), nxt = r.it[r.i + 1], wait = f.o;
  const cap = B || !r.main ? (nxt || r.main ? (x.k === 'n' && nxt?.k === 'n' ? 'Next phrase' : 'Next') : 'Done') : { n: 'Next: a new phrase', o: 'Next: an old phrase', a: 'Next: listen to an answer' }[nxt?.k] || 'Next';
  const start = b => { const h = f.hide; if (h) { S.shown = true; render(true); } play(f.l, f.silent ? null : $('.words'), f.silent ? null : $('.big'), null); if (f.silent) $('.big').classList.add('beat'), setTimeout(() => $('.big')?.classList.remove('beat'), (f.l.e?.at(-1) || 1) * 1000); };
  const lines = f.lines?.length ? `<div class="lines">${f.lines.map(([w, m, i]) => { const y = x.k === 'n' && i !== null ? P[x.id].r[i] : null; return btn(`<small>${w}</small><span class="m">${esc(m)}</span>${wide() && y ? tune(theirs(y), 24) : ''}${tri(18)}`, () => { if (i === 'bee') return play(theirs(x.last), null, null); S.sel = i; render(true); play(i === null ? mine(P[x.id]) : theirs(y), $('.words'), $('.big')); }, 'line', `${w}: ${m}. Play`); }).join('')}</div>` : '';
  return `<main class="stage${f.ask ? ' ask' : ''}${wait ? ' pick' : ''}">${top}<div class="head" ><p class="who">${f.who}${f.l.u && !f.hide ? '<small>AI voice</small>' : ''}</p>${f.ask ? '' : `<h1>${esc(f.h)}</h1>`}${f.id && x.k === 'n' && !/round keep/.test(top) ? saveBtn(f.id) : ''}</div>
  <div class="body">${f.ask ? `<h1 class="huge">${esc(f.h)}</h1>` : ''}${wait ? `<div class="choices${x.k === 'p' ? ' four' : ''}">${f.o.map(m => btn(x.k === 'p' ? `${m} <small>baht</small>` : esc(m), () => { S.pick = m; render(true); play(f.l, $('.words'), $('.big')); }, 'choice', x.k === 'p' ? m + ' baht' : m)).join('')}</div>` : `<div class="words${f.hide ? ' hid' : ''}"></div>`}</div>
  ${lines}${o.extra || ''}<p class="foot" role="status">${f.foot || ''}</p>${wide() && f.tip && !o.extra ? `<p class="tip"><b>Tip</b> ${esc(f.tip)}</p>` : ''}
  <div class="player">${btn(`<span>${ic('slow')}</span><small>Slower</small>`, () => { S.slow = !S.slow; render(true); }, 'pl' + (S.slow ? ' down' : ''), 'Slower', `aria-pressed="${S.slow}"`)}${btn(`${tri(44)}<svg class="sq2" aria-hidden="true" viewBox="0 0 24 24" width="44" height="44"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/></svg>`, () => { if (ride && $('.big.away')) return stop(); start(); }, 'big', f.silent ? 'Play the answer' : 'Play')}${wide() ? '<kbd>Space</kbd><span class="sp"></span>' : ''}${wait ? '<span class="pl none"></span>' : btn(`<span>${ic('go')}</span><small>${cap}</small>`, onward, 'pl go' + (S.shown || S.pick ? ' ready' : ''), cap)}</div>${bottom}</main>`;
}

/* ---- the first screen ---- */
const V = {};
V.Polite = () => `<main class="stage choose"><div class="body"><h1 class="huge">Which polite word do you use?</h1><p class="who">Thai sentences often end with a polite word. Press one to hear “Hello” with it.</p><div class="choices">${[['m', 'kráp', 'Usually men'], ['f', 'kâ', 'Usually women']].map(([v, w, t]) => btn(`<b class="pw">${w}</b><small>${t}</small><span class="hear">${tri(16)}Hello</span>`, () => { S.voice = v; render(true); play(mine(P.hello), null, null); }, 'choice' + (S.voice === v ? ' on' : ''), `${w}. ${t}. Hear Hello`, `aria-pressed="${S.voice === v}"`)).join('')}</div></div>${btn(S.voice ? `Use ${S.voice === 'f' ? 'kâ' : 'kráp'}` : 'Choose one', () => { if (!S.voice) return; keep.set('voice', S.voice); go(HOME, {}, { same: 1 }); }, 'cta' + (S.voice ? '' : ' wait'), '', S.voice ? '' : 'disabled')}</main>`;
const sceneLine = r => { const x = r.it[r.i], id = x.id || nextNew(), sc = x.k === 'n' ? sceneOf(id) : r.title && nextNew() ? sceneOf(nextNew()) : null; return sc ? mini(sc.ids.map(id => ({ k: 'n', id })), x.k === 'n' ? sc.ids.indexOf(id) : sc.ids.findIndex(i => !S.done.has(i)), 'song') : '<span></span>'; };
V.Today = () => { if (!S.run?.main) lineUp(); const r = S.run, x = r.it[r.i]; if (!x) return ending(r); return stage(`<div class="top">${plan(r)}</div>`, '', {}); };
V.Now = () => {
  if (!S.run?.main) lineUp(); const r = S.run, x = r.it[r.i]; if (!x) return ending(r);
  const chips = !r.i && day !== '1' && !r.fresh ? `<div class="chips">${[['Listen to answers', 'answers'], ['Food', 'Food'], ['Words', 'Words']].map(([n, v]) => btn(n, () => open(v), 'chip')).join('')}</div>` : '';
  return stage(`<div class="top">${menuBtn()}${sceneLine(r)}${x.k === 'n' ? saveBtn(x.id) : '<span class="round"></span>'}</div>`, '', { extra: chips });
};
function ending(r) {
  const ids = r.fresh || [], n = nextNew(), all = ids.length ? ids : r.old || [], num = ['', 'this phrase', 'two phrases', 'three phrases', 'four phrases', 'five phrases'][all.length] || all.length + ' phrases';
  const from = i => { const b = $$('.said')[i]; if (!b) { 0; return; } $$('.said').forEach(x => x.classList.toggle('now', x === b)); play(mine(P[all[i]]), b, i ? null : $('.all .dot'), () => { b.classList.remove('now'); from(i + 1); }); };
  const h = B ? 'That is all for today.' : ids.length ? `“${esc(r.title)}” is finished.` : 'That was the last one.';
  const sub = ids.length ? `You can now say ${num === 'this phrase' ? num : 'these ' + num} in Thai.${B ? '' : ' This is a good moment to stop.'}` : all.length ? 'You have said these phrases again. There are no new free phrases, so the old ones come back each day.' : 'You can stop here, or go on.';
  const again = () => { clear(); lineUp(true); go(HOME, { n: (at.n || 0) + 1 }); sound(); };
  return `<main class="end">${B ? `<div class="top">${plan(r)}</div>` : `<div class="top">${menuBtn()}<span></span><span class="round"></span></div>`}<h1>${h}</h1><p class="sub">${sub}</p><div class="song">${all.map((id, i) => btn(`<small>${esc(bare(P[id].m))}</small>${tune(mine(P[id]), wide() ? 34 : 23)}`, b => play(mine(P[id]), b), 'said', 'Play: ' + P[id].m, `style="--n:${i}"`)).join('')}</div>
  <div class="after"><p>${n ? `<span class="dim">${B ? 'Next time' : 'Next'}</span> ${esc(sceneOf(n).title)}` : '<span class="dim">If you want more</span> Listen to prices'}</p>${all.length ? btn(`<span class="dot">${tri(24)}</span>Play all`, () => from(0), 'all', 'Play all') : '<span></span>'}${n ? btn('Go on now', again, 'more') : btn('Listen to prices', () => open('prices'), 'more')}</div></main>`;
}

/* ---- D: the menu ---- */
const menuBtn = () => btn(ic('menu') + '<span>Menu</span>', () => { S.sheet = 'menu'; render(true); }, 'back menu', 'Menu');
const open = v => v === 'answers' ? start(questions([...S.done].reverse().filter(i => P[i].r?.length).slice(0, 5)), 'Listen to answers') : v === 'prices' ? start(D.prices.slice(0, 5).map((p, k) => { const all = D.prices.map(x => x.n), o = [p.n, all[(k + 3) % all.length], all[(k + 7) % all.length], all[(k + 11) % all.length]].sort((a, b) => a - b); return { k: 'p', m: p.n, l: p.m_, o }; }), 'Listen to prices') : v === 'talk' ? start(talk(), 'Your first conversation') : go(v, { tab: v });
function start(it, title) { if (S.run?.main) S.held = S.run; const from = at; S.run = { it, i: 0, title, done: () => { S.run = S.held || null; go(from.v, from, { back: 1 }); } }; clear(); go('exercise', { title, tab: B ? 'Library' : '' }); sound(); }
V.exercise = () => { const r = S.run; if (!r || r.main) { at = { v: HOME }; return V[HOME](); } return stage(`<div class="top">${btn(ic('close'), () => r.done(), 'round x', 'Close')}${mini(r.it, r.i, 'song')}<span class="round"></span></div>`, ''); };
const practice = () => row(pic('answers-by-ear'), 'Listen to answers', S.done.size > 2 ? 'Choose what it means' : 'It opens after your first phrases', () => S.done.size > 2 && open('answers')) + row(pic('prices-by-ear'), 'Listen to prices', 'Choose what you hear', () => open('prices')) + row(pic('introducing-yourself'), 'Your first conversation', 'Talk with Bee from memory', () => open('talk'));
const menuList = () => btn(`${ic('Search', 22)}<span>What do you want to say?</span>`, () => { go('Search'); $('.field input')?.focus(); }, 'field') + btn(`${logo}<span class="tx"><strong>${at.v === 'Now' ? 'Your phrase' : 'Back to your phrase'}</strong></span>`, () => go('Now', {}, { back: 1 }), 'row here' + (at.v === 'Now' ? ' sel' : '')) + '<h2>Practice</h2>' + practice() + '<h2>Look up</h2>' + row(pic('greetings'), 'Phrases', `${D.topics.length} Topics`, () => go('Phrases'), { sel: ['Phrases', 'topic'].includes(at.v) }) + row(pic('words'), 'Words', `${D.sets.length} Word Sets`, () => go('Words'), { sel: at.v === 'Words' }) + row(sq('Food'), 'Food', `${D.dishes.length} dishes to order`, () => go('Food'), { sel: at.v === 'Food' }) + (S.late.length ? '<h2>Lately</h2>' + S.late.slice(0, 3).map(i => btn(`<span class="tx">${esc(bare(P[i].m))}</span>`, () => phrasePage([i], 0), 'row slim', 'Lately: ' + P[i].m)).join('') : '') + '<h2>The app</h2>' + row(sq('wave'), 'How to read the sounds', '1 minute', () => go('sounds')) + row(sq('Settings'), 'Settings', '', () => go('Settings'), { sel: at.v === 'Settings' });
const drawer = () => S.sheet === 'menu' ? `<div class="scrim" ${act(() => { S.sheet = null; render(true); })}></div><nav class="drawer" aria-label="Menu"><div class="top"><h1>Menu</h1><span class="sp"></span>${btn(ic('close'), () => { S.sheet = null; render(true); }, 'round x', 'Close the menu')}</div>${menuList()}</nav>` : '';

/* ---- lists ---- */
const progress = t => { const n = t.scenes.flatMap(s => s.ids), d = n.filter(i => S.done.has(i)).length; return !t.free ? `${n.length} phrases` : d === n.length ? 'Finished' : d ? `${d} of ${n.length} phrases` : `${n.length} phrases`; };
const topicRow = (t, sel) => row(pic(t.id), t.title, progress(t), () => { S.last = t.id; go('topic', { id: t.id, tab: 'Library' }, { stay: wide() }); }, { lock: !t.free, sel: sel === t.id });
const saved = () => S.saved.length ? row(sq('save'), 'Saved', `${S.saved.length} phrase${S.saved.length > 1 ? 's' : ''}`, () => go('saved', { tab: 'Library' })) : '';
const topics = sel => saved() + `<h2>Free</h2>${free.map(t => topicRow(t, sel)).join('')}<h2>With the Thailand Pass</h2>${D.topics.filter(t => !t.free).map(t => topicRow(t, sel)).join('')}`;
const setTile = s => btn(`${pic(s.id)}<strong>${esc(s.title)}</strong><small>${s.words.length} words</small>${s.free ? '' : `<span class="lk">${ic('lock', 16)}</span>`}`, () => s.free ? go('set', { id: s.id, tab: 'Library' }) : go('pass', { m: s.title, tab: 'Library' }), 'tile' + (s.free ? '' : ' lock'), `${s.title}, ${s.words.length} words${s.free ? '' : ', locked'}`);
const sets = () => `<h2>Free</h2><div class="tiles">${D.sets.filter(s => s.free).map(setTile).join('')}</div><h2>With the Thailand Pass</h2><div class="tiles">${D.sets.filter(s => !s.free).map(setTile).join('')}</div>`;
const field = ph => `<label class="field">${ic('Search', 22)}<input value="${esc(S.find)}" placeholder="${ph}" aria-label="${ph}" autocomplete="off" autocorrect="off" enterkeyhint="search">${S.find ? btn(ic('close', 20), () => { S.find = ''; render(true); $('.field input').focus(); }, 'clear', 'Clear') : ''}</label>`;
const PARTS = ['Phrases', 'Words', 'Practice'];
const parts = () => `<div class="seg" role="tablist" aria-label="Parts of the Library">${PARTS.map(p => btn(`${S.part === p ? '<span class="lens" data-flip="seg"></span>' : ''}<span>${p}</span>`, () => { S.part = p; render(true); }, S.part === p ? 'on' : '', p, `role="tab" aria-selected="${S.part === p}"`)).join('')}</div>`;
const libBody = sel => S.find ? results(S.find) : parts() + `<div class="part">${S.part === 'Phrases' ? topics(sel) : S.part === 'Words' ? sets() : practice() + row(sq('wave'), 'How to read the sounds', '1 minute', () => go('sounds', { tab: 'Library' }))}</div>`;
V.Library = () => { if (!wide()) return `<main class="list"><h1>Library</h1>${field('Find a phrase, word or dish')}<div id="res">${libBody()}</div></main>`; const id = at.id || S.last || topicOf(nextNew() || course[0]).id, two = !S.find && S.part === 'Phrases'; if (!two) return `<main class="list wideList"><h1>Library</h1>${field('Phrase, word or dish')}<div id="res">${libBody()}</div></main>`; return `<main class="two"><div class="side"><h1>Library</h1>${field('Phrase, word or dish')}<div id="res">${libBody(id)}</div></div><div class="page">${topicBody(id)}</div></main>`; };
V.Phrases = () => { if (!wide()) return `<main class="list"><div class="top">${menuBtn()}</div><h1>Phrases</h1>${topics()}</main>`; const id = at.id || S.last || topicOf(nextNew() || course[0]).id; return `<main class="two"><div class="side"><h1>Phrases</h1>${topics(id)}</div><div class="page">${topicBody(id)}</div></main>`; };
V.Words = () => `<main class="list"><div class="top">${menuBtn()}</div><h1>Words</h1>${sets()}</main>`;
V.Search = () => `<main class="list"><div class="top">${back('Your phrase', () => go('Now', {}, { back: 1 }))}</div><h1>What do you want to say?</h1>${field('Type a word, phrase or dish')}<div id="res">${results(S.find)}</div></main>`;
const item = (id, ids, i) => { const p = P[id]; if (!p.free) return btn(`<span class="tx"><strong>${esc(bare(p.m))}</strong></span>${ic('lock', 18)}`, () => go('pass', { m: p.m, tab: 'Library' }), 'row lock slim', bare(p.m) + ', locked'); return `<div class="item">${btn(`<span class="m">${esc(bare(p.m))}${S.done.has(id) ? ` <span class="right">${ic('check', 16)}</span>` : ''}</span>${tune(mine(p), 23)}`, () => phrasePage(ids, i), 'openit', 'Open: ' + p.m + (S.done.has(id) ? ' Done before.' : ''))}${btn(tri(18), b => play(mine(p), b.parentNode), 'round', 'Play: ' + p.m)}</div>`; };
function phrasePage(ids, i) { if (S.run?.main) S.held = S.run; const from = at; S.run = { it: ids.map(id => ({ k: 'n', id })), i, title: '', done: () => { S.run = S.held || null; go(from.v, from, { back: 1 }); } }; clear(); go('exercise', { tab: B ? 'Library' : '' }); }
function topicBody(id) {
  const t = D.topics.find(x => x.id === id), n = t.scenes.flatMap(s => s.ids), go1 = left(n)[0] || n[0], none = t.free && !left(n).length, some = n.some(i => S.done.has(i));
  return `<div class="tophead">${pic(t.id, 'l')}<div><h1>${esc(t.title)}</h1><p class="dim">${progress(t)}</p></div></div><p class="story">${esc(t.free && t.can ? t.can : t.story)}</p>${t.scenes.map(s => `<section><h2>${esc(s.title)}</h2><div class="items">${s.ids.map(i => item(i, n, n.indexOf(i))).join('')}</div></section>`).join('')}<div class="stick">${t.free ? btn(none ? 'Repeat' : some ? 'Continue' : 'Start', () => { S.begun = t.id; phrasePage(n, n.indexOf(go1)); sound(); }, 'cta') : btn('See the Thailand Pass', () => go('pass', { m: t.title, tab: 'Library' }), 'cta')}</div>`;
}
V.topic = () => wide() ? (B ? V.Library() : V.Phrases()) : `<main class="list deep"><div class="top">${back(B ? 'Library' : 'Phrases', () => go(B ? 'Library' : 'Phrases', {}, { back: 1 }))}</div>${topicBody(at.id)}</main>`;
V.saved = () => `<main class="list"><div class="top">${back(B ? 'Library' : 'Phrases', () => go(B ? 'Library' : 'Phrases', {}, { back: 1 }))}</div><h1>Saved</h1><div class="items">${S.saved.map((i, n) => item(i, S.saved, n)).join('')}</div></main>`;
V.set = () => { const s = D.sets.find(x => x.id === at.id); return `<main class="list"><div class="top">${back('Words', () => { S.part = 'Words'; go(B ? 'Library' : 'Words', {}, { back: 1 }); })}</div><div class="tophead">${pic(s.id, 'l')}<div><h1>${esc(s.title)}</h1><p class="dim">${s.words.length} words</p></div></div>${s.note ? `<p class="story">${esc(s.note)}</p>` : ''}<div class="items">${s.words.map(x => `<div class="item">${btn(`<span class="m">${esc(x.m)}</span>${tune(mine(x), 23)}`, b => play(mine(x), b), 'openit', 'Play: ' + x.m)}${btn(tri(18), b => play(mine(x), b.parentNode), 'round', 'Play again: ' + x.m)}</div>`).join('')}</div></main>`; };
V.pass = () => `<main class="list"><div class="top">${back('the list', () => history.back())}</div><h1>${esc(at.m)}</h1><p class="story">This is part of the Thailand Pass: 90 days with all Topics and all words. It is paid once and does not renew.</p>${btn('See the Thailand Pass', () => {}, 'cta')}</main>`;

/* ---- search ---- */
const WARN = "If you have a food allergy, or a food makes you ill, don't use this app to decide what is safe to eat. Sauces, pastes and stock can have shrimp, fish or peanuts that are not named.";
const FOODY = /spic|vegeta|vegan|allerg|egg|nut|shrimp|meat|pork|fish|chicken|beef|milk|gluten/, STOP = new Set('i a an the do dont not no is it to me my you your want need please of in for how what say with t am im and'.split(' '));
function results(s) {
  const tk = s.toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter(Boolean), use = tk.filter(x => !STOP.has(x)), w = use.length ? use : tk;
  if (!w.length) { const near = ['where-toilet', 'how-much', 'dont-understand', 'help-me']; return B ? '' : `<h2>Often needed</h2><div class="items">${near.map((i, n) => item(i, near, n)).join('')}</div>`; }
  const hit = (m, all) => { const x = m.toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/), f = k => x.some(y => y.startsWith(k)); return all ? w.every(f) : w.some(k => k.length > 2 && f(k)); }, pick = (a, f) => { const y = a.filter(x => hit(f(x), true)); return y.length ? y : a.filter(x => hit(f(x), false)); };
  const ps = pick(Object.keys(P), i => P[i].m).sort((a, b) => P[b].free - P[a].free).slice(0, 12), can = ps.filter(i => P[i].free), ws = pick(D.sets.flatMap(t => t.words.map(x => ({ x, t }))), o => o.x.m).slice(0, 8), ds = pick(D.dishes, d => d.name).slice(0, 6);
  if (!ps.length && !ws.length && !ds.length) return '<p class="story">Nothing found. Try one word, for example “water”.</p>';
  return (FOODY.test(s.toLowerCase()) || ds.length ? `<p class="warn">${WARN}</p>` : '') + (ps.length ? '<h2>Phrases</h2><div class="items">' + ps.map(i => item(i, can, can.indexOf(i))).join('') + '</div>' : '') + (ws.length ? '<h2>Words</h2>' + ws.map(o => row('', o.x.m, o.t.title, () => o.t.free ? go('set', { id: o.t.id, tab: 'Library' }) : go('pass', { m: o.t.title, tab: 'Library' }), { lock: !o.t.free })).join('') : '') + (ds.length ? '<h2>Dishes</h2>' + ds.map(d => row(`<span class="pic">${dishPic(d.slug)}</span>`, d.name, '', () => go('dish', { id: d.slug, tab: 'Food' }))).join('') : '');
}
let lt; document.addEventListener('input', e => { if (!e.target.matches('.field input')) return; const was = !!S.find; S.find = e.target.value; clearTimeout(lt); lt = setTimeout(() => note({ typed: S.find, on: at.v }), 600); if (was !== !!S.find) { const c = e.target.selectionStart; render(true); const f = $('.field input'); f.focus(); f.setSelectionRange(c, c); } else { $('#res').innerHTML = at.v === 'Search' ? results(S.find) : libBody(); } });

/* ---- food, sounds, settings ---- */
const KINDS = { rice: 'Rice dishes', noodles: 'Noodles', noodle: 'Noodles', soup: 'Curries and soups', curry: 'Curries and soups' };
V.Food = () => `<main class="list food">${B ? '' : `<div class="top">${menuBtn()}</div>`}<h1>Food</h1><p class="sub">Open a dish and learn how to order it.</p><p class="warn">${WARN}</p>${[...new Set(D.dishes.map(d => d.kind))].map(k => `<h2>${KINDS[k] || k[0].toUpperCase() + k.slice(1)}</h2><div class="dishes">${D.dishes.filter(d => d.kind === k).map(d => btn(`${dishPic(d.slug)}<strong>${esc(d.name)}</strong>`, () => go('dish', { id: d.slug, tab: 'Food' }), 'dish', d.name)).join('')}</div>`).join('')}</main>`;
V.dish = () => { const d = D.dishes.find(x => x.slug === at.id), l = mine(d); return `<main class="list onedish"><div class="top">${back('Food', () => go('Food', {}, { back: 1 }))}</div><div class="plates">${dishPic(d.slug)}</div><h1>${esc(d.name)}</h1><p class="story">${esc(d.d)}</p><p class="who">Order it</p><div class="item">${btn(tune(l, wide() ? 40 : 30), b => play(l, b), 'openit', 'Play')}${btn(tri(20), b => play(l, b.parentNode), 'round', 'Play the order')}</div><p class="warn">${WARN}</p></main>`; };
V.sounds = () => `<main class="list"><div class="top">${back(B ? 'Library' : 'Your phrase', () => history.back())}</div><h1>How to read the sounds</h1><p class="story">The line under a word shows how your voice moves. The colour shows which of the five tones it is.</p><div class="tones">${Object.keys(TONE).map(t => `<div style="--c:var(--${t})"><svg aria-hidden="true" viewBox="0 0 1 1" preserveAspectRatio="none"><path d="${path(t)}"/></svg><strong>${t[0].toUpperCase() + t.slice(1)} tone</strong></div>`).join('')}</div></main>`;
const seg = (list, cur, f, n) => `<div class="seg">${list.map(([v, t]) => btn(`${cur === v ? `<span class="lens" data-flip="${n}"></span>` : ''}<span>${t}</span>`, () => { f(v); render(true); }, cur === v ? 'on' : '', t.replace(/<[^>]+>/g, '') || v)).join('')}</div>`;
V.Settings = () => `<main class="list">${B ? '' : `<div class="top">${menuBtn()}</div>`}<h1>Settings</h1><h2>Your polite word</h2><p class="dim sm">Men usually say kráp, women usually say kâ.</p>${seg([['m', 'kráp'], ['f', 'kâ']], S.voice, v => { S.voice = v; keep.set('voice', v); }, 'sv')}<h2>Theme</h2>${seg([['light', 'Light'], ['same', 'Same as phone'], ['dark', 'Dark']], S.theme, setTheme, 'st')}<h2>Help</h2>${row(sq('wave'), 'How to read the sounds', '1 minute', () => go('sounds', { tab: 'Settings' }))}</main>`;

/* ---- on the screen ---- */
const rail = () => B ? `<nav class="rail" aria-label="Main">${logo}${TABS.map(t => { const on = tabOf() === t; return btn(`${on ? '<span class="lens" data-flip="rail"></span>' : ''}<span class="face">${ic(t, 24, on)}<span>${t}</span></span>`, () => go(t, {}, { way: 0 }), 'tab' + (on ? ' on' : ''), t, on ? 'aria-current="page"' : ''); }).join('')}</nav>` : `<nav class="rail wide" aria-label="Menu">${menuList()}</nav>`;
function fit() {
  const r = S.run, box = $('.stage .words'); if (box && r) { const f = face(r.it[r.i]), b = box.parentNode, h1 = $('.huge', b), W = b.clientWidth - (wide() ? 0 : 4), H = b.clientHeight - parseFloat(getComputedStyle(b).paddingTop) - (h1 ? h1.offsetHeight : 0); const w = best(f.l, W, H, wide() ? (f.ask ? 96 : 104) : 48, 22, wide() ? 2 : 4); box.innerHTML = tune(f.l, w, { ring: 1, c: fresh ? 'draw' : '' }); }
}
let fresh = true, keyOf = '';
function render(same) {
  const y = scrollY, old = new Map($$('[data-flip]').map(e => [e.dataset.flip, e.getBoundingClientRect()])), side = $('.side')?.scrollTop, dr = $('.drawer')?.scrollTop, hid = !!$('.words.hid');
  acts = []; const page = V[at.v](), bar = wide() ? '' : B ? (at.v === 'exercise' ? '' : tabBar()) : at.v === 'Now' ? composer() : '';
  const r = S.run, key = at.v + (at.id || '') + (r ? r.i + ':' + S.sel + S.pick : ''); fresh = key !== keyOf; keyOf = key;
  $('#app').innerHTML = (wide() ? rail() : '') + page + bar + drawer(); document.body.className = (B ? 'b' : 'd') + (bar ? ' bar' : ''); if (same) scrollTo(0, y); if ($('.side') && side) $('.side').scrollTop = side; if ($('.drawer') && dr) $('.drawer').scrollTop = dr;
  fit(); if (hid && S.shown) $('.words')?.classList.add('told');
  if (!same && way && !calm()) $('main')?.classList.add(way > 0 ? 'in' : 'out');
  if (!calm()) $$('[data-flip]').forEach(e => { const a = old.get(e.dataset.flip), b = e.getBoundingClientRect(); if (!a || !a.width || !b.width) return; const x = a.left - b.left, z = a.top - b.top; if (Math.abs(x) + Math.abs(z) < 1) return; const c = getComputedStyle(e).transform, base = c === 'none' ? '' : c; e.animate([{ transform: `translate(${x}px,${z}px) ${base}` }, { transform: base || 'none' }], { duration: e.dataset.flip === 'step' ? 420 : 300, easing: 'cubic-bezier(.34,1.3,.64,1)' }); });
  ahead(); const m = S.run?.it[S.run.i]; note({ page: at.v, id: [HOME, 'exercise'].includes(at.v) ? (m ? m.k + ':' + (m.id || S.run.i) : 'end') : at.id || S.part });
}
let tw = innerWidth, th = innerHeight; addEventListener('resize', () => { if (innerWidth === tw && Math.abs(innerHeight - th) < 2) return; tw = innerWidth; th = innerHeight; if (document.activeElement?.matches('input')) return; render(true); });
setTheme(S.theme); if (q.get('i')) { lineUp(); const n = +q.get('i'); S.run.it.slice(0, n).forEach(x => { if (x.id && x.k !== 'a') { S.done.add(x.id); (x.k === 'n' ? (S.run.fresh ||= []) : (S.run.old ||= [])).push(x.id); } }); S.run.i = Math.min(n, S.run.it.length); } if (q.get('part')) S.part = q.get('part'); if (q.get('find')) S.find = q.get('find'); if (q.get('menu')) S.sheet = 'menu';
history.replaceState(at, ''); way = 0; render(); const refit = () => { ctx = document.createElement('canvas').getContext('2d'); fresh = false; fit(); }; document.fonts?.load('600 30px "Noto Sans"', 'aǎɔə\u0301').then(refit); document.fonts?.addEventListener('loadingdone', refit);
})();
