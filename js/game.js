/* Dragonstaff: The Stillness — game logic.
   Art is loaded from assets/<code>.png (or .jpg/.webp). Anything missing falls back to drawn placeholder art. */
(() => {
'use strict';

const DATA = window.GAME_DATA;
const SAVE_KEY = 'dragonstaff-stillness-v1';
const XP_MOVE = 10, XP_PHASE = 25;

/* ---------------- content ---------------- */
const CHARACTERS = [
  { id: 'ranger', name: 'The Ranger', desc: 'Quick feet, quicker hands. Reads the wind before she moves.', color: '#5f9c5a' },
  { id: 'monk', name: 'The Monk', desc: 'Patient and precise. Every rotation is a breath.', color: '#d58a3a' },
  { id: 'tinker', name: 'The Tinker', desc: 'Takes every move apart to see how it spins.', color: '#4f5fae' },
];
const STAFFS = [
  { id: 'oakheart', name: 'Oakheart', desc: 'Carved oak, brass hubs, ember tips.', shaft: '#6b4423', hub: '#c9a04a', tip: '#ffb347' },
  { id: 'tidecaller', name: 'Tidecaller', desc: 'Silver driftwood, water-orb tips.', shaft: '#d8d4c8', hub: '#a9b8c8', tip: '#4fd1c5' },
  { id: 'stormforged', name: 'Stormforged', desc: 'Blackened steel, lightning tips.', shaft: '#2b2f3a', hub: '#7d6aa8', tip: '#b98cff' },
  { id: 'aurex', name: "Aurex's Staff", desc: 'Earned by waking Aurex.', shaft: '#efe6cf', hub: '#e3b94b', tip: '#fff3b0', locked: true },
];
const INTRO = [
  'Long ago, the great dragon Aurex kept the world of Rotara turning. Its endless dance moved the winds, the tides and the seasons.',
  'Aurex taught the dance to the Flowkeepers, who carried it in their dragon staffs.',
  'But Aurex grew weary. It coiled around the floating Skyhold, and fell asleep.',
  'Without the dance, the Stillness crept across the land. Waterfalls froze mid-fall. The windmills stopped.',
  'One by one, the Stillness froze the Wardens who guarded the dance.',
  'In a forgotten shrine, a new apprentice finds a dragon staff. The turning begins again with you.',
];
const PALETTES = {
  greenreach: ['#fbe7b8', '#a7d3e3', '#9cc08a', '#6f9e62', '#45704a'],
  tidewild: ['#fde3c4', '#86d4d0', '#4f9c95', '#2f7775', '#1d5157'],
  stormspire: ['#dbe4f0', '#6a89b3', '#7f95b6', '#566f91', '#33496a'],
  skyhold: ['#f5d3ee', '#6d4b9c', '#8a6bb8', '#64479a', '#3d2a66'],
  title: ['#ffd9a0', '#7aa7cf', '#7fa98a', '#4d7a62', '#2b4a45'],
  world: ['#cfe7ef', '#5f97b8', '#6f9f7e', '#4b7c68', '#2d5160'],
};
// Hotspot positions on the 1600x900 maps. Adjusted to the real art once it arrives.
const WORLD_SPOTS = { greenreach: [370, 600], tidewild: [1210, 590], stormspire: [1150, 215], skyhold: [570, 215] };
const BIOME_SPOTS = {
  greenreach: [[400, 640], [440, 345], [1090, 700], [1250, 290]],
  tidewild: [[225, 425], [425, 300], [680, 215], [990, 275], [1300, 180], [1460, 560], [1185, 715], [780, 700], [300, 640]],
  stormspire: [[265, 640], [655, 665], [805, 475], [995, 325], [683, 292], [826, 118]],
  skyhold: [[800, 450]],
};
// Where each character's hand is in its art (fraction of width, fraction of height) and the art's width/height ratio.
const CHAR_HAND = { tinker: [0.88, 0.544, 0.358], monk: [0.905, 0.535, 0.378], ranger: [0.93, 0.523, 0.486] };
function tokenSVG([nx, ny]) {
  const id = S.char || 'ranger', [fx, fy, ar] = CHAR_HAND[id] || CHAR_HAND.ranger;
  const h = 130, w = h * ar, x = nx - 40 - w, y = ny - h + 20;
  const hx = x + fx * w, hy = y + fy * h, sl = h * 0.95;
  const ch = CHARACTERS.find(c => c.id === id) || CHARACTERS[0], st = STAFFS.find(z => z.id === S.staff) || STAFFS[0];
  return `<g class="token"><g class="bob">
    <image id="token" href="${charSVG(ch)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>
    <image id="tokstaff" class="spin-staff" href="${staffSVG(st)}" x="${hx - sl / 2}" y="${hy - sl / 2}" width="${sl}" height="${sl}"/>
  </g></g>`;
}
const RANKS = [[0, 'Apprentice'], [400, 'Spinner'], [1000, 'Weaver'], [1800, 'Flowkeeper'], [2400, 'Dragon Dancer']];

/* ---------------- state ---------------- */
const fresh = () => ({ name: '', char: null, staff: null, introSeen: false, done: {}, freed: {}, explore: false, unlockAll: false, started: false });
let S = load();
let view = { screen: 'title' };
function load() {
  try { const o = Object.assign(fresh(), JSON.parse(localStorage.getItem(SAVE_KEY)) || {}); return o; } catch (e) { return fresh(); }
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } }

/* ---------------- helpers ---------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = $('#app'), modalRoot = $('#modal-root');
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 2200);
}
const svgURI = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let s = hash(seed) || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909)) >>> 0) / 4294967296; }

/* ---------------- art loading ---------------- */
const artCache = {};
function loadArt(code, key) {
  const id = code + (key ? ':k' : '');
  if (artCache[id]) return artCache[id];
  const tryExt = (exts) => new Promise(resolve => {
    if (!exts.length) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => tryExt(exts.slice(1)).then(resolve);
    img.src = `assets/${code}.${exts[0]}`;
  });
  artCache[id] = tryExt(['png', 'jpg', 'webp']).then(img => img ? (key ? chromaKey(img) : img.src) : null);
  return artCache[id];
}
// Remove the flat green background from cut-out art (characters, staffs, bosses).
function chromaKey(img) {
  try {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], gr = p[i + 1], b = p[i + 2];
      const excess = gr - Math.max(r, b);
      if (gr > 90 && excess > 60) p[i + 3] = 0;
      else if (excess > 18) { p[i + 3] = Math.max(0, 255 - (excess - 18) * 5); p[i + 1] = Math.max(r, b); }
    }
    g.putImageData(d, 0, 0);
    return c.toDataURL('image/png');
  } catch (e) { return img.src; }
}
function applyArt(el, code, { key = false, attr = 'bg' } = {}) {
  loadArt(code, key).then(url => {
    if (!url || !el.isConnected) return;
    if (attr === 'bg') el.style.backgroundImage = `url("${url}")`;
    else if (attr === 'href') el.setAttribute('href', url);
    else el.src = url;
    el.dataset.real = '1';
  });
}

/* ---------------- placeholder art ---------------- */
function sceneSVG(seed, pal) {
  const r = rng(seed);
  const [s1, s2, a, b, c] = pal;
  const ridge = (base, amp, color, n) => {
    let d = `M0 900 L0 ${base}`;
    for (let i = 0; i <= n; i++) { const x = (1600 / n) * i; d += ` Q ${x - 800 / n} ${base - amp * (0.5 + r())} ${x} ${base - amp * r() * 0.6}`; }
    return `<path d="${d} L1600 900 Z" fill="${color}"/>`;
  };
  return svgURI(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="sky" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient>
    <radialGradient id="sun" cx="${20 + r() * 60}%" cy="30%" r="35%"><stop offset="0" stop-color="#fff6dc" stop-opacity=".8"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></radialGradient></defs>
    <rect width="1600" height="900" fill="url(#sky)"/><rect width="1600" height="900" fill="url(#sun)"/>
    ${ridge(520, 160, a, 5)}${ridge(640, 140, b, 7)}${ridge(780, 110, c, 9)}
  </svg>`);
}
function staffSVG(st) {
  const hub = (cx) => {
    let s = '';
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * Math.PI * 2 + (cx < 200 ? Math.PI : 0) + Math.PI / 5;
      const x = cx + Math.cos(ang) * 58, y = 200 + Math.sin(ang) * 58;
      s += `<line x1="${cx}" y1="200" x2="${x}" y2="${y}" stroke="${st.hub}" stroke-width="5" stroke-linecap="round"/>`;
      s += `<circle cx="${x}" cy="${y}" r="11" fill="${st.tip}" filter="url(#glow)"/>`;
    }
    return s + `<circle cx="${cx}" cy="200" r="13" fill="${st.hub}" stroke="#00000055" stroke-width="2"/>`;
  };
  return svgURI(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
    <defs><filter id="glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <rect x="70" y="194" width="260" height="12" rx="6" fill="${st.shaft}" stroke="#00000044" stroke-width="2"/>
    ${hub(70)}${hub(330)}</svg>`);
}
function charSVG(ch) {
  return svgURI(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400">
    <ellipse cx="150" cy="385" rx="70" ry="9" fill="#00000033"/>
    <path d="M150 40 C100 40 88 95 92 140 L60 360 Q150 390 240 360 L208 140 C212 95 200 40 150 40 Z" fill="${ch.color}"/>
    <path d="M150 62 C118 62 110 100 114 132 Q150 150 186 132 C190 100 182 62 150 62 Z" fill="#1d2230"/>
    <circle cx="137" cy="112" r="4" fill="#f6f1e7"/><circle cx="163" cy="112" r="4" fill="#f6f1e7"/>
    <path d="M92 190 Q60 230 70 270" stroke="${ch.color}" stroke-width="22" fill="none" stroke-linecap="round"/>
    <path d="M208 190 Q240 230 230 270" stroke="${ch.color}" stroke-width="22" fill="none" stroke-linecap="round"/>
    <path d="M100 210 L200 210" stroke="#00000022" stroke-width="10"/></svg>`);
}

/* ---------------- progress logic ---------------- */
const allContinents = DATA;
const biomeIndex = {};
DATA.forEach((c, ci) => c.biomes.forEach((b, bi) => { biomeIndex[b.id] = { c, ci, b, bi }; }));
const isDone = id => !!S.done[id];
const doneCount = b => b.nodes.filter(n => isDone(n.id)).length;
const phasesDone = b => b.boss.phases.filter(p => isDone('boss:' + p.id)).length;
function biomeProgress(b) {
  const total = b.nodes.length + b.boss.phases.length;
  return (doneCount(b) + phasesDone(b)) / total;
}
function continentUnlocked(ci) {
  if (S.unlockAll || ci === 0) return true;
  const prev = DATA[ci - 1];
  return !!S.freed[prev.biomes[prev.biomes.length - 1].id];
}
function biomeUnlocked(ci, bi) {
  if (S.unlockAll) return true;
  if (!continentUnlocked(ci)) return false;
  return bi === 0 || !!S.freed[DATA[ci].biomes[bi - 1].id];
}
const bossUnlocked = b => S.unlockAll || doneCount(b) === b.nodes.length;
// Explore mode lets you look inside locked areas; locks still show and progress can't be recorded there.
const canEnterContinent = ci => continentUnlocked(ci) || S.explore;
const canEnterBiome = (ci, bi) => biomeUnlocked(ci, bi) || S.explore;
function continentStats(c) {
  let done = 0, total = 0;
  c.biomes.forEach(b => { done += doneCount(b) + phasesDone(b); total += b.nodes.length + b.boss.phases.length; });
  return { done, total };
}
function xp() {
  let x = 0;
  for (const k in S.done) if (S.done[k]) x += k.startsWith('boss:') ? XP_PHASE : XP_MOVE;
  return x;
}
const rank = () => RANKS.filter(([min]) => xp() >= min).pop()[1];

/* ---------------- navigation ---------------- */
function go(screen, extra = {}) { view = Object.assign({ screen }, extra); hideHover(); render(); }
function render() {
  const fn = { title: renderTitle, character: renderCharacter, staff: renderStaff, intro: renderIntro, world: renderWorld, continent: renderContinent, biome: renderBiome }[view.screen];
  fn();
}
function topbar({ back, title, sub, extra = '' }) {
  const ch = CHARACTERS.find(c => c.id === S.char) || CHARACTERS[0];
  return `<div class="topbar">
    ${back ? `<button class="iconbtn" data-act="back" aria-label="Back">&#8592;</button>` : ''}
    <div><div class="title">${esc(title)}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>
    ${extra}<div class="spacer"></div>
    <span class="chip"><span class="avatar" data-avatar></span>${esc(S.name || ch.name)} · ${rank()}</span>
    <button class="chip explore ${S.explore ? 'on' : ''}" data-act="explore" title="Look inside locked areas without unlocking them">&#128065; Explore ${S.explore ? 'on' : 'off'}</button>
    <span class="chip">&#10022; ${xp()} XP</span>
    <button class="iconbtn" data-act="settings" aria-label="Settings">&#9881;</button>
  </div>`;
}
function wireTopbar(root, backFn) {
  const b = root.querySelector('[data-act=back]'); if (b) b.onclick = backFn;
  root.querySelector('[data-act=settings]').onclick = openSettings;
  const ex = root.querySelector('[data-act=explore]');
  if (ex) ex.onclick = () => { S.explore = !S.explore; save(); render(); toast(S.explore ? 'Explore on: you can look inside locked areas. Locks stay until you earn them.' : 'Explore off.'); };
  const av = root.querySelector('[data-avatar]');
  if (av) { const ch = CHARACTERS.find(c => c.id === S.char) || CHARACTERS[0]; av.style.backgroundImage = `url("${charSVG(ch)}")`; applyArt(av, 'char-' + ch.id, { key: true }); }
}

/* ---------------- title ---------------- */
function renderTitle() {
  const hasSave = S.started;
  const st = STAFFS.find(s => s.id === S.staff) || STAFFS[0];
  app.innerHTML = `<div class="screen title-screen">
    <div class="bg" id="bg" style="background-image:url('${sceneSVG('title', PALETTES.title)}')"></div>
    <div class="center placeholder">
      <img class="title-staff" id="tstaff" src="${staffSVG(st)}" alt="">
      <div class="logo">DRAGONSTAFF<small>THE STILLNESS</small></div>
      <div class="actions">
        ${hasSave ? `<button class="btn primary" data-act="continue">Continue</button>` : ''}
        <button class="btn ${hasSave ? '' : 'primary'}" data-act="new">New game</button>
      </div>
    </div></div>`;
  const bg = $('#bg');
  loadArt('title-art').then(url => { if (url && bg.isConnected) { bg.style.backgroundImage = `url("${url}")`; $('#tstaff').style.display = 'none'; app.querySelector('.center').classList.remove('placeholder'); } });
  const cont = app.querySelector('[data-act=continue]');
  if (cont) cont.onclick = () => go('world');
  app.querySelector('[data-act=new]').onclick = () => {
    if (hasSave && !confirm('Start a new game? Your current progress will be erased.')) return;
    S = fresh(); save(); go('character');
  };
}

/* ---------------- selection ---------------- */
function renderCharacter() {
  const pick = S.char || 'ranger';
  app.innerHTML = `<div class="screen select-screen">
    <div class="head"><h1>Choose your flow artist</h1><div class="muted">Your choice is cosmetic. Every path through Rotara is the same.</div></div>
    <div class="cards">${CHARACTERS.map(c => `
      <button class="card ${c.id === pick ? 'selected' : ''}" data-id="${c.id}">
        <div class="art"><img data-char="${c.id}" src="${charSVG(c)}" alt=""></div>
        <div class="name">${c.name}</div><div class="desc">${c.desc}</div>
      </button>`).join('')}</div>
    <div class="select-footer">
      <input id="pname" type="text" maxlength="24" placeholder="Your name (optional)" value="${esc(S.name)}">
      <button class="btn primary" data-act="next">Choose your staff &#8594;</button>
    </div></div>`;
  app.querySelectorAll('[data-char]').forEach(img => applyArt(img, 'char-' + img.dataset.char, { key: true, attr: 'src' }));
  let sel = pick;
  app.querySelectorAll('.card').forEach(card => card.onclick = () => {
    sel = card.dataset.id; app.querySelectorAll('.card').forEach(c => c.classList.toggle('selected', c === card));
  });
  app.querySelector('[data-act=next]').onclick = () => { S.char = sel; S.name = $('#pname').value.trim(); save(); go('staff'); };
}
function renderStaff() {
  const pick = S.staff || 'oakheart';
  const aurexOpen = !!S.freed['aurex-summit'];
  app.innerHTML = `<div class="screen select-screen">
    <div class="head"><h1>Choose your dragon staff</h1><div class="muted">Swap it any time from the settings menu.</div></div>
    <div class="cards">${STAFFS.map(s => {
      const locked = s.locked && !aurexOpen;
      return `<button class="card ${s.id === pick ? 'selected' : ''} ${locked ? 'locked' : ''}" data-id="${s.id}" ${locked ? 'disabled' : ''}>
        <div class="art staff-art"><img data-staff="${s.id}" src="${staffSVG(s)}" alt=""></div>
        <div class="name">${locked ? '&#128274; ' : ''}${s.name}</div><div class="desc">${s.desc}</div>
      </button>`; }).join('')}</div>
    <div class="select-footer">
      <button class="btn" data-act="back">&#8592; Back</button>
      <button class="btn primary" data-act="next">${S.started ? 'Done' : 'Begin the journey'} &#8594;</button>
    </div></div>`;
  app.querySelectorAll('[data-staff]').forEach(img => applyArt(img, 'staff-' + img.dataset.staff, { key: true, attr: 'src' }));
  let sel = pick;
  app.querySelectorAll('.card:not(.locked)').forEach(card => card.onclick = () => {
    sel = card.dataset.id; app.querySelectorAll('.card').forEach(c => c.classList.toggle('selected', c === card));
  });
  app.querySelector('[data-act=back]').onclick = () => go('character');
  app.querySelector('[data-act=next]').onclick = () => {
    S.staff = sel; const first = !S.started; S.started = true; save();
    go(first && !S.introSeen ? 'intro' : 'world', { i: 0 });
  };
}

/* ---------------- intro ---------------- */
function renderIntro() {
  const i = view.i || 0;
  const pals = [PALETTES.title, PALETTES.world, PALETTES.skyhold, PALETTES.stormspire, PALETTES.tidewild, PALETTES.greenreach];
  app.innerHTML = `<div class="screen intro-screen">
    <div class="bg" id="bg" style="background-image:url('${sceneSVG('intro' + i, pals[i])}')"></div>
    <div class="intro-controls"><button class="btn small" data-act="skip">Skip intro</button></div>
    <div class="caption">${esc(INTRO[i])}</div>
    <div class="dots">${INTRO.map((_, k) => `<span class="${k === i ? 'on' : ''}"></span>`).join('')}</div>
  </div>`;
  applyArt($('#bg'), 'intro-' + (i + 1));
  const next = () => {
    clearTimeout(renderIntro._t);
    if (i + 1 < INTRO.length) go('intro', { i: i + 1 });
    else { S.introSeen = true; save(); go('world'); }
  };
  renderIntro._t = setTimeout(next, 9000);
  app.querySelector('.screen').onclick = e => { if (!e.target.closest('[data-act=skip]')) next(); };
  app.querySelector('[data-act=skip]').onclick = () => { clearTimeout(renderIntro._t); S.introSeen = true; save(); go('world'); };
}

/* ---------------- map building blocks ---------------- */
function smoothPath(pts) {
  if (pts.length < 2) return '';
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`;
  }
  return d;
}
function trailSVG(d, dim) {
  return `<path class="trail-under ${dim ? 'dim' : ''}" d="${d}"/><path class="trail ${dim ? 'dim' : ''}" d="${d}"/>`;
}
function spotSVG({ x, y, label, sub, state, color, idx }) {
  const locked = state === 'locked', done = state === 'done';
  const fill = locked ? '#3a404d' : done ? color : '#1a2030';
  return `<g class="spot ${locked ? (S.explore ? 'locked peek' : 'locked') : ''}" data-idx="${idx}" tabindex="0">
    ${state === 'open' ? `<circle class="pulse" cx="${x}" cy="${y}" r="52" fill="none" stroke="${color}" stroke-width="4"/>` : ''}
    <g class="ring"><circle cx="${x}" cy="${y}" r="44" fill="${fill}" stroke="${locked ? '#6b7280' : color}" stroke-width="6"/>
    <text x="${x}" y="${y + 10}" text-anchor="middle" font-size="30" fill="${done ? '#14200f' : '#f6f1e7'}" style="font-weight:800">${locked ? '&#128274;' : done ? '&#10003;' : idx + 1}</text></g>
    <text class="spot-label" x="${x}" y="${y + 84}" text-anchor="middle" font-size="30">${esc(label)}</text>
    ${sub ? `<text class="spot-sub" x="${x}" y="${y + 114}" text-anchor="middle" font-size="20">${esc(sub)}</text>` : ''}
  </g>`;
}

/* ---------------- world ---------------- */
function renderWorld() {
  const spots = DATA.map((c, ci) => {
    const [x, y] = WORLD_SPOTS[c.id], st = continentStats(c);
    const unlocked = continentUnlocked(ci), last = c.biomes[c.biomes.length - 1];
    const state = !unlocked ? 'locked' : S.freed[last.id] ? 'done' : 'open';
    return { x, y, label: c.name, sub: `${c.level} · ${st.done}/${st.total}`, state, color: c.color, idx: ci };
  });
  const pts = spots.map(s => [s.x, s.y]);
  const order = [0, 1, 2, 3].map(i => pts[i]);
  app.innerHTML = `<div class="screen">
    <div class="bg" id="bg" style="background-image:url('${sceneSVG('world', PALETTES.world)}')"></div>
    ${topbar({ title: 'Rotara', sub: 'Choose a land' })}
    <div class="map-wrap"><svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet">
      <image id="mapimg" x="0" y="0" width="1600" height="900" preserveAspectRatio="xMidYMid slice" href="${sceneSVG('world', PALETTES.world)}"/>
      ${trailSVG(smoothPath(order))}
      ${spots.map(spotSVG).join('')}
    </svg></div></div>`;
  applyArt($('#bg'), 'map-world'); applyArt($('#mapimg'), 'map-world', { attr: 'href' }); $('#bg').classList.add('backdrop');
  wireTopbar(app, null);
  app.querySelectorAll('.spot').forEach(g => {
    const open = () => {
      const ci = +g.dataset.idx;
      if (!canEnterContinent(ci)) return toast(`Free ${DATA[ci - 1].biomes.slice(-1)[0].boss.name.replace(/^The /, 'the ')} to open ${DATA[ci].name}.`);
      if (DATA[ci].biomes.length === 1) go('biome', { ci, bi: 0 }); else go('continent', { ci });
    };
    g.onclick = open; g.onkeydown = e => { if (e.key === 'Enter') open(); };
  });
}

/* ---------------- continent ---------------- */
function renderContinent() {
  const ci = view.ci, c = DATA[ci], pos = BIOME_SPOTS[c.id];
  const spots = c.biomes.map((b, bi) => {
    const unlocked = biomeUnlocked(ci, bi);
    const state = !unlocked ? 'locked' : S.freed[b.id] ? 'done' : 'open';
    const total = b.nodes.length + b.boss.phases.length;
    return { x: pos[bi][0], y: pos[bi][1], label: b.name, sub: `${doneCount(b) + phasesDone(b)}/${total}`, state, color: c.color, idx: bi };
  });
  const freedUpTo = spots.filter(s => s.state !== 'locked').length;
  const pts = spots.map(s => [s.x, s.y]);
  const st = continentStats(c);
  app.innerHTML = `<div class="screen">
    <div class="bg" id="bg" style="background-image:url('${sceneSVG(c.id, PALETTES[c.id])}')"></div>
    ${topbar({ back: true, title: c.name, sub: `${c.level} · ${st.done} of ${st.total} cleared` })}
    <div class="map-wrap"><svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet">
      <image id="mapimg" x="0" y="0" width="1600" height="900" preserveAspectRatio="xMidYMid slice" href="${sceneSVG(c.id, PALETTES[c.id])}"/>
      ${trailSVG(smoothPath(pts), true)}${trailSVG(smoothPath(pts.slice(0, Math.max(1, freedUpTo))))}
      ${spots.map(spotSVG).join('')}
    </svg></div></div>`;
  applyArt($('#bg'), 'map-' + c.id); applyArt($('#mapimg'), 'map-' + c.id, { attr: 'href' }); $('#bg').classList.add('backdrop');
  wireTopbar(app, () => go('world'));
  app.querySelectorAll('.spot').forEach(g => {
    const open = () => {
      const bi = +g.dataset.idx;
      if (!canEnterBiome(ci, bi)) return toast(`Break the Still Knot in ${c.biomes[bi - 1].name} first.`);
      go('biome', { ci, bi });
    };
    g.onclick = open; g.onkeydown = e => { if (e.key === 'Enter') open(); };
  });
}

/* ---------------- biome ---------------- */
const portrait = () => window.innerHeight > window.innerWidth * 1.1;
function biomePoints(n) {
  const pts = [], count = n + 1, tall = portrait();
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    let x, y;
    if (count === 1) { x = tall ? 450 : 800; y = tall ? 800 : 470; }
    else if (tall) { x = 450 + Math.sin(t * Math.PI * 2.3) * 230; y = 1440 - t * 1220; }
    else { x = 170 + t * 1230; y = 720 - t * 430 + Math.sin(t * Math.PI * 2.3) * 105; }
    pts.push([Math.round(x), Math.round(y)]);
  }
  return pts;
}
function renderBiome() {
  const { ci, bi } = view, c = DATA[ci], b = c.biomes[bi];
  const pts = biomePoints(b.nodes.length);
  const p = biomeProgress(b), freed = !!S.freed[b.id];
  const bossOpen = bossUnlocked(b);
  const areaLocked = !biomeUnlocked(ci, bi);
  const nextIdx = b.nodes.findIndex(n => !isDone(n.id));
  const tokenAt = nextIdx >= 0 ? pts[nextIdx] : pts[pts.length - 1];
  const nodesSVG = b.nodes.map((n, i) => {
    const [x, y] = pts[i], done = isDone(n.id);
    return `<g class="node" data-i="${i}" tabindex="0" aria-label="${esc(n.t)}">
      ${i === nextIdx ? `<circle class="pulse" cx="${x}" cy="${y}" r="42" fill="none" stroke="${c.color}" stroke-width="4"/>` : ''}
      <g class="ring"><circle cx="${x}" cy="${y}" r="34" fill="${done ? c.color : '#1a2030'}" stroke="${done ? '#fff8' : c.color}" stroke-width="5"/>
      <text x="${x}" y="${y + 9}" text-anchor="middle" font-size="26" fill="${done ? '#14200f' : '#f6f1e7'}">${done ? '&#10003;' : i + 1}</text></g></g>`;
  }).join('');
  const [bx, by] = pts[pts.length - 1];
  const bossCol = b.boss.kind === 'knot' ? '#9fb3d1' : b.boss.kind === 'warden' ? '#f2c46b' : '#c58af0';
  const bossLabel = b.boss.kind === 'knot' ? 'STILL KNOT' : b.boss.kind === 'warden' ? 'WARDEN' : 'FINAL';
  const bossSVG = `<g class="node boss ${bossOpen ? '' : S.explore ? 'locked peek' : 'locked'}" data-boss="1" tabindex="0" aria-label="${esc(b.boss.name)}">
    ${bossOpen && !freed ? `<circle class="pulse" cx="${bx}" cy="${by}" r="64" fill="none" stroke="${bossCol}" stroke-width="5"/>` : ''}
    <g class="ring"><circle cx="${bx}" cy="${by}" r="54" fill="${freed ? bossCol : bossOpen ? '#20283a' : '#3a404d'}" stroke="${bossOpen ? bossCol : '#6b7280'}" stroke-width="7" stroke-dasharray="${freed ? '' : '10 6'}"/>
    <text x="${bx}" y="${by + 14}" text-anchor="middle" font-size="38" fill="${freed ? '#1a1206' : '#f6f1e7'}">${freed ? '&#10003;' : bossOpen ? '&#10022;' : '&#128274;'}</text></g>
    <text class="spot-sub" x="${bx}" y="${by + 88}" text-anchor="middle" font-size="20">${bossLabel}${b.boss.phases.length > 1 ? ' · ' + b.boss.phases.length + ' PHASES' : ''}</text></g>`;
  const filter = freed ? 'none' : `grayscale(${(1 - p).toFixed(2)}) brightness(${(0.78 + 0.22 * p).toFixed(2)})`;
  app.innerHTML = `<div class="screen">
    <div class="bg" id="bg" style="background-image:url('${sceneSVG(b.id, PALETTES[c.id])}');filter:${filter}"></div>
    ${topbar({ back: true, title: b.name, sub: `${areaLocked ? '&#128274; Locked · exploring · ' : ''}${c.name} · ${doneCount(b)}/${b.nodes.length} moves · ${freed ? 'freed' : bossOpen ? 'boss ready' : 'boss sealed'}`,
      extra: `<div style="width:160px" class="bar"><i style="width:${Math.round(p * 100)}%"></i></div>` })}
    <div class="map-wrap"><svg viewBox="${portrait() ? '0 0 900 1600' : '0 0 1600 900'}" preserveAspectRatio="xMidYMid meet">
      ${trailSVG(smoothPath(pts))}
      ${nodesSVG}${bossSVG}
      ${tokenSVG(tokenAt)}
    </svg></div></div>`;
  applyArt($('#bg'), 'bio-' + b.id);
  applyArt($('#token'), 'char-' + (S.char || 'ranger'), { key: true, attr: 'href' });
  applyArt($('#tokstaff'), 'staff-' + (S.staff || 'oakheart'), { key: true, attr: 'href' });
  wireTopbar(app, () => (c.biomes.length === 1 ? go('world') : go('continent', { ci })));
  app.querySelectorAll('.node').forEach(g => {
    const isBoss = !!g.dataset.boss;
    const label = isBoss ? b.boss.name : b.nodes[+g.dataset.i].t;
    g.onmouseenter = e => showHover(label, g);
    g.onmouseleave = hideHover;
    const open = () => {
      hideHover();
      if (isBoss) { if (!bossOpen && !S.explore) return toast(`Learn all ${b.nodes.length} moves in ${b.name} to face the boss.`); openBoss(ci, bi); }
      else openNode(ci, bi, +g.dataset.i);
    };
    g.onclick = open; g.onkeydown = e => { if (e.key === 'Enter') open(); };
  });
}
let hoverEl = null;
function showHover(text, target) {
  hideHover();
  hoverEl = document.createElement('div'); hoverEl.className = 'hovercard'; hoverEl.textContent = text;
  document.body.appendChild(hoverEl);
  const r = target.getBoundingClientRect();
  const x = Math.min(window.innerWidth - hoverEl.offsetWidth - 10, Math.max(10, r.left + r.width / 2 - hoverEl.offsetWidth / 2));
  hoverEl.style.left = x + 'px'; hoverEl.style.top = Math.max(10, r.top - hoverEl.offsetHeight - 10) + 'px';
}
function hideHover() { if (hoverEl) { hoverEl.remove(); hoverEl = null; } }

/* ---------------- modals ---------------- */
const embed = id => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&rel=0&modestbranding=1&playsinline=1`;
let activeKey = null;
function modal(html, { onClose } = {}) {
  if (activeKey) document.removeEventListener('keydown', activeKey);
  modalRoot.innerHTML = `<div class="modal-backdrop"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
  const close = () => { modalRoot.innerHTML = ''; document.removeEventListener('keydown', onKey); activeKey = null; onClose && onClose(); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  activeKey = onKey;
  document.addEventListener('keydown', onKey);
  modalRoot.querySelector('.modal-backdrop').onclick = e => { if (e.target.classList.contains('modal-backdrop')) close(); };
  modalRoot.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
  return { root: modalRoot.querySelector('.modal'), close };
}
function openNode(ci, bi, i, tab = 0) {
  const c = DATA[ci], b = c.biomes[bi], n = b.nodes[i];
  const vids = [{ label: 'Demo', id: n.v }].concat((n.tut || []).map((t, k) => ({ label: (n.tut.length > 1 ? `Lesson ${k + 1}` : 'Lesson'), id: t[0] })));
  const cur = vids[tab] || vids[0];
  const done = isDone(n.id), ro = !biomeUnlocked(ci, bi);
  const m = modal(`
    <div class="modal-head"><div><div class="kicker">${esc(b.name)} · Move ${i + 1} of ${b.nodes.length}</div><h2>${esc(n.t)}</h2></div>
      <div class="spacer"></div><button class="iconbtn" data-close aria-label="Close">&#10005;</button></div>
    ${vids.length > 1 ? `<div class="tabs">${vids.map((v, k) => `<button class="tab ${k === tab ? 'on' : ''}" data-tab="${k}">${v.label}</button>`).join('')}</div>` : ''}
    <div class="video-box"><iframe src="${embed(cur.id)}" title="${esc(n.t)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
    <div class="modal-foot">
      <button class="btn small" data-act="prev" ${i === 0 ? 'disabled' : ''}>&#8592; Prev</button>
      <button class="btn small" data-act="next" ${i === b.nodes.length - 1 ? 'disabled' : ''}>Next &#8594;</button>
      <a href="https://www.youtube.com/watch?v=${cur.id}" target="_blank" rel="noopener">Open on YouTube</a>
      <div class="spacer"></div>
      ${ro ? `<span class="muted">&#128274; Exploring. Unlock ${esc(b.name)} to record progress.</span>` : `<button class="btn ${done ? '' : 'learned'}" data-act="learn">${done ? 'Learned &#10003; (undo)' : 'Mark learned'}</button>`}
    </div>`, { onClose: render });
  m.root.querySelectorAll('[data-tab]').forEach(t => t.onclick = () => openNode(ci, bi, i, +t.dataset.tab));
  m.root.querySelector('[data-act=prev]').onclick = () => openNode(ci, bi, i - 1);
  m.root.querySelector('[data-act=next]').onclick = () => openNode(ci, bi, i + 1);
  if (!ro) m.root.querySelector('[data-act=learn]').onclick = () => {
    if (done) { delete S.done[n.id]; save(); render(); return openNode(ci, bi, i, tab); }
    S.done[n.id] = true; save(); render(); toast(`+${XP_MOVE} XP`);
    const nextOpen = b.nodes.findIndex((x, k) => k > i && !isDone(x.id));
    const anyLeft = b.nodes.findIndex(x => !isDone(x.id));
    if (nextOpen >= 0) openNode(ci, bi, nextOpen);
    else if (anyLeft >= 0) openNode(ci, bi, anyLeft);
    else { m.close(); toast(`All moves learned. The boss of ${b.name} awaits.`); }
  };
}
function openBoss(ci, bi, ph) {
  const c = DATA[ci], b = c.biomes[bi], boss = b.boss;
  if (ph === undefined) { ph = boss.phases.findIndex(p => !isDone('boss:' + p.id)); if (ph < 0) ph = 0; }
  const p = boss.phases[ph], done = isDone('boss:' + p.id), ro = !biomeUnlocked(ci, bi) || !bossUnlocked(b);
  const kicker = boss.kind === 'knot' ? `Still Knot · ${b.name}` : boss.kind === 'warden' ? `Warden of ${c.name}` : 'Final boss';
  const portrait = boss.kind === 'knot' ? '' : `<img id="bossart" alt="" style="height:84px;display:none">`;
  const m = modal(`
    <div class="modal-head">${portrait}<div><div class="kicker">${kicker}${boss.phases.length > 1 ? ` · Phase ${ph + 1} of ${boss.phases.length}` : ''}</div><h2>${esc(boss.name)}</h2><div class="muted" style="margin-top:4px">${esc(p.t)}</div></div>
      <div class="spacer"></div><button class="iconbtn" data-close aria-label="Close">&#10005;</button></div>
    ${boss.phases.length > 1 ? `<div class="tabs">${boss.phases.map((x, k) => `<button class="tab ${k === ph ? 'on' : ''} ${isDone('boss:' + x.id) ? 'done' : ''}" data-ph="${k}">Phase ${k + 1}</button>`).join('')}</div>` : ''}
    <div class="video-box"><iframe src="${embed(p.v)}" title="${esc(p.t)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
    <div class="modal-foot">
      <a href="https://www.youtube.com/watch?v=${p.v}" target="_blank" rel="noopener">Open on YouTube</a>
      <div class="spacer"></div>
      ${ro ? `<span class="muted">&#128274; Exploring. ${biomeUnlocked(ci, bi) ? `Learn all ${b.nodes.length} moves here` : `Unlock ${esc(b.name)}`} to fight this boss.</span>` : `<button class="btn ${done ? '' : 'learned'}" data-act="clear">${done ? 'Cleared &#10003; (undo)' : boss.phases.length > 1 ? 'Phase cleared' : 'Defeat the boss'}</button>`}
    </div>`, { onClose: render });
  if (boss.kind !== 'knot') {
    const code = { warden: { greenreach: 'boss-grove-warden', tidewild: 'boss-tide-warden', stormspire: 'boss-storm-warden' }[c.id], final: 'boss-aurex' }[boss.kind];
    loadArt(code, true).then(url => { const el = $('#bossart'); if (url && el) { el.src = url; el.style.display = 'block'; } });
  }
  m.root.querySelectorAll('[data-ph]').forEach(t => t.onclick = () => openBoss(ci, bi, +t.dataset.ph));
  if (!ro) m.root.querySelector('[data-act=clear]').onclick = () => {
    if (done) { delete S.done['boss:' + p.id]; delete S.freed[b.id]; save(); render(); return openBoss(ci, bi, ph); }
    S.done['boss:' + p.id] = true; toast(`+${XP_PHASE} XP`);
    if (boss.phases.every(x => isDone('boss:' + x.id))) { S.freed[b.id] = true; save(); render(); victory(ci, bi); }
    else { save(); render(); openBoss(ci, bi); }
  };
}
function victory(ci, bi) {
  const c = DATA[ci], b = c.biomes[bi], kind = b.boss.kind;
  const nextC = DATA[ci + 1];
  const nextB = c.biomes[bi + 1];
  const copy = {
    knot: [`The Still Knot breaks!`, `Color and motion return to ${b.name}.${nextB ? ` The path to ${nextB.name} is open.` : ''}`],
    warden: [`${b.boss.name} is free!`, `The Warden spins again, and ${c.name} turns once more.${nextC ? ` The way to ${nextC.name} is open.` : ''}`],
    final: ['Aurex wakes.', 'The great dragon stirs, and the whole world of Rotara begins to turn again. Aurex leaves you a gift: its own staff.'],
  }[kind];
  const m = modal(`<div class="victory"><div class="burst">&#10022;</div><h2>${esc(copy[0])}</h2><p>${esc(copy[1])}</p>
    <button class="btn primary" data-act="ok">${kind === 'knot' && nextB ? `On to ${esc(nextB.name)}` : kind === 'final' ? 'Claim the staff' : 'Return to the map'}</button></div>`, { onClose: render });
  m.root.querySelector('[data-act=ok]').onclick = () => {
    m.close();
    if (kind === 'knot' && nextB) go('biome', { ci, bi: bi + 1 });
    else if (kind === 'final') go('staff');
    else go('world');
  };
}
function openSettings() {
  const m = modal(`
    <div class="modal-head"><div><div class="kicker">Settings</div><h2>Your journey</h2></div><div class="spacer"></div><button class="iconbtn" data-close aria-label="Close">&#10005;</button></div>
    <div class="settings-body">
      <div class="settings-row"><label for="sname">Name</label><input id="sname" type="text" maxlength="24" value="${esc(S.name)}"></div>
      <div class="settings-row"><label>Look</label><button class="btn small" data-act="char">Change character</button><button class="btn small" data-act="staff">Change staff</button></div>
      <div class="settings-row"><label for="unlock">Explore mode</label><input id="unlock" type="checkbox" ${S.explore ? 'checked' : ''}><span class="muted">Look inside locked areas and watch their videos. Locks stay until you earn them.</span></div>
      <div class="settings-row"><label for="unlockall">Unlock all areas</label><input id="unlockall" type="checkbox" ${S.unlockAll ? 'checked' : ''}><span class="muted">Removes every lock so you can record progress anywhere. For players who already know the earlier moves.</span></div>
      <div class="settings-row"><label>Story</label><button class="btn small" data-act="intro">Replay intro</button><button class="btn small" data-act="title">Title screen</button></div>
      <div class="settings-row"><label>Save file</label><button class="btn small" data-act="export">Export progress</button><button class="btn small" data-act="import">Import progress</button><input id="file" type="file" accept="application/json" hidden></div>
      <div class="settings-row"><label>Danger</label><button class="btn small" data-act="reset">Erase all progress</button></div>
    </div>`, { onClose: render });
  const r = m.root;
  r.querySelector('#sname').onchange = e => { S.name = e.target.value.trim(); save(); };
  r.querySelector('#unlock').onchange = e => { S.explore = e.target.checked; save(); };
  r.querySelector('#unlockall').onchange = e => {
    if (e.target.checked && !confirm('Unlock every area and boss? The normal path asks you to earn each one. You can turn this back off any time; your progress is kept either way.')) { e.target.checked = false; return; }
    S.unlockAll = e.target.checked; save(); toast(S.unlockAll ? 'All areas unlocked.' : 'Locks restored.');
  };
  r.querySelector('[data-act=char]').onclick = () => { modalRoot.innerHTML = ''; go('character'); };
  r.querySelector('[data-act=staff]').onclick = () => { modalRoot.innerHTML = ''; go('staff'); };
  r.querySelector('[data-act=intro]').onclick = () => { modalRoot.innerHTML = ''; go('intro', { i: 0 }); };
  r.querySelector('[data-act=title]').onclick = () => { modalRoot.innerHTML = ''; go('title'); };
  r.querySelector('[data-act=export]').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }));
    a.download = 'dragonstaff-progress.json'; a.click();
  };
  const file = r.querySelector('#file');
  r.querySelector('[data-act=import]').onclick = () => file.click();
  file.onchange = () => {
    const f = file.files[0]; if (!f) return;
    f.text().then(t => { S = Object.assign(fresh(), JSON.parse(t)); save(); toast('Progress imported.'); m.close(); })
      .catch(() => toast('That file could not be read.'));
  };
  r.querySelector('[data-act=reset]').onclick = () => {
    if (!confirm('Erase all progress? This cannot be undone.')) return;
    S = fresh(); save(); modalRoot.innerHTML = ''; go('title');
  };
}

let lastPortrait = portrait();
window.addEventListener('resize', () => { if (portrait() !== lastPortrait) { lastPortrait = portrait(); if (!modalRoot.innerHTML) render(); } });
render();
})();
