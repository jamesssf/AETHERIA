/* Dragonstaff: The Stillness — game logic.
   Art is loaded from assets/<code>.png (or .jpg/.webp). Anything missing falls back to drawn placeholder art. */
(() => {
'use strict';

const DATA = window.GAME_DATA;
const SAVE_KEY = 'dragonstaff-stillness-v1';
const XP_MOVE = 10, XP_PHASE = 25, XP_COMBO = 30;
const DAY = 86400000, FADE_START = 14, FADE_FULL = 21;
const STAR_LABELS = ['', 'Can do it', 'Got the hang of it', 'In flow'];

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
const WORLD_SPOTS = { greenreach: [222, 499], tidewild: [1210, 590], stormspire: [1150, 215], skyhold: [570, 215] };
const LABEL_SIDE = { greenreach: ['', '', '', 'l'], tidewild: ['', '', '', '', '', '', '', '', ''], stormspire: ['', '', '', 'r', 'l', 'r'] };   // names that sit beside their stop instead of under it, to keep the path clear
const CARAVAN_SPOT = [104, 766], DREAM_SPOT = [150, 146];
const BIOME_SPOTS = {
  greenreach: [[400, 640], [440, 345], [1090, 696], [1107, 212]],
  tidewild: [[225, 425], [425, 300], [680, 215], [990, 275], [1300, 180], [1460, 560], [1185, 715], [780, 700], [300, 640]],
  stormspire: [[1158, 760], [1144, 568], [960, 488], [995, 325], [683, 292], [826, 118]],
  skyhold: [[800, 450]],
};
// Where each character's hand is in its art (fraction of width, fraction of height) and the art's width/height ratio.
const CHAR_HAND = { tinker: [0.88, 0.544, 0.358], monk: [0.905, 0.535, 0.378], ranger: [0.93, 0.523, 0.486] };
function tokenSVG([nx, ny], k = 1, gap = 96, stops = []) {
  const id = S.char || 'ranger', [fx, fy, ar] = CHAR_HAND[id] || CHAR_HAND.ranger;
  if (typeof Dance !== 'undefined' && Dance.has(id)) {   // the stage the dancer stands on; the canvas itself follows this box
    const H = 180 * k, W = H * Dance.VIEW.x / Dance.VIEW.y, left = nx - (gap + 18) * k, right = nx + (gap + 18) * k;
    // stands on the left of the stop, unless that would hide more of the other stops than the right side would
    const hides = x => stops.filter(([a, b]) => (a !== nx || b !== ny) && Math.abs(a - x) < 78 * k && b > ny - 145 * k && b < ny + 34 * k).length, cx = left < 66 * k || right < 1600 - 66 * k && hides(right) < hides(left) ? nx + (gap === 96 ? 112 : gap + 18) * k : left;
    return `<g class="token"><rect id="tokbox" x="${cx - W / 2}" y="${ny + 20 * k - H * Dance.VIEW.foot / Dance.VIEW.y}" width="${W}" height="${H}" fill="none"/></g>`;
  }
  const h = 130 * k, w = h * ar, x = nx - gap * k - w < 8 ? nx + 44 * k : nx - gap * k - w, y = ny - h + 20 * k;
  const hx = x + fx * w, hy = y + fy * h, sl = h * 0.95;
  const ch = CHARACTERS.find(c => c.id === id) || CHARACTERS[0], st = STAFFS.find(z => z.id === S.staff) || STAFFS[0];
  return `<g class="token"><g class="bob">
    <image id="token" href="${charSVG(ch)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>
    <image id="tokstaff" class="spin-staff" href="${staffSVG(st)}" x="${hx - sl / 2}" y="${hy - sl / 2}" width="${sl}" height="${sl}"/>
  </g></g>`;
}
const RANKS = [[0, 'Spark'], [400, 'Ember'], [1000, 'Flame'], [1800, 'Essence'], [2400, 'Master']];

/* ---------------- state ---------------- */
const fresh = () => ({ name: '', char: null, staff: null, introSeen: false, done: {}, freed: {}, explore: false, unlockAll: false, started: false, music: true, musicVol: 0.5, mood: 'upbeat',
  stars: {}, last: {}, notes: {}, days: [], combos: 0, mirror: false, rate: 1, cue: true, trainSecs: 60, owned: {}, spent: 0, look: {} });
let S = load();
let view = { screen: 'title' };
function load() {
  try {
    const o = Object.assign(fresh(), JSON.parse(localStorage.getItem(SAVE_KEY)) || {});
    // Older saves only had "learned": treat those as one star, practiced now.
    for (const k in o.done) if (o.done[k] && !k.startsWith('boss:')) { if (!o.stars[k]) o.stars[k] = 1; if (!o.last[k]) o.last[k] = Date.now(); }
    return o;
  } catch (e) { return fresh(); }
}
function save() { noteLevel(); try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } }

// Say so when a level is gained, after the "+XP" message has had its moment.
let knownLevel = 0;
function noteLevel() {
  if (typeof MOVES === 'undefined') return;
  const n = level(); if (knownLevel && n > knownLevel) setTimeout(() => toast(`Level ${n}! You're a level ${n} ${rank()}.`), 2300);
  knownLevel = n;
}
const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;   // the player's own device setting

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
const artCache = {}, artReady = {};
const artFile = code => `assets/${code}.${typeof ASSET_FILES !== 'undefined' && ASSET_FILES[code] || 'png'}`;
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
  const known = typeof ASSET_FILES !== 'undefined' ? ASSET_FILES : null;
  if (known && !known[code]) { artReady[id] = ''; return (artCache[id] = Promise.resolve(null)); }
  artCache[id] = tryExt(known ? [known[code]] : ['png', 'jpg', 'webp']).then(img => img ? (key ? chromaKey(img) : img.src) : null).then(url => { artReady[id] = url || ''; return url; });
  return artCache[id];
}
// Remove the flat green background from cut-out art (characters, staffs, bosses).
function chromaKey(img) {
  try {
    const t = document.createElement('canvas').getContext('2d'); t.canvas.width = t.canvas.height = 1;
    t.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1);
    if (t.getImageData(0, 0, 1, 1).data[3] === 0) return img.src;   // already cut out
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
/* ---------------- looks: dyed outfits, staff finishes and glows, painted over the real art ---------------- */
// Each dye is [hue 0-360, saturation, brightness]. Prices are in XP.
const SHOP = {
  outfit: { title: 'Outfit dye', none: 'As painted', items: [
    ['crimson', 'Crimson', 60, [356, .62, .40]], ['ocean', 'Deep Ocean', 60, [205, .58, .36]], ['fern', 'Fern', 60, [128, .38, .36]], ['violet', 'Royal Violet', 90, [272, .46, .42]],
    ['sun', 'Sunflower', 90, [44, .78, .52]], ['rose', 'Wild Rose', 90, [336, .52, .56]], ['shadow', 'Shadow', 140, [235, .16, .17]], ['snow', 'Snowfall', 140, [212, .22, .80]]] },
  finish: { title: 'Staff finish', none: 'Original', items: [
    ['cherry', 'Cherrywood', 60, [6, .58, .32]], ['cobalt', 'Cobalt', 60, [218, .62, .42]], ['jade', 'Jade', 90, [156, .46, .42]], ['bone', 'Dragonbone', 90, [42, .30, .80]],
    ['obsidian', 'Obsidian', 140, [262, .22, .15]], ['gilded', 'Gilded', 180, [45, .84, .54]]] },
  glow: { title: 'Staff glow', none: 'Original', items: [
    ['blueflame', 'Blue Flame', 100, { h: 204 }], ['emerald', 'Emerald Fire', 100, { h: 138 }], ['amethyst', 'Amethyst', 100, { h: 280 }], ['rosefire', 'Rose Fire', 100, { h: 338 }],
    ['comet', 'Comet Trail', 200, { h: 34, span: 2.3 }], ['frost', 'Frostlight', 200, { h: 190, s: .35, span: 1.7, dust: 34 }], ['starfall', 'Starfall', 260, { h: 52, s: .5, span: 2.3, dust: 80 }], ['aurora', 'Aurora', 320, { h: 150, h2: 300, span: 2.6, dust: 26 }], ['rainbow', 'Dragon Rainbow', 400, { h: 0, h2: 330, span: 2.9 }]] },
};
const shopItem = (kind, id) => SHOP[kind].items.find(x => x[0] === id);
const wallet = () => Math.max(0, xp() - (S.spent || 0));
let tryOn = null;   // what is being previewed at the caravan
const looks = () => tryOn || S.look || {};
function hslRGB(h, s, l) { h = ((h % 360) + 360) % 360 / 30; const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; }
// Recolor where "where(i, x, y)" is above 0. Keeps the painted folds and shadows: only the average shade moves to the dye's.
function dye(d, w, where, [h, s, l]) {
  const p = d.data, L = i => (Math.max(p[i], p[i + 1], p[i + 2]) + Math.min(p[i], p[i + 1], p[i + 2])) / 510;
  let sum = 0, n = 0; const ks = new Float32Array(p.length / 4);
  for (let j = 0; j < ks.length; j++) { const i = j * 4; if (p[i + 3] < 8) continue; const k = where(i, j % w, (j / w) | 0); if (k > 0) { ks[j] = k; sum += L(i) * k; n += k; } }
  const mean = sum / (n || 1), up = Math.min(1.25, Math.max(.55, l / (mean || 1)));
  const mix = new Float32Array(511 * 3);   // every shade worked out once, then looked up
  for (let q = 0; q <= 510; q++) { const v = q / 510, nl = Math.min(.97, Math.max(.02, l + (v - mean) * (l > .7 ? .75 : up))) * Math.min(1, v / (mean * .35)); mix.set(hslRGB(h, s * (nl > .85 ? .6 : 1), nl), q * 3); }
  for (let j = 0; j < ks.length; j++) { const k = ks[j]; if (!k) continue; const i = j * 4, a = p[i], b = p[i + 1], c = p[i + 2], q = (Math.max(a, b, c) + Math.min(a, b, c)) * 3; p[i] = a + (mix[q] - a) * k; p[i + 1] = b + (mix[q + 1] - b) * k; p[i + 2] = c + (mix[q + 2] - c) * k; }
}
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const lookKey = (code, L = looks()) => /^char-/.test(code) ? (L.outfit ? code + '+' + L.outfit : '') : /^staff-/.test(code) ? (L.finish || L.glow ? `${code}+${L.finish || ''}+${L.glow || ''}` : '') : '';
async function paintLook(code, L) {
  const img = await loadImg(/^rig-/.test(code) ? artFile(code) : await loadArt(code, true)), c = document.createElement('canvas'), w = c.width = img.naturalWidth, h = c.height = img.naturalHeight, g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, w, h), p = d.data;
  if (/^(char|rig)-/.test(code)) {
    const m = document.createElement('canvas'); m.width = w; m.height = h; const mg = m.getContext('2d'); mg.drawImage(await loadImg(artFile('dye-' + code.replace('char-', ''))), 0, 0, w, h); const md = mg.getImageData(0, 0, w, h).data;
    const [hh, ss, ll] = shopItem('outfit', L.outfit)[3], two = (() => { for (let i = 0; i < md.length; i += 4) if (md[i + 1] > md[i + 2]) return true; return false; })();   // a green mark is second cloth: the same dye, a deeper shade
    if (two) { dye(d, w, i => md[i] / 255 * .94, [hh, ss * .95, ll * .94]); dye(d, w, i => md[i + 1] / 255 * .94, [hh + 8, ss * .62, ll > .7 ? ll * .74 : ll * .58]); } else dye(d, w, i => md[i] / 255, [hh, ss, ll]);
  } else {
    const glow = L.glow && shopItem('glow', L.glow)[3], fin = L.finish && shopItem('finish', L.finish)[3], hue = a => glow.h2 === undefined ? glow.h : glow.h + (glow.h2 - glow.h) * a;
    if (fin) dye(d, w, (i, x, y) => Math.abs(x - w / 2) < w * .29 && Math.abs(y - h / 2) < h * .045 ? 1 : 0, fin);
    if (glow) for (let i = 0, j = 0; i < p.length; i += 4, j++) {   // recolor the flames, orbs and sparks at both ends
      if (p[i + 3] < 8) continue; const x = j % w, y = (j / w) | 0, dx = Math.abs(x - w / 2), hub = Math.hypot(dx - w * .37, y - h / 2); if (dx < w * .25 || dx < w * .31 && Math.abs(y - h / 2) < h * .035 || hub < w * .052) continue;
      const mx = Math.max(p[i], p[i + 1], p[i + 2]), mn = Math.min(p[i], p[i + 1], p[i + 2]); if (mx < 95 || (mx - mn) / mx < .22 && mx < 190) continue;
      const l = (mx + mn) / 510, q = hslRGB(hue(Math.min(1, Math.abs(y - h / 2) / (h * .2))), glow.s ?? .95, Math.min(.84, .2 + l * .68)); p[i] = q[0]; p[i + 1] = q[1]; p[i + 2] = q[2];
    }
    g.putImageData(d, 0, 0);
    if (glow) {   // light around the tips and a trail behind them, drawn behind the staff; it turns with the staff
      g.globalCompositeOperation = 'destination-over'; const R = w * .425, mid = w / 2, span = glow.span || 1.15, r = rng(L.glow), col = (a, al, li = .6) => { const q = hslRGB(hue(a), glow.s ?? .95, li); return `rgba(${q.map(Math.round)},${al})`; };
      for (const end of [0, Math.PI]) {
        for (let k = 0; k < (glow.dust || 0); k++) { const a = r() * span * 1.05, rr = R + (r() - .5) * w * .15, x = mid + Math.cos(end - a) * rr, y = mid + Math.sin(end - a) * rr, z = (1 + r() * 4.5) * (1 - a / span * .5); g.fillStyle = `rgba(255,255,255,${.95 - a / span * .6})`; g.beginPath(); g.moveTo(x, y - z * 2); g.lineTo(x + z * .5, y - z * .5); g.lineTo(x + z * 2, y); g.lineTo(x + z * .5, y + z * .5); g.lineTo(x, y + z * 2); g.lineTo(x - z * .5, y + z * .5); g.lineTo(x - z * 2, y); g.lineTo(x - z * .5, y - z * .5); g.fill(); }
        for (const [wide, al, li] of [[.016, .95, .82], [.05, .55, .62], [.11, .26, .56]]) {   // one tapering ribbon, fading along its length
          const N = 60, half = k => w * wide / 2 * (1 - k * .8), at = (k, o) => [mid + Math.cos(end - k * span) * (R + o), mid + Math.sin(end - k * span) * (R + o)];
          g.beginPath(); for (let k = 0; k <= N; k++) g.lineTo(...at(k / N, half(k / N))); for (let k = N; k >= 0; k--) g.lineTo(...at(k / N, -half(k / N)));
          if (g.createConicGradient) { const cg = g.createConicGradient(end - span, mid, mid), f = span / (2 * Math.PI); for (let k = 0; k <= 12; k++) { const t = k / 12; cg.addColorStop(f * t, col(1 - t, al * t ** 1.4, li)); } cg.addColorStop(Math.min(1, f + .001), 'transparent'); g.fillStyle = cg; } else g.fillStyle = col(.2, al * .6, li);
          g.fill();
        }
        const x = mid + Math.cos(end) * w * .385, q = g.createRadialGradient(x, mid, 0, x, mid, w * .17); q.addColorStop(0, col(0, .7)); q.addColorStop(.5, col(.15, .28)); q.addColorStop(1, col(.3, 0)); g.fillStyle = q; g.fillRect(x - w * .2, mid - w * .2, w * .4, w * .4);
      }
    }
    g.globalCompositeOperation = 'source-over';
    return new Promise(ok => c.toBlob(b => ok(URL.createObjectURL(b))));
  }
  g.putImageData(d, 0, 0);
  if (L.raw && window.createImageBitmap) return createImageBitmap(c);   // straight to the screen, no packing into a file first
  return new Promise(ok => c.toBlob(b => ok(URL.createObjectURL(b))));
}
function loadLook(code) {
  const id = lookKey(code), L = Object.assign({}, looks()); if (!id) return loadArt(code, true);
  if (!artCache[id]) artCache[id] = paintLook(code, L).then(u => (artReady[id] = u)).catch(() => { delete artCache[id]; return loadArt(code, true); });
  return artCache[id];
}
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
function applyArt(el, code, { key = false, attr = 'bg', plain = false } = {}) {
  const worn = key && !plain && lookKey(code);
  const get = () => attr === 'bg' ? el.style.backgroundImage : attr === 'href' ? el.getAttribute('href') : el.getAttribute('src');
  const put = v => {
    if (attr === 'bg') el.style.backgroundImage = v ? (v.startsWith('url(') || v === 'none' ? v : `url("${v}")`) : 'none';
    else if (attr === 'href') el.setAttribute('href', v || BLANK);
    else el.src = v || BLANK;
  };
  const ready = artReady[worn || code + (key ? ':k' : '')];
  const want = el._want = {};   // only the newest request for this element may show, however long older ones take
  if (ready) { put(ready); el.dataset.real = '1'; return; }
  // The real image is a file we haven't loaded yet. Hide the drawn placeholder while it loads,
  // and only bring the placeholder back if the file turns out to be missing.
  const fallback = el.dataset.fallback || get() || '';
  if (ready === '') return;
  el.dataset.fallback = fallback;
  if (!worn || !el.dataset.real) put('');
  (worn ? loadLook(code) : loadArt(code, key)).then(url => {
    if (!el.isConnected || el._want !== want) return;
    if (url) { put(url); el.dataset.real = '1'; } else if (!el.dataset.real) put(fallback);
  });
}
// Fetch every image in the background (one at a time) so later screens open with art ready.
function prefetchArt(list) {
  let i = 0;
  const next = () => { if (i >= list.length) return; const [code, key] = list[i++]; loadArt(code, key).then(() => setTimeout(next, 30)); };
  next();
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
  for (const k in S.done) if (S.done[k]) x += k.startsWith('boss:') ? XP_PHASE : XP_MOVE + 5 * (starsOf(k) - 1);
  return x + (S.combos || 0) * XP_COMBO;
}
const rank = () => RANKS.filter(([min]) => xp() >= min).pop()[1];
// Level and rank come from all XP ever earned. Spending at the caravan only lowers the XP you're holding (see wallet()).
const levelStart = n => 15 * (n - 1) * (n + 2);        // 0, 60, 150, 270, 420, 600 ...
const level = () => { let n = 1; while (xp() >= levelStart(n + 1)) n++; return n; };

/* ---------------- practice: stars, fading, streak ---------------- */
const starsOf = id => S.stars[id] || (S.done[id] ? 1 : 0);
const starStr = n => '\u2605'.repeat(n) + '\u2606'.repeat(3 - n);
function localDay(t = Date.now()) { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function markDay() { const t = localDay(); if (!S.days.includes(t)) { S.days.push(t); S.days = S.days.slice(-400); } }
function touch(id) { S.last[id] = Date.now(); markDay(); }
function setStars(id, n) {
  if (n > 0) { S.stars[id] = n; S.done[id] = true; } else { delete S.stars[id]; delete S.done[id]; }
  touch(id); save();
}
// 0 = fresh, 1 = fading (2+ weeks), 2 = faded (3+ weeks). Visual only: nothing ever re-locks.
function fadeLevel(id) {
  if (!isDone(id) || !S.last[id]) return 0;
  const days = (Date.now() - S.last[id]) / DAY;
  return days >= FADE_FULL ? 2 : days >= FADE_START ? 1 : 0;
}
// Practice days in a row; one rest day between practice days doesn't break the chain.
function streak() {
  const set = new Set(S.days); let n = 0, gap = 0;
  for (let t = Date.now(), i = 0; i < 800; i++, t -= DAY) {
    if (set.has(localDay(t))) { n++; gap = 0; }
    else if (++gap > (n ? 1 : 2)) break;  // today may still be ahead of you
  }
  return n;
}
const MOVES = [];           // every move with where it lives
DATA.forEach((c, ci) => c.biomes.forEach((b, bi) => {
  b.nodes.forEach((n, i) => MOVES.push({ m: n, ci, bi, i, key: n.id }));
  b.boss.phases.forEach((ph, k) => MOVES.push({ m: ph, ci, bi, ph: k, key: 'boss:' + ph.id, boss: true }));
}));
const learnedMoves = () => MOVES.filter(x => isDone(x.key));
const fadingMoves = () => MOVES.filter(x => !x.boss && fadeLevel(x.key) > 0);
const combosUnlocked = () => S.unlockAll || !!S.freed.bridgewood;

/* ---------------- navigation ---------------- */
function go(screen, extra = {}) { if (view.screen === 'shop' && screen !== 'shop') setTimeout(danceTidy, 0); tryOn = null; stopTraining(); cancelAnimationFrame(journeyRaf); view = Object.assign({ screen }, extra); hideHover(); render(); }
function render() {
  const fn = { title: renderTitle, character: renderCharacter, staff: renderStaff, intro: renderIntro, world: renderWorld, continent: renderContinent, biome: renderBiome, train: renderTrain, combos: renderCombos, dream: renderDream, journey: renderJourney, wake: renderWake, shop: renderShop }[view.screen];
  const key = [view.screen, view.ci, view.bi, view.i, view.j, view.stage].join('/');
  if (view.screen !== 'intro') app.style.backgroundImage = '';
  fn();
  if (key === lastScreen) app.querySelector('.screen')?.classList.add('nofade');
  lastScreen = key;
  Music.setScene(view.screen === 'title' ? 'title' : { intro: 'prologue', journey: 'voyage', wake: 'awakening', shop: 'caravan', dream: 'awakening' }[view.screen] || null);
}
let lastScreen = '';
// Closing a popup without its close button (a win, a jump elsewhere) must also lift the "video playing" pause,
// or the next screen stays invisible with its fade-in frozen.
function clearModal() {
  modalRoot.innerHTML = ''; document.documentElement.classList.remove('video-on');
  if (activeKey) { document.removeEventListener('keydown', activeKey); activeKey = null; }
}
// The first open area that still has something to do.
function currentSpot() {
  for (let ci = 0; ci < DATA.length; ci++) for (let bi = 0; bi < DATA[ci].biomes.length; bi++)
    if (!S.freed[DATA[ci].biomes[bi].id] && biomeUnlocked(ci, bi)) return { ci, bi };
  return null;
}
function topbar({ back, title, sub, extra = '' }) {
  const ch = CHARACTERS.find(c => c.id === S.char) || CHARACTERS[0];
  return `<div class="topbar">
    ${back ? `<button class="iconbtn" data-act="back" aria-label="Back">&#8592;</button>` : ''}
    <div><div class="title">${esc(title)}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>
    ${extra}<div class="spacer"></div>
    <span class="chip who"><span class="avatar" data-avatar></span>${esc(S.name || ch.name)} · Level ${level()} ${rank()} · ${wallet()} XP</span>
    <button class="chip streak" data-act="streak" title="Practice days in a row (one rest day is fine)">&#128293; ${streak()} day${streak() === 1 ? '' : 's'}</button>
    <button class="chip explore ${S.explore ? 'on' : ''}" data-act="explore" title="Look inside locked areas without unlocking them">&#128065; Explore ${S.explore ? 'on' : 'off'}</button>
    <button class="btn small primary" data-act="practice">Practice${fadingMoves().length ? ` · ${fadingMoves().length} fading` : ''}</button>
    <button class="iconbtn ${S.music ? '' : 'off'}" data-act="music" aria-label="Music" title="Focus music ${S.music ? 'on' : 'off'}">${S.music ? '&#9835;' : '&#9834;'}</button>
    <button class="iconbtn" data-act="settings" aria-label="Settings">&#9881;</button>
  </div>`;
}
function wireTopbar(root, backFn) {
  const b = root.querySelector('[data-act=back]'); if (b) b.onclick = backFn;
  root.querySelector('[data-act=settings]').onclick = openSettings;
  root.querySelector('[data-act=streak]').onclick = () => toast(`Practice streak: ${streak()} day${streak() === 1 ? '' : 's'} in a row. One rest day won't break it.`);
  const mu = root.querySelector('[data-act=music]'); if (mu) mu.onclick = toggleMusic;
  const pr = root.querySelector('[data-act=practice]'); if (pr) pr.onclick = openPracticeHub;
  const ex = root.querySelector('[data-act=explore]');
  if (ex) ex.onclick = () => { S.explore = !S.explore; save(); render(); toast(S.explore ? 'Explore on: you can look inside locked areas. Locks stay until you earn them.' : 'Explore off.'); };
  const av = root.querySelector('[data-avatar]');
  if (av) { const ch = CHARACTERS.find(c => c.id === S.char) || CHARACTERS[0]; av.style.backgroundImage = `url("${charSVG(ch)}")`; applyArt(av, 'char-' + ch.id, { key: true }); }
}

/* ---------------- title ---------------- */
function renderTitle() {
  const hasSave = S.started, here = hasSave && currentSpot();
  const st = STAFFS.find(s => s.id === S.staff) || STAFFS[0];
  app.innerHTML = `<div class="screen title-screen">
    <div class="bg" id="bg" style="background-image:url('${artReady['title-art'] || (artReady['title-art'] === '' ? sceneSVG('title', PALETTES.title) : '')}')"></div>
    <div class="center ${artReady['title-art'] ? '' : 'placeholder'}">
      <img class="title-staff" id="tstaff" src="${artReady['title-art'] ? BLANK : staffSVG(st)}" alt="" ${artReady['title-art'] ? 'style="display:none"' : ''}>
      <div class="logo">DRAGONSTAFF<small>THE STILLNESS</small></div>
      <div class="actions">
        ${hasSave ? `<button class="btn primary" data-act="continue">Continue${here ? ` <span class="where">${esc(DATA[here.ci].biomes[here.bi].name)}</span>` : ''}</button>` : ''}
        <button class="btn ${hasSave ? '' : 'primary'}" data-act="new">New game</button>
      </div>
    </div></div>`;
  const bg = $('#bg');
  const showReal = url => { bg.style.backgroundImage = `url("${url}")`; $('#tstaff').style.display = 'none'; app.querySelector('.center').classList.remove('placeholder'); };
  if (artReady['title-art']) showReal(artReady['title-art']);
  else loadArt('title-art').then(url => { if (url && bg.isConnected) showReal(url); });
  const cont = app.querySelector('[data-act=continue]');
  if (cont) cont.onclick = () => here ? go('biome', here) : go('world');
  FX.canvas(bg, 'title', 1);
  setTimeout(() => { if (view.screen === 'title' && !modalRoot.innerHTML) Remote.wake(); }, 0);
  app.querySelector('[data-act=new]').onclick = () => {
    if (hasSave && !confirm('Start a new game? Your current progress will be erased.')) return;
    S = fresh(); save(); go('character');
  };
}

/* ---------------- selection ---------------- */
function renderCharacter() {
  const pick = S.char || 'ranger';
  app.innerHTML = `<div class="screen select-screen charpick">
    <input id="pname" type="text" maxlength="24" placeholder="Your name (optional)" value="${esc(S.name)}">
    <div class="head"><h1>Choose your flow artist</h1><div class="muted">Your choice is cosmetic. Every path through Rotara is the same.</div></div>
    <div class="cards">${CHARACTERS.map(c => `
      <button class="card ${c.id === pick ? 'selected' : ''}" data-id="${c.id}">
        <div class="art">${typeof Dance !== 'undefined' && Dance.has(c.id) ? `<canvas data-dance="${c.id}"></canvas>` : `<img data-char="${c.id}" src="${charSVG(c)}" alt="">`}</div>
        <div class="name">${c.name}</div><div class="desc">${c.desc}</div>
      </button>`).join('')}</div>
    <div class="select-footer">
      <button class="btn primary" data-act="next">Choose your staff &#8594;</button>
    </div></div>`;
  app.querySelectorAll('[data-char]').forEach(img => applyArt(img, 'char-' + img.dataset.char, { key: true, attr: 'src' }));
  app.querySelectorAll('[data-dance]').forEach(cv => Dance.mount(cv, () => Object.assign(danceLook(cv.dataset.dance, true), { still: (app.querySelector('.card.kbfocus') || app.querySelector('.card:hover') || app.querySelector('.card.selected')) !== cv.closest('.card') })));   // only the one you're looking at dances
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
  app.querySelectorAll('[data-staff]').forEach(img => applyArt(img, 'staff-' + img.dataset.staff, { key: true, attr: 'src', plain: true }));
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
    <div class="bg pan${i % 3}" id="bg" style="background-color:#000"></div>
    <div class="intro-controls"><button class="btn small" data-act="skip">Skip story</button></div>
    <button class="btn primary slidenext" data-act="nextslide">${i + 1 < INTRO.length ? 'Next' : 'Begin'} &#8594;</button>
    <div class="caption">${esc(INTRO[i])}</div>
    <div class="dots">${INTRO.map((_, k) => `<span class="${k === i ? 'on' : ''}"></span>`).join('')}</div>
  </div>`;
  INTRO.forEach((_, k) => loadArt('intro-' + (k + 1)));
  const bgEl = $('#bg');
  if (artReady['intro-' + (i + 1)] === '') bgEl.style.backgroundImage = `url("${sceneSVG('intro' + i, pals[i])}")`;
  else { applyArt(bgEl, 'intro-' + (i + 1)); putHero(bgEl, 'intro-' + (i + 1)); }
  loadArt('intro-' + (i + 1)).then(u => { if (!u && bgEl.isConnected) bgEl.style.backgroundImage = `url("${sceneSVG('intro' + i, pals[i])}")`; });
  const next = byHand => {
    clearTimeout(renderIntro._t); if (byHand === true && i + 1 < INTRO.length) Music.seek((i + 1) * 9);   // the score has nine seconds per picture
    app.style.backgroundImage = i + 1 < INTRO.length ? bgEl.style.backgroundImage : 'none';   // the old picture stays behind while the new one fades in
    if (i + 1 < INTRO.length) go('intro', { i: i + 1 });
    else { S.introSeen = true; save(); go('world'); }
  };
  renderIntro._t = setTimeout(next, 9000);
  app.querySelector('.screen').onclick = e => { if (!e.target.closest('[data-act=skip]')) next(true); };
  renderIntro.back = () => { if (i) { clearTimeout(renderIntro._t); Music.seek((i - 1) * 9); go('intro', { i: i - 1 }); } };
  app.querySelector('[data-act=skip]').onclick = () => { clearTimeout(renderIntro._t); S.introSeen = true; save(); go('world'); };
}

/* ---------------- map building blocks ---------------- */
function smoothPath(pts, upto = pts.length) {   // upto: draw only the first stretch of the very same curve
  if (pts.length < 2 || upto < 2) return '';
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < upto - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`;
  }
  return d;
}
// What the remote has selected: the dragon coils around the spot. (Without that picture, a soft glow.)
function selSVG(x, y, r) {
  const art = typeof ASSET_FILES !== 'undefined' && ASSET_FILES['cursor-dragon'], k = r * 1.26;   // drawn over the node, gripping its rim
  return `<g class="sel"><circle cx="${x}" cy="${y}" r="${r * 1.7}" class="sel-glow ${art ? 'dim' : ''}"/>${art ? `<image class="sel-art" href="assets/cursor-dragon.${art}" x="${x - k}" y="${y - k}" width="${k * 2}" height="${k * 2}"/>` : ''}</g>`;
}
// The small glow every node sits in, behind the node and the dragon.
function glowSVG(x, y, r, color) {
  const id = 'g' + color.slice(1);
  return `<defs><radialGradient id="${id}"><stop offset=".45" stop-color="${color}" stop-opacity=".75"/><stop offset=".7" stop-color="${color}" stop-opacity=".28"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle class="nodeglow" cx="${x}" cy="${y}" r="${r * 1.75}" fill="url(#${id})"/>`;
}
// A worn footpath: one shape that follows the traced points, narrows as it climbs into the distance and thins out at both ends.
function trailShape(line, width) {
  const pts = [];
  for (let i = 0; i < line.length - 1; i++) {
    const p0 = line[i - 1] || line[i], p1 = line[i], p2 = line[i + 1], p3 = line[i + 2] || p2, n = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 7));
    for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; pts.push([0, 1].map(c => (2 * t3 - 3 * t2 + 1) * p1[c] + (t3 - 2 * t2 + t) * (p2[c] - p0[c]) * .4 + (3 * t2 - 2 * t3) * p2[c] + (t3 - t2) * (p3[c] - p1[c]) * .4)); }
  }
  const L = [], R = [], len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, end = Math.min(1, len[i] / 38, (len[len.length - 1] - len[i]) / 38);
    const w = width(p[1]) / 2 * (0.3 + 0.7 * end) * (1 + 0.12 * Math.sin(i * 0.9) + 0.08 * Math.sin(i * 2.3)), nx = -(b[1] - a[1]) / d * w, ny = (b[0] - a[0]) / d * w;
    L.push(`${(p[0] + nx).toFixed(1)} ${(p[1] + ny).toFixed(1)}`); R.push(`${(p[0] - nx).toFixed(1)} ${(p[1] - ny).toFixed(1)}`);
  });
  return `M${L.join('L')}L${R.reverse().join('L')}Z`;
}
function trailSVG(line, cls = '', width = () => 10) { return line.length < 2 ? '' : `<path class="footpath ${cls}" d="${trailShape(line, width)}"/>`; }
// Paths over a painting are drawn once onto their own still layer. They end softly, melt away over water, and vanish behind whatever stands in front.
function paintTrails(id, trails, dots = []) {
  const art = app.querySelector('.frame .artlayer'); if (!art) return;
  const c = document.createElement('canvas'); c.className = 'trails'; c.width = 1600; c.height = 900; art.after(c);
  const g = c.getContext('2d');
  for (const t of trails) {
    if (t.line.length < 2) continue;
    const one = document.createElement('canvas'); one.width = 1600; one.height = 900; const o = one.getContext('2d'), shape = new Path2D(trailShape(t.line, t.width || (() => 15)));
    o.fillStyle = t.dim ? 'rgba(228,234,246,.3)' : 'rgba(255,238,198,.62)'; o.strokeStyle = t.dim ? 'rgba(20,24,32,.32)' : 'rgba(52,32,12,.5)'; o.lineWidth = 2.4; o.lineJoin = 'round'; o.fill(shape); o.stroke(shape);
    o.globalCompositeOperation = 'destination-out';
    for (const [k, [x, y]] of [t.line[0], t.line[t.line.length - 1]].entries()) { const f = o.createRadialGradient(x, y, 2, x, y, t.wet && t.wet[k] ? 30 : 46); f.addColorStop(0, '#000'); f.addColorStop(0.35, 'rgba(0,0,0,.72)'); f.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = f; o.fillRect(x - 60, y - 60, 120, 120); }
    g.drawImage(one, 0, 0);
  }
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.strokeStyle = '#000';
  if (TRAIL_WATER[id]) {   // whole at the shoreline, gone a few steps out
    const deep = document.createElement('canvas'); deep.width = 1600; deep.height = 900; const e = deep.getContext('2d'), w = new Path2D(TRAIL_WATER[id]); e.fill(w); e.globalCompositeOperation = 'destination-out'; e.lineJoin = 'round';
    for (const n of [4, 9, 15, 22, 30]) { e.globalAlpha = .36; e.lineWidth = n; e.stroke(w); } g.drawImage(deep, 0, 0);
  }
  if (TRAIL_HIDE[id]) g.fill(new Path2D(TRAIL_HIDE[id]));
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff2d2';
  for (const d of dots) d.forEach(([x, y], i) => { g.globalAlpha = 0.62 - i * 0.17; g.beginPath(); g.ellipse(x, y, 4.6 - i * 0.6, 3.2 - i * 0.4, 0, 0, 6.283); g.fill(); });
}
// Footprints along the way you have come, up to the place you are working on. New ones walk in a step at a time.
function footprints(id, lines, size = () => 1) {
  const under = app.querySelector('.trails'); if (!under) return;
  const c = document.createElement('canvas'); c.className = 'trails'; c.width = 1600; c.height = 900; under.after(c); const g = c.getContext('2d'), steps = [];
  const m = document.createElement('canvas'); m.width = 400; m.height = 225; const q = m.getContext('2d', { willReadFrequently: true }); q.scale(.25, .25); q.strokeStyle = q.fillStyle = '#000'; q.lineWidth = 16;
  if (TRAIL_WATER[id]) { const w = new Path2D(TRAIL_WATER[id]); q.fill(w); q.stroke(w); } if (TRAIL_HIDE[id]) q.fill(new Path2D(TRAIL_HIDE[id])); const wet = q.getImageData(0, 0, 400, 225).data;
  for (const line of lines) {
    let L = 0; for (let i = 1; i < line.length; i++) L += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    if (L < 40) continue; const n = Math.ceil(L), fine = alongTrail(line, n, 0); let side = 1;
    for (let at = 14; at < n - 8;) { const [x, y] = fine[at], k = size(y), a = fine[Math.max(0, at - 6)], b = fine[Math.min(n - 1, at + 6)]; if (!wet[(Math.min(224, y >> 2) * 400 + Math.min(399, x >> 2)) * 4 + 3]) steps.push([x, y, Math.atan2(b[1] - a[1], b[0] - a[0]), side = -side, k]); at += Math.max(6, Math.round(14 * k)); }
  }
  const print = ([x, y, a, side, k]) => { g.save(); g.translate(x, y); g.rotate(a + side * .12); g.scale(k, k); g.translate(0, side * 3.5); g.globalAlpha = .64; g.fillStyle = '#7a4f28'; g.beginPath(); g.ellipse(1.8, 0, 3.8, 2.1, 0, 0, 6.283); g.ellipse(-3.8, 0, 1.8, 1.7, 0, 0, 6.283); g.fill(); g.restore(); };
  const seen = Math.min(steps.length, (S.trod = S.trod || {})[id] || 0); steps.slice(0, seen).forEach(print); S.trod[id] = steps.length; save();
  if (seen >= steps.length) return; if (calmMotion()) return steps.slice(seen).forEach(print);
  let i = seen, t0 = performance.now() + 500; const pace = Math.min(150, 4200 / (steps.length - seen));
  const walkIn = t => { if (!c.isConnected) return; const want = Math.min(steps.length, seen + Math.floor((t - t0) / pace)); while (i < want) print(steps[i++]); if (i < steps.length) requestAnimationFrame(walkIn); }; requestAnimationFrame(walkIn);
}
// The bold kind of path: one unbroken line of dots for what lies ahead, footprints for what you've walked, ripples where it crosses water.
function markers(id, line, stops, at) {
  const c = document.createElement('canvas'); c.className = 'trails marks'; c.width = 1600; c.height = 900; app.querySelector('.frame .artlayer').after(c); const g = c.getContext('2d');
  const area = d => { const m = document.createElement('canvas'); m.width = 400; m.height = 225; const q = m.getContext('2d', { willReadFrequently: true }); q.scale(.25, .25); if (d) d.split('Z').forEach(one => one.trim() && q.fill(new Path2D(one + 'Z'))); const p = q.getImageData(0, 0, 400, 225).data; return (x, y) => p[(Math.min(224, y >> 2) * 400 + Math.min(399, x >> 2)) * 4 + 3] > 99; };
  const wet = area(TRAIL_WATER[id]), behind = area(BEHIND_BIG[id]), path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', smoothPath(line));
  const L = path.getTotalLength(), marks = [], step = L / Math.round(L / 21); let side = 1;
  for (let s = step / 2; s < L; s += step) {
    const p = path.getPointAtLength(s), a = path.getPointAtLength(Math.max(0, s - 5)), b = path.getPointAtLength(Math.min(L, s + 5)); side = -side;
    marks.push({ x: p.x, y: p.y, a: Math.atan2(b.y - a.y, b.x - a.x), side, kind: behind(p.x, p.y) || stops.some(q => Math.hypot(q[0] - p.x, q[1] - p.y) < 45) ? '' : wet(p.x, p.y) ? 'water' : 'land' });
  }
  const goal = stops[at], done = at < 0 ? 0 : !goal ? marks.length : marks.reduce((m, k, i) => { const d = Math.hypot(k.x - goal[0], k.y - goal[1]); return d < m[0] ? [d, i] : m; }, [1e9, 0])[1] + 1;
  const draw = (k, walked) => {
    if (!k.kind) return; g.save(); g.translate(k.x, k.y); g.lineJoin = 'round';
    if (k.kind === 'water') {
      g.lineCap = 'round'; for (const [y, w, al] of [[-3, 6.5, .95], [3, 4.2, .7]]) for (const [col, lw] of [['rgba(20,50,70,.45)', 4.4], [`rgba(255,255,255,${walked ? al : al * .75})`, 2.4]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(-w / 2, y - 3.4, 0, y); g.quadraticCurveTo(w / 2, y + 3.4, w, y); g.stroke(); }
    } else if (walked) {
      g.rotate(k.a); g.translate(0, k.side * 5.6); const foot = () => { g.beginPath(); g.moveTo(-1.6, -2.3); g.bezierCurveTo(2, -3.2, 4, -4.6, 7, -4); g.bezierCurveTo(10.6, -3, 10.6, 3, 7, 3.7); g.bezierCurveTo(4, 4.2, 2, 2.6, -1.6, 2.3); g.closePath(); g.moveTo(-4.2, -2.6); g.lineTo(-4.2, 2.6); g.bezierCurveTo(-9.6, 3.6, -9.6, -3.6, -4.2, -2.6); g.closePath(); }; foot(); g.strokeStyle = 'rgba(58,34,10,.85)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#fff1c4'; foot(); g.fill();
    } else { g.beginPath(); g.arc(0, 0, 4.9, 0, 6.283); g.strokeStyle = 'rgba(58,34,10,.75)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#fff6dc'; g.fill(); }
    g.restore();
  };
  const seen = Math.min(done, (S.trod = S.trod || {})['mark-' + id] || 0); const show = n => { g.clearRect(0, 0, 1600, 900); marks.forEach((k, i) => draw(k, i < n)); }; show(seen); S.trod['mark-' + id] = done; save();
  if (seen >= done) return; if (calmMotion()) return show(done);
  let i = seen; const t0 = performance.now() + 600, pace = Math.min(170, 5000 / (done - seen)), walkIn = t => { if (!c.isConnected) return; const want = Math.max(i, Math.min(done, seen + Math.floor((t - t0) / pace))); if (want > i) show(i = want); if (i < done) requestAnimationFrame(walkIn); }; requestAnimationFrame(walkIn);
}
const BEHIND_BIG = { stormspire: 'M1205 600L1212 562L1240 535L1262 518L1300 538L1326 556L1322 606Z', greenreach: 'M1232 305L1236 262L1262 252L1292 262L1312 284L1308 304L1290 318L1262 322Z' };   // the one big thing on each map the path slips behind: the tree under the rope bridge, the ridge
// The line through a land map: the way in, each stop, and the winding stretch between them.
function mapLine(id, stops, upto = stops.length) {
  const legs = MAP_TRAILS[id] || [], out = [...(legs[0] || [])];
  stops.slice(0, upto).forEach((p, i) => { if (i) out.push(...(legs[i] || [])); out.push(p); });
  if (upto === stops.length) out.push(...(legs[stops.length] || []));
  return out;
}
function spotSVG({ x, y, label, sub, state, color, idx, here, side }) {
  const lx = side === 'r' ? x + 50 : side === 'l' ? x - 50 : x, ly = side ? y - 70 : y, an = side === 'r' ? 'start' : side === 'l' ? 'end' : 'middle';
  const locked = state === 'locked', done = state === 'done';
  const fill = locked ? '#3a404d' : done ? color : '#1a2030';
  return `<g class="spot ${here ? 'here ' : ''}${locked ? (S.explore ? 'locked peek' : 'locked') : ''}" data-idx="${idx}" tabindex="0">
    ${glowSVG(x, y, 34, locked ? '#aeb8c9' : color)}
    <g class="ring"><circle class="disc" cx="${x}" cy="${y}" r="34" fill="${fill}" stroke="${locked ? '#6b7280' : color}" stroke-width="5"/>
    <text x="${x}" y="${y + 9}" text-anchor="middle" font-size="25" fill="${done ? '#14200f' : '#f6f1e7'}" style="font-weight:800">${locked ? '&#128274;' : done ? '&#10003;' : idx + 1}</text></g>${selSVG(x, y, 49)}
    <text class="spot-label" x="${lx}" y="${ly + 74}" text-anchor="${an}" font-size="30">${esc(label)}</text>
    ${sub ? `<text class="spot-sub" x="${lx}" y="${ly + 102}" text-anchor="${an}" font-size="20">${esc(sub)}</text>` : ''}
  </g>`;
}

// The painting and its moving parts live in one 16:9 frame under the nodes, so they always line up,
// and pulsing nodes never force the big picture to be redrawn.
function frameHTML(imgId, fallback, filter = '') {
  return `<div class="frame"><div class="artlayer" id="${imgId}" style="background-image:url('${fallback}')${filter ? `;filter:${filter}` : ''}"></div></div>`;
}
function stirMap(id) { const f = app.querySelector('.frame'); FX.sprites(f, 'map-' + id, 1, 'none', artFile); FX.canvas(f, 'map-' + id, 1); }
function hereToken(pos) { return pos ? tokenSVG([pos[0], pos[1] + 14], 0.92, 112) : ''; }
// The cut-out body and the staff, in the colours being worn. Fills in as the pictures arrive.
const danceArt = {};
const danceGet = (key, make) => { if (!(key in danceArt)) { danceArt[key] = null; make().then(u => typeof u === 'string' ? loadImg(u) : u).then(im => { danceArt[key] = im; }).catch(() => {}); } return danceArt[key]; };
const danceBody = (id, outfit) => danceGet(`rig-${id}+${outfit || ''}`, () => outfit ? paintLook('rig-' + id, { outfit, raw: true }) : Promise.resolve(artFile('rig-' + id)));
const danceStick = (st, finish) => danceGet(`staff-${st}+${finish || ''}`, () => finish ? paintLook('staff-' + st, { finish, raw: true }) : loadArt('staff-' + st, true));
// At the caravan, mix every colour in the background, the open tab first, so each one is ready before it is tried on.
function mixAhead(tab) {
  const id = S.char || 'ranger', st = S.staff || 'oakheart', bodies = SHOP.outfit.items.map(x => () => danceBody(id, x[0])), sticks = SHOP.finish.items.map(x => () => danceStick(st, x[0])), jobs = tab === 'finish' ? sticks.concat(bodies) : bodies.concat(sticks);
  const next = () => { if (view.screen !== 'shop') return; const job = jobs.shift(); if (!job) return; job(); setTimeout(next, 90); }; setTimeout(next, 250);
}
function danceTidy() { const L = S.look || {}, keep = ['+', '+' + (L.outfit || ''), '+' + (L.finish || '')]; for (const k in danceArt) if (!keep.some(x => k.endsWith(x))) delete danceArt[k]; }   // colours not being worn are let go on the way out
function danceLook(id, plain) {
  const L = plain ? {} : looks(), st = S.staff || 'oakheart', body = danceBody(id, L.outfit), stick = danceStick(st, L.finish);
  if (body) danceLook.body = body; if (stick) danceLook.stick = stick;   // while a new colour is being mixed, keep wearing the last one
  return { id, staff: st, fire: L.glow ? shopItem('glow', L.glow)[3] : null, body: body || (danceLook.id === id && !plain ? danceLook.body : null), stick: stick || (plain ? null : danceLook.stick), _: danceLook.id = id };
}
function dressToken() {
  const box = $('#tokbox');
  if (box) {
    const host = box.closest('.map-wrap, .shopstage'); if (host.querySelector('.dancer')) return;
    const c = document.createElement('canvas'); c.className = 'dancer'; host.appendChild(c); let was = '';
    return Dance.mount(c, () => danceLook(S.char || 'ranger'), () => { const b = box.getBoundingClientRect(), h = host.getBoundingClientRect(), now = `width:${b.width.toFixed(1)}px;height:${b.height.toFixed(1)}px;transform:translate(${(b.left - h.left).toFixed(1)}px,${(b.top - h.top).toFixed(1)}px)`; if (now !== was) c.style.cssText = was = now; });
  }
  if (!$('#token')) return;
  applyArt($('#token'), 'char-' + (S.char || 'ranger'), { key: true, attr: 'href' });
  applyArt($('#tokstaff'), 'staff-' + (S.staff || 'oakheart'), { key: true, attr: 'href' });
}

/* ---------------- world ---------------- */
function renderWorld() {
  const here = currentSpot();
  const spots = DATA.map((c, ci) => {
    const [x, y] = WORLD_SPOTS[c.id], st = continentStats(c);
    const unlocked = continentUnlocked(ci), last = c.biomes[c.biomes.length - 1];
    const state = !unlocked ? 'locked' : S.freed[last.id] ? 'done' : 'open';
    return { x, y, label: c.name, sub: `${c.level} · ${st.done}/${st.total}`, state, color: c.color, idx: ci, here: !!here && here.ci === ci };
  });
  const [vx, vy] = CARAVAN_SPOT, [dx, dy] = DREAM_SPOT;
  const pts = spots.map(s => [s.x, s.y]);
  app.innerHTML = `<div class="screen">
    <div class="bg" id="bg" style="background-image:url('${sceneSVG('world', PALETTES.world)}')"></div>
    ${topbar({ title: 'Rotara', sub: 'Choose a land' })}
    <div class="map-wrap">${frameHTML('mapimg', sceneSVG('world', PALETTES.world))}<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet">
      ${spots.map(spotSVG).join('')}
      <g class="caravan" data-act="shop" tabindex="0" role="button" aria-label="Caravan: spend your XP">
        <circle cx="${vx}" cy="${vy - 6}" r="96" fill="#000" opacity="0"/><g class="rockcart"><image href="${artFile('caravan')}" x="${vx - 92}" y="${vy - 74}" width="184" height="132"/></g>${selSVG(vx, vy, 94)}
        <text class="spot-label" x="${vx}" y="${vy + 88}" text-anchor="middle" font-size="24">Caravan</text><text class="spot-sub" x="${vx}" y="${vy + 112}" text-anchor="middle" font-size="18">${wallet()} XP to spend</text></g>
      <g class="bubbles">${[[470, 128, 5], [436, 116, 7], [396, 112, 10], [348, 118, 14], [292, 126, 19]].map(([x, y, q], i) => `<circle cx="${x}" cy="${y}" r="${q}" style="animation-delay:${i * .5}s"/>`).join('')}</g>
      <g class="caravan dream" data-act="dream" tabindex="0" role="button" aria-label="Dream: practice any move">
        <g class="aircloud"><g opacity=".86">${[[-66, 12, 36], [-38, -26, 40], [8, -40, 42], [50, -18, 40], [70, 16, 32], [36, 36, 38], [-10, 40, 38], [-46, 34, 34], [0, 0, 60]].map(([x, y, q]) => `<circle class="puff" cx="${dx + x}" cy="${dy + y}" r="${q}"/>`).join('')}</g>
        <defs><radialGradient id="dreamfade"><stop offset=".45" stop-color="#fff"/><stop offset=".78" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="dreammask" maskUnits="userSpaceOnUse" x="${dx - 70}" y="${dy - 60}" width="140" height="120"><ellipse cx="${dx}" cy="${dy}" rx="66" ry="54" fill="url(#dreamfade)"/></mask></defs>
        <image href="${artFile('boss-aurex')}" x="${dx - 74}" y="${dy - 74}" width="148" height="148" mask="url(#dreammask)"/></g>${selSVG(dx, dy, 60)}
        <text class="spot-label" x="${dx}" y="${dy + 100}" text-anchor="middle" font-size="24">Dream</text><text class="spot-sub" x="${dx}" y="${dy + 124}" text-anchor="middle" font-size="18">Practice any move</text></g>${hereToken(here && WORLD_SPOTS[DATA[here.ci].id])}
    </svg></div></div>`;
  applyArt($('#bg'), 'map-world'); applyArt($('#mapimg'), 'map-world'); $('#bg').classList.add('backdrop'); dressToken(); markers('world', mapLine('world', pts), pts, here ? here.ci : pts.length); stirMap('world');
  wireTopbar(app, null);
  app.querySelector('[data-act=shop]').onclick = () => go('shop'); app.querySelector('[data-act=dream]').onclick = () => go('dream');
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
  const ci = view.ci, c = DATA[ci], pos = BIOME_SPOTS[c.id], here = currentSpot();
  const spots = c.biomes.map((b, bi) => {
    const unlocked = biomeUnlocked(ci, bi);
    const state = !unlocked ? 'locked' : S.freed[b.id] ? 'done' : 'open';
    const total = b.nodes.length + b.boss.phases.length;
    return { x: pos[bi][0], y: pos[bi][1], label: b.name, sub: `${doneCount(b) + phasesDone(b)}/${total}`, state, color: c.color, idx: bi, side: (LABEL_SIDE[c.id] || [])[bi], here: !!here && here.ci === ci && here.bi === bi };
  });
  const freedUpTo = spots.filter(s => s.state !== 'locked').length;
  const pts = spots.map(s => [s.x, s.y]);
  const st = continentStats(c);
  app.innerHTML = `<div class="screen">
    <div class="bg" id="bg" style="background-image:url('${sceneSVG(c.id, PALETTES[c.id])}')"></div>
    ${topbar({ back: true, title: c.name, sub: `${c.level} · ${st.done} of ${st.total} cleared` })}
    <div class="map-wrap">${frameHTML('mapimg', sceneSVG(c.id, PALETTES[c.id]))}<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet">
      ${spots.map(spotSVG).join('')}${hereToken(here && here.ci === ci && pos[here.bi])}
    </svg></div></div>`;
  applyArt($('#bg'), 'map-' + c.id); applyArt($('#mapimg'), 'map-' + c.id); $('#bg').classList.add('backdrop'); dressToken(); markers(c.id, mapLine(c.id, pts), pts, !continentUnlocked(ci) ? -1 : here && here.ci === ci ? here.bi : pts.length); stirMap(c.id);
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
// TRAILS (js/trails.js, from tools/trace_trails.py) follows the road painted in each area, near end first.
function alongTrail(line, count, from = 0.06) {
  const seg = []; let total = 0;
  for (let i = 1; i < line.length; i++) { const d = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); seg.push(d); total += d; }
  const out = [];
  for (let k = 0; k < count; k++) {
    let want = total * (from + (1 - from) * (count === 1 ? 1 : k / (count - 1))), i = 0;
    while (i < seg.length - 1 && want > seg[i]) { want -= seg[i]; i++; }
    const f = Math.min(1, want / seg[i]), a = line[i], b = line[i + 1];
    out.push([Math.round(a[0] + (b[0] - a[0]) * f), Math.round(a[1] + (b[1] - a[1]) * f)]);
  }
  return out;
}
// Nodes further up the trail are drawn a little smaller, as if further away.
const depth = (y, tall) => tall ? 1 : 0.68 + 0.32 * Math.min(1, y / 860);
function biomePoints(n, id) {
  const pts = [], count = n + 1, tall = portrait();
  if (!tall && TRAILS[id]) {
    // Stops never stand on something the path runs behind, like the great pillar in the caves: they share out the stretches in plain sight.
    let hid = () => false; if (TRAIL_HIDE[id]) { const h = new Path2D(TRAIL_HIDE[id]), q = document.createElement('canvas').getContext('2d'); q.lineWidth = 50; const under = p => q.isPointInPath(h, p[0], p[1]); if (alongTrail(TRAILS[id], 160).filter(under).length > 12 && alongTrail(TRAILS[id], count).slice(0, -1).some(under)) hid = p => q.isPointInPath(h, p[0], p[1]) || q.isPointInStroke(h, p[0], p[1]); }
    const seen = pts => { const v = pts.filter(p => !hid(p)); return pts.length - v.length > 12 ? v : pts; }, whole = alongTrail(TRAILS[id], 160), open = seen(whole);
    const at = open === whole ? alongTrail(TRAILS[id], count) : Array.from({ length: count }, (_, i) => open[Math.round(i * (open.length - 1) / Math.max(1, count - 1))]), boss = at[count - 1];   // the boss stands at the very end of the path
    // Where the path doubles back, slide the moves along it until none sits on another (or on another's stars).
    const fine = seen(alongTrail(TRAILS[id], 160, 0.05)), last = fine.length - 4, gap = (a, b, need) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 0.8) / (need * depth(Math.max(a[1], b[1])));
    const room = (p, i) => at.reduce((m, q, k) => k === i ? m : Math.min(m, gap(p, q, k === n ? 88 : 66)), 9);
    for (let turn = 0; turn < 40 && at.some((p, i) => i < n && room(p, i) < 1); turn++) {
      const pos = at.map(p => fine.reduce((m, q, k) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, k] : m; }, [1e9, 0])[1]);
      for (let i = 0; i < n; i++) {
        let best = pos[i], most = room(at[i], i); const lo = i ? pos[i - 1] + 3 : 0, hi = i < n - 1 ? pos[i + 1] - 3 : last;
        for (let k = lo; k <= hi; k++) { const r = Math.min(1.25, room(fine[k], i)); if (r > most + 0.01) { most = r; best = k; } }
        if (best !== pos[i]) { pos[i] = best; at[i] = fine[best]; }
      }
    }
    return at;
  }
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
// Each Warden waits where the road ends, frozen in crystal until freed: [middle, foot, height, height once freed], in the 1600x900 map space.
const WARDENS = { 'bridgewood': ['boss-grove-warden', 266, 169, 94, 84], 'propeller-cliffs': ['boss-tide-warden', 108, 330, 104, 92], 'matrix-gate': ['boss-storm-warden', 797, 494, 262, 236] };
function wardenSVG(id, freed) {
  const w = WARDENS[id]; if (!w) return '';
  const h = freed ? w[4] : w[3], x = w[1], y = w[2], code = w[0] + (freed ? '-free' : '');
  return `<g class="warden ${freed ? 'free' : ''}"><ellipse cx="${x}" cy="${y - 2}" rx="${h * 0.34}" ry="${h * 0.055}" fill="#101820" opacity=".3"/><image href="${artFile(code)}" x="${x - h / 2}" y="${y - h}" width="${h}" height="${h}" preserveAspectRatio="xMidYMax meet"/></g>`;
}
function renderBiome() {
  const { ci, bi } = view, c = DATA[ci], b = c.biomes[bi];
  const pts = biomePoints(b.nodes.length, b.id), tall = portrait(), trailLine = !tall && TRAILS[b.id] ? TRAILS[b.id] : pts;
  const p = biomeProgress(b), freed = !!S.freed[b.id];
  const bossOpen = bossUnlocked(b);
  const areaLocked = !biomeUnlocked(ci, bi);
  const nextIdx = b.nodes.findIndex(n => !isDone(n.id));
  const tokenAt = nextIdx >= 0 ? pts[nextIdx] : pts[pts.length - 1];
  const nodesSVG = b.nodes.map((n, i) => {
    const [x, y] = pts[i], done = isDone(n.id), fade = fadeLevel(n.id), st = starsOf(n.id), k = depth(y, tall);
    const fill = !done ? '#1a2030' : fade === 2 ? '#7d8796' : fade === 1 ? '#a9b8a0' : c.color;
    return `<g class="node ${fade ? 'faded' : ''} ${i === nextIdx ? 'pulse-target' : ''}" data-i="${i}" tabindex="0" aria-label="${esc(n.t)}">
      ${glowSVG(x, y, 26 * k, done ? c.color : '#fff1c9')}
      <g class="ring"><circle class="disc" cx="${x}" cy="${y}" r="${26 * k}" fill="${fill}" stroke="${done ? '#fff8' : c.color}" stroke-width="4" ${fade ? 'stroke-dasharray="8 5"' : ''}/>
      <text x="${x}" y="${y + 7.5 * k}" text-anchor="middle" font-size="${21 * k}" fill="${done ? '#14200f' : '#f6f1e7'}">${!done ? i + 1 : fade ? '&#8635;' : '&#10003;'}</text></g>${selSVG(x, y, 39 * k)}
      ${done ? `<text class="stars" x="${x}" y="${y + 47 * k}" text-anchor="middle" font-size="${20 * k}">${starStr(st)}</text>` : ''}</g>`;
  }).join('');
  const [bx, by] = pts[pts.length - 1], bk = depth(by, tall);
  const bossCol = b.boss.kind === 'knot' ? '#9fb3d1' : b.boss.kind === 'warden' ? '#f2c46b' : '#c58af0';
  const bossLabel = b.boss.kind === 'knot' ? 'STILL KNOT' : b.boss.kind === 'warden' ? 'WARDEN' : 'FINAL';
  const bossSVG = `<g class="node boss ${bossOpen && !freed && nextIdx < 0 ? 'pulse-target' : ''} ${bossOpen ? '' : S.explore ? 'locked peek' : 'locked'}" data-boss="1" tabindex="0" aria-label="${esc(b.boss.name)}">
    ${glowSVG(bx, by, 42 * bk, bossCol)}
    <g class="ring"><circle class="disc" cx="${bx}" cy="${by}" r="${42 * bk}" fill="${freed ? bossCol : bossOpen ? '#20283a' : '#3a404d'}" stroke="${bossOpen ? bossCol : '#6b7280'}" stroke-width="5.5" stroke-dasharray="${freed ? '' : '10 6'}"/>
    <text x="${bx}" y="${by + 11 * bk}" text-anchor="middle" font-size="${30 * bk}" fill="${freed ? '#1a1206' : '#f6f1e7'}">${freed ? '&#10003;' : bossOpen ? '&#10022;' : '&#128274;'}</text></g>${selSVG(bx, by, 58 * bk)}
    <text class="spot-sub" x="${bx}" y="${WARDENS[b.id] && !tall ? by + 72 * bk : by - 60 * bk}" text-anchor="middle" font-size="${20 * bk}">${bossLabel}${b.boss.phases.length > 1 ? ' · ' + b.boss.phases.length + ' PHASES' : ''}</text></g>`;
  // Color comes back as moves are learned, and drains again from moves left unpracticed.
  const tot = b.nodes.length + b.boss.phases.length;
  const live = (b.nodes.filter(n => isDone(n.id) && fadeLevel(n.id) < 2).length + phasesDone(b)) / tot;
  const cp = freed ? Math.max(live, 0.55) : live;
  const filter = cp >= 0.999 ? 'none' : `grayscale(${(1 - cp).toFixed(2)}) brightness(${(0.78 + 0.22 * cp).toFixed(2)})`;
  app.innerHTML = `<div class="screen">
    <div class="bg" id="bg" style="background-image:url('${sceneSVG(b.id, PALETTES[c.id])}');filter:${filter}"></div>
    ${topbar({ back: true, title: b.name, sub: `${areaLocked ? '&#128274; Locked · exploring · ' : ''}${c.name} · ${doneCount(b)}/${b.nodes.length} moves · ${freed ? 'freed' : bossOpen ? 'boss ready' : 'boss sealed'}`,
      extra: `<div style="width:160px" class="bar"><i style="width:${Math.round(p * 100)}%"></i></div>` })}
    <div class="map-wrap">${tall ? '' : frameHTML('bioimg', sceneSVG(b.id, PALETTES[c.id]), filter)}<svg viewBox="${tall ? '0 0 900 1600' : '0 0 1600 900'}" preserveAspectRatio="xMidYMid meet">
      ${tall ? trailSVG(trailLine, '', () => 13) : ''}
      ${tall ? '' : wardenSVG(b.id, freed)}${nodesSVG}${bossSVG}
      ${(() => { const at = b.nodes.length || freed ? tokenAt : trailLine[0]; return tokenSVG(at, depth(at[1], tall), 96, tall ? [] : pts); })()}
    </svg></div>${freed && c.biomes[bi + 1] ? `<button class="btn primary nextarea" data-act="nextarea">On to ${esc(c.biomes[bi + 1].name)} &#8594;</button>` : ''}</div>`;
  const na = app.querySelector('[data-act=nextarea]'); if (na) na.onclick = () => go('biome', { ci, bi: bi + 1 });
  applyArt($('#bg'), 'bio-' + b.id);
  if (!tall) applyArt($('#bioimg'), 'bio-' + b.id);
  // After Aurex wakes, show the awake summit if that art exists.
  if (freed && b.boss.kind === 'final') { applyArt($('#bg'), 'bio-' + b.id + '-awake'); if (!tall) applyArt($('#bioimg'), 'bio-' + b.id + '-awake'); }
  // On wide screens the painting sits inside the same frame as the nodes, so they stay on its trail at any window size.
  if (!tall) { $('#bg').classList.add('backdrop'); $('#bg').style.filter = `${filter === 'none' ? '' : filter + ' '}blur(22px) brightness(.6)`; }
  dressToken();
  if (!tall) paintTrails(b.id, [{ line: trailLine, width: y => 21 * (0.46 + 0.54 * Math.min(1, y / 860)) }]);
  if (!tall && !areaLocked) {   // footprints up to the move you're on, or all the way once the boss has fallen
    const fine = alongTrail(trailLine, 300, 0), to = fine.reduce((m, p, i) => { const d = Math.hypot(p[0] - tokenAt[0], p[1] - tokenAt[1]); return d < m[0] ? [d, i] : m; }, [1e9, 299])[1];
    footprints(b.id, [b.nodes.length || freed ? (freed ? trailLine : fine.slice(0, to + 1)) : []], y => 1.3 * (0.46 + 0.54 * Math.min(1, y / 860)));
  }
  if (!tall) bringToLife(b, { cp, filter, freed, at: tokenAt, trail: trailLine, boss: [bx, by], pts, color: c.color });
  wireTopbar(app, () => (c.biomes.length === 1 ? go('world') : go('continent', { ci })));
  app.querySelectorAll('.node').forEach(g => {
    const isBoss = !!g.dataset.boss;
    const label = isBoss ? b.boss.name : b.nodes[+g.dataset.i].t;
    g.onmouseenter = e => showHover(label, g);
    g.onmouseleave = hideHover;
    g.onfocus = () => showHover(label, g); g.onblur = hideHover;
    const open = () => {
      hideHover();
      if (isBoss) { if (!bossOpen && !S.explore) return toast(`Learn all ${b.nodes.length} moves in ${b.name} to face the boss.`); openBoss(ci, bi); }
      else openNode(ci, bi, +g.dataset.i);
    };
    g.onclick = open; g.onkeydown = e => { if (e.key === 'Enter') open(); };
  });
}
// Moving scenery, plus the change since the player last saw this area: color flowing back, a burst on the
// new move, and the character walking to the next one. Held back while a popup covers the map.
let seen = null;
function bringToLife(b, now) {
  const frame = app.querySelector('.frame'), art = $('#bioimg');
  FX.sprites(frame, b.id, now.cp, now.filter, artFile);
  const covered = !!modalRoot.innerHTML, old = seen && seen.id === b.id ? seen : null;
  const fx = FX.canvas(frame, b.id, old && !covered ? old.cp : now.cp);
  if (fx) fx.level = now.cp;
  if (covered) return;
  const done = b.nodes.map(n => isDone(n.id));
  if (old && calmMotion()) { if (old.at[0] !== now.at[0] || old.at[1] !== now.at[1]) walk(now.trail, old.at, now.at); }
  else if (old) {
    if (now.freed && !old.freed) {
      // The boss just fell: color sweeps out from where it stood.
      const veil = document.createElement('div'); veil.className = 'artlayer'; veil.style.cssText = `background-image:${art.style.backgroundImage};filter:${old.filter}`;
      art.after(veil); art.style.filter = now.filter;
      const at = `${now.boss[0] / 16}% ${now.boss[1] / 9}%`, t0 = performance.now();
      const step = t => { const k = Math.min(1, (t - t0) / 2200), r = 130 * k * k * (3 - 2 * k); const m = `radial-gradient(circle at ${at}, transparent ${r - 6}%, #000 ${r}%)`; veil.style.maskImage = m; veil.style.webkitMaskImage = m; if (k < 1 && veil.isConnected) requestAnimationFrame(step); else veil.remove(); };
      requestAnimationFrame(step);
      burst(now.boss, '#f2c46b', 2);
    } else if (old.filter !== now.filter) art.animate([{ filter: old.filter === 'none' ? 'grayscale(0) brightness(1)' : old.filter }, { filter: now.filter === 'none' ? 'grayscale(0) brightness(1)' : now.filter }], { duration: 1400, easing: 'ease-out' });
    done.forEach((d, i) => { if (d && !old.done[i]) burst(now.pts[i], now.color, 1); });
    if (old.at[0] !== now.at[0] || old.at[1] !== now.at[1]) walk(now.trail, old.at, now.at);
  }
  seen = { id: b.id, cp: now.cp, filter: now.filter, freed: now.freed, at: now.at, done };
}
function burst([x, y], color, k) {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('transform', `translate(${x} ${y})`); g.style.pointerEvents = 'none';
  let h = `<circle r="${40 * k}" fill="none" stroke="${color}" stroke-width="5" class="b-ring"/>`;
  for (let i = 0; i < 12; i++) h += `<g transform="rotate(${i * 30})"><circle cy="${-30 * k}" r="${(i % 2 ? 5 : 7) * k ** .5}" fill="${i % 3 ? color : '#fff6d8'}" class="b-dot" style="--d:${(-46 - (i % 2) * 26) * k}px"/></g>`;
  g.innerHTML = h; app.querySelector('.map-wrap > svg').appendChild(g); setTimeout(() => g.remove(), 1300);
}
// Moving on to the next stop. The paintings only face us, and stepping sideways like that looks like a crab, so for now the
// character slips away in a glow, the footprints lead on, and they arrive ahead of them. (Dance.draw can walk; it waits for side-on art.)
function walk(trail, a, z) {
  const tok = app.querySelector('.token'), cv = app.querySelector('.dancer'); if (!tok) return; const el = cv || tok, at = p => p === z ? '' : `translate(${a[0] - z[0]} ${a[1] - z[1]})`;
  tok.setAttribute('transform', at(a)); if (cv) cv.moved = true;
  el.animate([{ opacity: 1, filter: 'brightness(1)' }, { opacity: 0, filter: 'brightness(2.2)' }], { duration: 420, delay: 250, easing: 'ease-in', fill: 'forwards' }).onfinish = e => {
    if (!tok.isConnected) return; tok.setAttribute('transform', ''); if (cv) cv.moved = true;
    setTimeout(() => { e.target.cancel(); el.animate([{ opacity: 0, filter: 'brightness(2.2)' }, { opacity: 1, filter: 'brightness(1)' }], { duration: 520, easing: 'ease-out' }); }, 420);
  };
}
let hoverEl = null;
function showHover(text, target) {
  hideHover();
  hoverEl = document.createElement('div'); hoverEl.className = 'hovercard'; hoverEl.textContent = text;
  document.body.appendChild(hoverEl);
  const r = (target.querySelector('.disc') || target).getBoundingClientRect(), stars = target.querySelector('.stars'), w = hoverEl.offsetWidth, h = hoverEl.offsetHeight, cx = r.left + r.width / 2, cy = r.top + r.height / 2, gap = 16, foot = stars ? stars.getBoundingClientRect().bottom + 6 : r.bottom + gap;
  // Below the stop, beside it or above it: whichever hides the least, the dancer above all.
  const busy = [...document.querySelectorAll('.dancer, .node .disc, .topbar .chip')].filter(e => !target.contains(e)).map(e => [e.getBoundingClientRect(), e.classList.contains('dancer') ? 6 : 1]);
  const spots = [[cx - w / 2, foot], [r.right + gap, cy - h / 2], [cx - w / 2, r.top - h - gap], [r.left - w - gap, cy - h / 2]].map(([x, y], i) => {
    x = Math.min(innerWidth - w - 10, Math.max(10, x)); y = Math.min(innerHeight - h - 10, Math.max(10, y));
    const over = ([b, k]) => k * Math.max(0, Math.min(x + w, b.right) - Math.max(x, b.left)) * Math.max(0, Math.min(y + h, b.bottom) - Math.max(y, b.top)); return [busy.reduce((n, b) => n + over(b), 0) + 9 * over([r, 1]) + i, x, y];
  }).sort((a, b) => a[0] - b[0])[0];
  hoverEl.style.left = spots[1] + 'px'; hoverEl.style.top = spots[2] + 'px';
}
function hideHover() { if (hoverEl) { hoverEl.remove(); hoverEl = null; } }

/* ---------------- modals ---------------- */
const embed = id => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&rel=0&modestbranding=1&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
const RATES = [1, 0.5, 0.25];
let rateTimer = null;
function videoHTML(id, title, cls = '') {
  return `<div class="vwrap"><div class="video-box ${cls} ${S.mirror ? 'mirror' : ''}"><iframe class="yt" tabindex="-1" src="${embed(id)}" title="${esc(title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div></div>`;
}
const MOOD_NAMES = { calm: 'Calm', groove: 'Groove', upbeat: 'Upbeat', all: 'Mix', sc: 'SoundCloud' };
const moodLabel = () => `&#9835; ${S.music ? MOOD_NAMES[S.mood ?? 'upbeat'] : 'Music off'}`;
function vctlHTML(id) {
  return `<div class="vctl">
      ${id ? `<button class="tab" data-v="pause" title="Pause or play (P)">&#10074;&#10074; Pause</button>` : ''}
      <button class="tab ${S.mirror ? 'on' : ''}" data-v="mirror" title="Flip left and right (M)">&#8644; Mirror</button>
      ${RATES.map(r => `<button class="tab ${S.rate === r ? 'on' : ''}" data-rate="${r}" title="Playback speed (S)">${r === 1 ? '1&times;' : r === 0.5 ? '&#189;&times;' : '&#188;&times;'}</button>`).join('')}
      <button class="tab ${S.music ? 'on' : ''}" data-v="music" title="Music style: press to change" style="min-width:96px">${moodLabel()}</button>
      ${id ? `<a class="ytlink" href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener" title="Open on YouTube">YouTube &#8599;</a>` : ''}
    </div>`;
}
function ytCmd(root, func, args = []) {
  root.querySelectorAll('iframe.yt').forEach(f => {
    try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening' }), '*'); f.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), '*'); } catch (e) { /* not ready */ }
  });
}
function wireVideo(root) {
  const beat = root.querySelector('[data-v=music]');   // one button walks through the moods, then off
  if (beat) beat.onclick = () => {
    const ks = ['calm', 'groove', 'upbeat', 'all'].concat(S.sc ? ['sc'] : []), i = ks.indexOf(S.mood ?? 'upbeat');
    if (!S.music) { S.music = true; S.mood = 'calm'; save(); Music.setMood('calm'); Music.start(); } else if (i === ks.length - 1) { S.music = false; save(); Music.stop(); } else Music.setMood(ks[i + 1]);
    beat.innerHTML = moodLabel(); beat.classList.toggle('on', S.music);
  };
  const apply = () => ytCmd(root, 'setPlaybackRate', [S.rate]);
  root.querySelectorAll('iframe.yt').forEach(f => f.addEventListener('load', () => setTimeout(apply, 600)));
  clearInterval(rateTimer);
  // The loop restarts the player, which resets its speed, so keep re-applying it.
  rateTimer = setInterval(() => {
    if (!root.isConnected) return clearInterval(rateTimer); if (S.rate !== 1) return apply();
    root.querySelectorAll('iframe.yt').forEach(f => { if (!reels.has(f.contentWindow)) try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening' }), '*'); } catch (e) { /* not ready */ } });   // ask each player to report where it is
  }, 1000);
  vidPaused = false;
  const pb = root.querySelector('[data-v=pause]'); if (pb) pb.onclick = () => togglePause(root);
  const mb = root.querySelector('[data-v=mirror]');
  if (mb) mb.onclick = () => toggleMirror(root);
  root.querySelectorAll('[data-rate]').forEach(b => b.onclick = () => setRate(root, +b.dataset.rate));
}
let vidPaused = false;
function showPaused(p) {
  vidPaused = p; const b = document.querySelector('[data-v=pause]');
  if (b) { b.innerHTML = p ? '&#9654; Play' : '&#10074;&#10074; Pause'; b.classList.toggle('on', p); }
}
function togglePause(root) { ytCmd(root, vidPaused ? 'playVideo' : 'pauseVideo'); showPaused(!vidPaused); }
// Keep the button right when the video is paused by clicking on it directly.
addEventListener('message', e => {
  if (!/youtube(-nocookie)?\.com$/.test(e.origin)) return;
  try { const info = JSON.parse(e.data).info; if (!info || typeof info !== 'object') return; const st = info.playerState; if (st === 1) showPaused(false); else if (st === 2) showPaused(true); rewind(e.source, info); } catch (x) { /* not a player message */ }
});
// Letting a video run out makes YouTube start its player over, title bar and all. So just before the end, jump back to the beginning instead.
// (The loop setting in the address stays as a safety net.)
const reels = new WeakMap(), TAIL = .45;
function rewind(win, info) {
  if (!win) return; let v = reels.get(win); if (!v) reels.set(win, v = { rate: 1, st: 1, t: 0, dur: 0, timer: 0, hush: 0 });
  if (info.duration > 0) v.dur = info.duration; if (info.playbackRate > 0) v.rate = info.playbackRate; if (info.playerState !== undefined) v.st = info.playerState; if (info.currentTime === undefined && info.playerState === undefined && !info.playbackRate) return;
  if (info.currentTime !== undefined) { v.t = info.currentTime; v.seen = performance.now(); }
  clearTimeout(v.timer); if (v.st !== 1 || v.dur < 2 || v.seen === undefined || performance.now() < v.hush) return;
  const at = v.t + (performance.now() - v.seen) / 1000 * v.rate, left = (v.dur - TAIL - at) / v.rate * 1000;
  v.timer = setTimeout(() => { v.hush = performance.now() + 700; v.t = 0; v.seen = undefined; try { win.postMessage(JSON.stringify({ event: 'command', func: 'seekTo', args: [0, true] }), '*'); } catch (x) { /* closed */ } }, Math.max(0, left));
}
function toggleMirror(root) {
  S.mirror = !S.mirror; save();
  root.querySelectorAll('.video-box').forEach(v => v.classList.toggle('mirror', S.mirror));
  const mb = root.querySelector('[data-v=mirror]'); if (mb) mb.classList.toggle('on', S.mirror);
}
function setRate(root, r) {
  S.rate = r; save(); ytCmd(root, 'setPlaybackRate', [r]);
  root.querySelectorAll('[data-rate]').forEach(x => x.classList.toggle('on', +x.dataset.rate === r));
}
const nextRate = () => RATES[(RATES.indexOf(S.rate) + 1) % RATES.length];
let activeKey = null;
function modal(html, { onClose, cls = '' } = {}) {
  if (activeKey) document.removeEventListener('keydown', activeKey);
  modalRoot.innerHTML = `<div class="modal-backdrop"><div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div></div>`;
  document.documentElement.classList.toggle('video-on', !!modalRoot.querySelector('iframe'));
  const close = () => { modalRoot.innerHTML = ''; document.documentElement.classList.remove('video-on'); document.removeEventListener('keydown', onKey); activeKey = null; onClose && onClose(); };
  const onKey = e => {
    if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;
    if (e.key === 'Escape') close();
    const r = modalRoot.querySelector('.modal');
    if (r && r.querySelector('iframe.yt')) { if (e.key === 'p' || e.key === 'P' || e.key === 'MediaPlayPause' || e.keyCode === 179 || e.keyCode === 85 && e.key !== 'u') { e.preventDefault(); togglePause(r); } if (e.key === 'm') toggleMirror(r); if (e.key === 's') setRate(r, nextRate()); }
  };
  activeKey = onKey;
  document.addEventListener('keydown', onKey);
  modalRoot.querySelector('.modal-backdrop').onclick = e => { if (e.target.classList.contains('modal-backdrop')) close(); };
  modalRoot.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
  return { root: modalRoot.querySelector('.modal'), close };
}
function openNode(ci, bi, i, tab = 0) {
  const c = DATA[ci], b = c.biomes[bi], n = b.nodes[i];
  const vids = [{ label: 'Demo', id: n.v }].concat((n.tut || []).map((t, k) => ({ label: (n.tut.length > 1 ? `Full tutorial ${k + 1}` : 'Full tutorial'), id: t[0] })));
  const cur = vids[tab] || vids[0];
  const done = isDone(n.id), ro = !biomeUnlocked(ci, bi), st = starsOf(n.id), fade = fadeLevel(n.id);
  const m = modal(`
    <div class="modal-head"><div class="headtext"><div class="kicker">${esc(b.name)} · Move ${i + 1} of ${b.nodes.length}${fade ? ' · <span class="fading">&#8635; fading: practice and re-rate</span>' : ''}</div><h2>${esc(n.t)}</h2></div>
      ${vids.length > 1 ? `<div class="tabs">${vids.map((v, k) => `<button class="tab ${k === tab ? 'on' : ''}" data-tab="${k}">${v.label}</button>`).join('')}</div>` : ''}
      <div class="spacer"></div><button class="iconbtn" data-close aria-label="Close">&#10005;</button></div>
    ${videoHTML(cur.id, n.t)}
    <div class="modal-foot pfoot">
      <div class="fl"><button class="btn small" data-act="prev" ${i === 0 ? 'disabled' : ''}>&#8592; Prev</button>
      <button class="btn small" data-act="next" ${i === b.nodes.length - 1 ? 'disabled' : ''}>Next &#8594;</button></div>
      ${vctlHTML(cur.id)}
      <div class="fr">${ro ? `<span class="muted">&#128274; Exploring. Unlock ${esc(b.name)} to record progress.</span>` : `<div class="rate">${[1, 2, 3].map(k => `<button class="btn small star ${st >= k ? 'on' : ''}" data-star="${k}" title="${STAR_LABELS[k]}">${'&#9733;'.repeat(k)}<span class="slabel"> ${STAR_LABELS[k]}</span></button>`).join('')}${st ? `<button class="linkbtn" data-star="0">clear</button>` : ''}</div>`}</div>
    </div>`, { onClose: render, cls: 'player' });
  wireVideo(m.root);
  m.root.querySelectorAll('[data-tab]').forEach(t => t.onclick = () => openNode(ci, bi, i, +t.dataset.tab));
  m.root.querySelector('[data-act=prev]').onclick = () => openNode(ci, bi, i - 1);
  m.root.querySelector('[data-act=next]').onclick = () => openNode(ci, bi, i + 1);
  if (!ro) m.root.querySelectorAll('[data-star]').forEach(btn => btn.onclick = () => {
    const k = +btn.dataset.star, before = st;
    setStars(n.id, k); render();
    if (k === 0) return openNode(ci, bi, i, tab);
    if (before) { toast(k > before ? `${STAR_LABELS[k]}! +${5 * (k - before)} XP` : fade ? 'Color restored.' : 'Rating saved.'); return openNode(ci, bi, i, tab); }
    toast(`+${XP_MOVE + 5 * (k - 1)} XP`);
    const nextOpen = b.nodes.findIndex((x, k) => k > i && !isDone(x.id));
    const anyLeft = b.nodes.findIndex(x => !isDone(x.id));
    if (nextOpen >= 0) openNode(ci, bi, nextOpen);
    else if (anyLeft >= 0) openNode(ci, bi, anyLeft);
    else { m.close(); toast(`All moves learned. The boss of ${b.name} awaits.`); }
  });
}
function openBoss(ci, bi, ph) {
  const c = DATA[ci], b = c.biomes[bi], boss = b.boss;
  if (ph === undefined) { ph = boss.phases.findIndex(p => !isDone('boss:' + p.id)); if (ph < 0) ph = 0; }
  const p = boss.phases[ph], done = isDone('boss:' + p.id), ro = !biomeUnlocked(ci, bi) || !bossUnlocked(b);
  const kicker = boss.kind === 'knot' ? `Still Knot · ${b.name}` : boss.kind === 'warden' ? `Warden of ${c.name}` : 'Final boss';
  const portrait = boss.kind === 'knot' ? '' : `<img id="bossart" alt="" style="height:52px;display:none">`;
  const m = modal(`
    <div class="modal-head">${portrait}<div class="headtext"><div class="kicker">${kicker}${boss.phases.length > 1 ? ` · Phase ${ph + 1} of ${boss.phases.length}` : ''}</div><h2>${esc(boss.name)} <span class="muted sub">· ${esc(p.t)}</span></h2></div>
      ${boss.phases.length > 1 ? `<div class="tabs">${boss.phases.map((x, k) => `<button class="tab ${k === ph ? 'on' : ''} ${isDone('boss:' + x.id) ? 'done' : ''}" data-ph="${k}">Phase ${k + 1}</button>`).join('')}</div>` : ''}
      <div class="spacer"></div><button class="iconbtn" data-close aria-label="Close">&#10005;</button></div>
    ${videoHTML(p.v, p.t)}
    <div class="modal-foot pfoot">
      <div class="fl"></div>
      ${vctlHTML(p.v)}
      <div class="fr">${ro ? `<span class="muted">&#128274; Exploring. ${biomeUnlocked(ci, bi) ? `Learn all ${b.nodes.length} moves here` : `Unlock ${esc(b.name)}`} to fight this boss.</span>` : done ? `<span class="cleared">&#10003; Cleared</span><button class="linkbtn" data-act="undo">undo</button>` : `<button class="btn todo" data-act="clear">${boss.phases.length > 1 ? `Mark phase ${ph + 1} cleared` : 'Defeat the boss'}</button>`}</div>
    </div>`, { onClose: render, cls: 'player' });
  if (boss.kind !== 'knot') {
    const code = { warden: { greenreach: 'boss-grove-warden', tidewild: 'boss-tide-warden', stormspire: 'boss-storm-warden' }[c.id], final: 'boss-aurex' }[boss.kind];
    loadArt(code, true).then(url => { const el = $('#bossart'); if (url && el) { el.src = url; el.style.display = 'block'; } });
  }
  wireVideo(m.root);
  m.root.querySelectorAll('[data-ph]').forEach(t => t.onclick = () => openBoss(ci, bi, +t.dataset.ph));
  if (!ro) m.root.querySelector('[data-act=clear],[data-act=undo]').onclick = () => {
    if (done) { delete S.done['boss:' + p.id]; delete S.freed[b.id]; save(); render(); return openBoss(ci, bi, ph); }
    S.done['boss:' + p.id] = true; touch('boss:' + p.id); toast(`+${XP_PHASE} XP`);
    if (boss.phases.every(x => isDone('boss:' + x.id))) { S.freed[b.id] = true; save(); render(); victory(ci, bi); }
    else { save(); render(); openBoss(ci, bi); }
  };
}
function victory(ci, bi) {
  const c = DATA[ci], b = c.biomes[bi], kind = b.boss.kind;
  clearModal();
  if (kind !== 'knot') $('#toast').hidden = true;   // don't cover the scene's buttons
  if (kind === 'warden') return go('journey', { j: ci, stage: calmMotion() ? 0 : -1 });
  if (kind === 'final') return go('wake');
  render();   // a Still Knot: color sweeps back, and the "On to ..." button is there when you want it
}
function openSettings() {
  const m = modal(`
    <div class="modal-head"><div><div class="kicker">Settings</div><h2>Your journey</h2></div><div class="spacer"></div><button class="iconbtn" data-close aria-label="Close">&#10005;</button></div>
    <div class="settings-body">
      <div class="settings-row"><label for="sname">Name</label><input id="sname" type="text" maxlength="24" value="${esc(S.name)}"></div>
      <div class="settings-row"><label>Look</label><button class="btn small" data-act="char">Change character</button><button class="btn small" data-act="staff">Change staff</button></div>
      <div class="settings-row"><label for="mus">Focus music</label><input id="mus" type="checkbox" ${S.music ? 'checked' : ''}><input id="musvol" type="range" min="0" max="1" step="0.05" value="${S.musicVol ?? 0.5}" style="width:160px"><button class="btn small" data-act="nextsong">Next song</button><span class="muted">Now playing: <b id="nowplaying">${Music.title || 'nothing yet'}</b></span></div>
      <div class="settings-row"><label>Music style</label>${[['calm', 'Calm'], ['groove', 'Easy groove'], ['upbeat', 'Upbeat'], ['all', 'Mix of all']].map(([k, t]) => `<button class="tab ${(S.mood ?? 'upbeat') === k ? 'on' : ''}" data-mood="${k}">${t}</button>`).join('')}</div>
      <div class="settings-row"><label for="scurl">SoundCloud</label><input id="scurl" type="text" inputmode="url" autocomplete="off" spellcheck="false" maxlength="200" placeholder="profile name or playlist link" style="width:300px" value="${esc((S.sc || '').replace('https://soundcloud.com/', ''))}"><button class="btn small" data-act="scplay">Play</button>${S.sc ? '<button class="btn small" data-act="scoff">Remove</button>' : ''}<span class="muted" id="scnote" aria-live="polite">${S.sc ? '' : 'Play a public SoundCloud profile or playlist instead of the game&#8217;s songs.'}</span></div>
      <div class="settings-row"><label>Remote test</label><span class="muted">Press any button on your remote: <b id="lastkey" style="color:var(--gold)">${Remote.lastKey || 'nothing yet'}</b></span></div>
      <div class="settings-row"><label for="unlock">Explore mode</label><input id="unlock" type="checkbox" ${S.explore ? 'checked' : ''}><span class="muted">Look inside locked areas and watch their videos. Locks stay until you earn them.</span></div>
      <div class="settings-row"><label for="unlockall">Unlock all areas</label><input id="unlockall" type="checkbox" ${S.unlockAll ? 'checked' : ''}><span class="muted">Removes every lock so you can record progress anywhere. For players who already know the earlier moves.</span></div>
      <div class="settings-row"><label>Story</label><button class="btn small" data-act="intro">Replay intro</button>${JOURNEYS.map((jr, k) => S.freed[DATA[k].biomes.slice(-1)[0].id] ? `<button class="btn small" data-journey="${k}">${jr.short}</button>` : '').join('')}<button class="btn small" data-act="title">Title screen</button></div>
      <div class="settings-row"><label>Save file</label><button class="btn small" data-act="export">Export progress</button><button class="btn small" data-act="import">Import progress</button><input id="file" type="file" accept="application/json" hidden></div>
      <div class="settings-row"><label>Danger</label><button class="btn small" data-act="reset">Erase all progress</button></div>
    </div>`, { onClose: render });
  const r = m.root;
  r.querySelector('#sname').onchange = e => { S.name = e.target.value.trim(); save(); };
  r.querySelector('#mus').onchange = e => { S.music = e.target.checked; save(); if (S.music) Music.start(); else Music.stop(); };
  r.querySelectorAll('[data-mood]').forEach(b => b.onclick = () => { r.querySelectorAll('[data-mood]').forEach(x => x.classList.toggle('on', x === b)); Music.setMood(b.dataset.mood); });
  const scPlay = () => {
    const u = Cloud.clean(r.querySelector('#scurl').value), n = r.querySelector('#scnote'); if (!u) { n.textContent = 'That doesn\u2019t look like a SoundCloud name or link.'; return; }
    S.sc = u; S.music = true; r.querySelector('#mus').checked = true; r.querySelectorAll('[data-mood]').forEach(x => x.classList.remove('on')); n.textContent = 'Connecting\u2026'; Cloud.reset(); Music.setMood('sc'); if (!Music.playing) Music.start();
  };
  r.querySelector('[data-act=scplay]').onclick = scPlay; r.querySelector('#scurl').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); scPlay(); } });
  const so = r.querySelector('[data-act=scoff]'); if (so) so.onclick = () => { delete S.sc; Cloud.reset(); Music.setMood('all'); so.remove(); r.querySelector('#scurl').value = ''; r.querySelector('#scnote').textContent = 'Removed.'; r.querySelectorAll('[data-mood]').forEach(x => x.classList.toggle('on', x.dataset.mood === 'all')); };
  r.querySelector('#musvol').oninput = e => { S.musicVol = +e.target.value; save(); Music.setVolume(); };
  r.querySelector('[data-act=nextsong]').onclick = () => { if (!S.music) { S.music = true; r.querySelector('#mus').checked = true; save(); } if (Music.playing) Music.next(); else Music.start(); };
  r.querySelector('#unlock').onchange = e => { S.explore = e.target.checked; save(); };
  r.querySelector('#unlockall').onchange = e => {
    if (e.target.checked && !confirm('Unlock every area and boss? The normal path asks you to earn each one. You can turn this back off any time; your progress is kept either way.')) { e.target.checked = false; return; }
    S.unlockAll = e.target.checked; save(); toast(S.unlockAll ? 'All areas unlocked.' : 'Locks restored.');
  };
  r.querySelector('[data-act=char]').onclick = () => { clearModal(); go('character'); };
  r.querySelector('[data-act=staff]').onclick = () => { clearModal(); go('staff'); };
  r.querySelector('[data-act=intro]').onclick = () => { clearModal(); go('intro', { i: 0 }); };
  r.querySelectorAll('[data-journey]').forEach(b => b.onclick = () => { clearModal(); go('journey', { j: +b.dataset.journey, stage: 0, replay: true }); });
  r.querySelector('[data-act=title]').onclick = () => { clearModal(); go('title'); };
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
    S = fresh(); save(); clearModal(); go('title');
  };
}


/* ---------------- practice hub ---------------- */
function openPracticeHub() {
  const inArea = view.screen === 'biome' ? DATA[view.ci].biomes[view.bi] : null;
  const areaMoves = inArea ? MOVES.filter(x => x.ci === view.ci && x.bi === view.bi && !x.boss) : [];
  const areaLearned = areaMoves.filter(x => isDone(x.key));
  const learned = learnedMoves(), fading = fadingMoves(), byStar = n => learned.filter(x => starsOf(x.key) === n);
  const opt = (id, label, list) => list.length ? `<button class="btn" data-train="${id}">${label} <span class="muted">(${list.length})</span></button>` : '';
  const m = modal(`
    <div class="modal-head"><div><div class="kicker">Practice</div><h2>Train hands-free</h2>
      <div class="muted" style="margin-top:4px">Each demo loops for the time you pick, then the next one starts on its own. Space skips ahead, P pauses.</div></div>
      <div class="spacer"></div><button class="iconbtn" data-close aria-label="Close">&#10005;</button></div>
    <div class="settings-body">
      <div class="settings-row"><label>Time per move</label>${[30, 45, 60, 90, 120].map(t => `<button class="tab ${S.trainSecs === t ? 'on' : ''}" data-secs="${t}">${t < 60 ? t + ' s' : t / 60 + ' min'}</button>`).join('')}</div>
      <div class="settings-row"><label for="cue">Sound cue</label><input id="cue" type="checkbox" ${S.cue ? 'checked' : ''}><span class="muted">Beeps for the last 3 seconds and when the move changes, so you can keep your eyes off the screen.</span></div>
      <div class="settings-row"><label for="shuf">Shuffle</label><input id="shuf" type="checkbox"><span class="muted">Mix up the order.</span></div>
      <div class="train-opts">
        ${inArea ? opt('area', `All of ${esc(inArea.name)}`, areaMoves) + opt('arealearned', `Learned in ${esc(inArea.name)}`, areaLearned) : ''}
        ${opt('learned', 'Everything you know', learned)}
        ${opt('one', '&#9733; Can do it, still learning', byStar(1))}${opt('two', '&#9733;&#9733; Got the hang of it, not in flow yet', byStar(2))}
        ${opt('fading', '&#8635; Fading moves', fading)}
        ${!inArea && !learned.length ? '<span class="muted">Open an area to train its moves, or learn a few moves first.</span>' : ''}
      </div>
      <hr class="sep">
      <div class="settings-row"><label>Flow combos</label>${combosUnlocked() ? `<button class="btn" data-act="combos">Open the Flow Weaver &#8594;</button><span class="muted">${S.combos || 0} flowed so far</span>` : `<span class="muted">&#128274; Free the Grove Warden to unlock combos: chains of moves you know, trained back to back.</span>`}</div>
      <div class="settings-row"><label>Streak</label><span>&#128293; ${streak()} practice day${streak() === 1 ? '' : 's'} in a row. One rest day between sessions won't break it.</span></div>
    </div>`);
  const r = m.root;
  r.querySelectorAll('[data-secs]').forEach(b => b.onclick = () => { S.trainSecs = +b.dataset.secs; save(); r.querySelectorAll('[data-secs]').forEach(x => x.classList.toggle('on', x === b)); });
  r.querySelector('#cue').onchange = e => { S.cue = e.target.checked; save(); };
  const lists = { area: areaMoves, arealearned: areaLearned, learned, fading, one: byStar(1), two: byStar(2) };
  r.querySelectorAll('[data-train]').forEach(b => b.onclick = () => {
    let list = lists[b.dataset.train].slice();
    if (r.querySelector('#shuf').checked) list.sort(() => Math.random() - 0.5);
    unlockAudio(); clearModal();
    startTraining(list, b.textContent.replace(/\s*\(\d+\)$/, '').trim());
  });
  const cb = r.querySelector('[data-act=combos]'); if (cb) cb.onclick = () => { clearModal(); go('combos', { back: snapshotView() }); };
}
const snapshotView = () => Object.assign({}, view);

/* ---------------- hands-free training ---------------- */
let trainTimer = null, trainKey = null, audioCtx = null;
function unlockAudio() { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); audioCtx.resume(); } catch (e) { audioCtx = null; } }
function beep(freq = 880, dur = 0.12, vol = 0.18) {
  if (!S.cue || !audioCtx) return;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime;
  o.frequency.value = freq; o.type = 'sine'; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + dur);
}
function startTraining(list, label, extra = {}) {
  if (!list.length) return toast('Nothing to train here yet.');
  go('train', Object.assign({ list, label, i: 0, back: snapshotView(), practiced: [], started: Date.now() }, extra));
}
function stopTraining() {
  if (!modalRoot.innerHTML) document.documentElement.classList.remove('video-on');
  clearInterval(trainTimer); trainTimer = null;
  if (trainKey) { document.removeEventListener('keydown', trainKey); trainKey = null; }
}
function renderTrain() {
  stopTraining();
  document.documentElement.classList.add('video-on');
  const v = view, it = v.list[v.i], total = v.secs || S.trainSecs;
  let left = total, paused = false, lastWhole = total;
  const loc = DATA[it.ci].biomes[it.bi];
  app.innerHTML = `<div class="screen train-screen">
    <div class="train-head">
      <div><div class="kicker">${esc(v.label)} · Move ${v.i + 1} of ${v.list.length}</div>
      <h2>${esc(it.m.t)}</h2><div class="muted">${esc(loc.name)}${isDone(it.key) && !it.boss ? ' · ' + starStr(starsOf(it.key)) : ''}</div></div>
      <div class="spacer"></div><div class="count"><b id="secs">${left}</b><span>sec</span></div>
    </div>
    <div class="train-stage">${videoHTML(it.m.v, it.m.t, 'train-video')}</div>
    <div class="bar train-bar"><i id="tbar" style="width:0%"></i></div>
    <div class="train-ctl">
      <button class="btn" data-t="prev" ${v.i === 0 ? 'disabled' : ''}>&#8592; Prev</button>
      <button class="btn" data-t="pause">Pause (P)</button>
      <button class="btn primary" data-t="next">${v.i + 1 < v.list.length ? 'Next (Space)' : 'Finish (Space)'} &#8594;</button>
      <button class="btn" data-t="end">End (Esc)</button>
      ${vctlHTML()}
    </div></div>`;
  const root = app.querySelector('.screen');
  wireVideo(root);
  const secsEl = $('#secs'), bar = $('#tbar'), pauseBtn = root.querySelector('[data-t=pause]');
  const advance = (dir) => {
    const spent = total - left;
    if (spent >= Math.min(10, total / 2)) { touch(it.key); if (!v.practiced.includes(it.key)) v.practiced.push(it.key); save(); }
    const ni = v.i + dir;
    if (ni >= v.list.length) return finishTraining();
    if (ni < 0) return;
    v.i = ni; renderTrain();
  };
  const togglePause = () => { paused = !paused; pauseBtn.textContent = paused ? 'Resume (P)' : 'Pause (P)'; ytCmd(root, paused ? 'pauseVideo' : 'playVideo'); };
  root.querySelector('[data-t=prev]').onclick = () => advance(-1);
  root.querySelector('[data-t=next]').onclick = () => advance(1);
  pauseBtn.onclick = togglePause;
  root.querySelector('[data-t=end]').onclick = () => finishTraining();
  trainKey = e => {
    if (modalRoot.innerHTML) return;
    if (e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); advance(1); }
    else if (e.key === 'ArrowLeft') advance(-1);
    else if (e.key === 'p' || e.key === 'P') togglePause();
    else if (e.key === 'm' || e.key === 'M') toggleMirror(root);
    else if (e.key === 's' || e.key === 'S') setRate(root, nextRate());
    else if (e.key === 'Escape') finishTraining();
  };
  document.addEventListener('keydown', trainKey);
  trainTimer = setInterval(() => {
    if (paused) return;
    left = Math.max(0, left - 0.25);
    const whole = Math.ceil(left);
    if (whole !== lastWhole) { lastWhole = whole; secsEl.textContent = whole; if (whole <= 3 && whole > 0) beep(660, 0.09); }
    bar.style.width = ((1 - left / total) * 100).toFixed(1) + '%';
    if (left <= 0) { beep(990, 0.35, 0.25); advance(1); }
  }, 250);
}
function finishTraining() {
  const v = view; stopTraining();
  if (v.practiced.length) markDay(); save();
  const mins = Math.max(1, Math.round((Date.now() - v.started) / 60000));
  const rows = v.list.filter((x, k, a) => a.findIndex(y => y.key === x.key) === k).map(x => {
    const can = !x.boss && biomeUnlocked(x.ci, x.bi), st = starsOf(x.key);
    return `<div class="sum-row"><span class="${v.practiced.includes(x.key) ? '' : 'muted'}">${esc(x.m.t)}</span><span class="spacer"></span>
      ${can ? [1, 2, 3].map(k => `<button class="tab star ${st >= k ? 'on' : ''}" data-key="${x.key}" data-star="${k}" title="${STAR_LABELS[k]}">${'&#9733;'.repeat(k)}</button>`).join('') : x.boss ? '<span class="muted">boss phase</span>' : '<span class="muted">&#128274; locked</span>'}</div>`;
  }).join('');
  const m = modal(`
    <div class="modal-head"><div><div class="kicker">Session complete</div><h2>${v.practiced.length} move${v.practiced.length === 1 ? '' : 's'} practiced in about ${mins} min</h2>
      <div class="muted" style="margin-top:4px">Rate any move you can now do. ${streak() > 1 ? `&#128293; ${streak()}-day streak.` : ''}</div></div>
      <div class="spacer"></div><button class="iconbtn" data-close aria-label="Close">&#10005;</button></div>
    ${v.combo ? `<div class="combo-done"><span>Did the whole chain flow back to back?</span><button class="btn primary" data-act="flowed">Yes, it flowed (+${XP_COMBO} XP)</button></div>` : ''}
    <div class="sum-list">${rows}</div>
    <div class="modal-foot"><div class="spacer"></div><button class="btn primary" data-act="done">Done</button></div>`, { onClose: () => go(v.back.screen, v.back) });
  m.root.querySelectorAll('[data-star]').forEach(b => b.onclick = () => {
    const key = b.dataset.key, k = +b.dataset.star; setStars(key, starsOf(key) === k ? k - 1 : k);
    m.root.querySelectorAll(`[data-key="${key}"]`).forEach(x => x.classList.toggle('on', +x.dataset.star <= starsOf(key)));
  });
  const fl = m.root.querySelector('[data-act=flowed]');
  if (fl) fl.onclick = () => { S.combos = (S.combos || 0) + 1; markDay(); save(); toast(`Combo flowed! +${XP_COMBO} XP`); fl.disabled = true; fl.textContent = 'Recorded'; };
  m.root.querySelector('[data-act=done]').onclick = m.close;
}

/* ---------------- flow combos ---------------- */
const tagsOf = x => x.m.tg || {};
function linkScore(a, b) {
  const A = tagsOf(a), B = tagsOf(b); let sc = 0;
  const share = k => (A[k] || []).filter(v => (B[k] || []).includes(v));
  sc += share('plane').length * 2;
  sc += share('rot').filter(r => r === 'Rolling away' || r === 'Rolling towards').length;
  if ((A.tech || [])[0] !== (B.tech || [])[0]) sc += 1;
  return sc;
}
function linkText(a, b) {
  const A = tagsOf(a), B = tagsOf(b), parts = [];
  const pl = (A.plane || []).filter(v => (B.plane || []).includes(v))[0];
  const ro = (A.rot || []).filter(v => (B.rot || []).includes(v) && /Rolling/.test(v))[0];
  if (pl) parts.push(pl.toLowerCase() + ' plane'); if (ro) parts.push(ro.toLowerCase());
  return parts.length ? 'stays ' + parts.join(', ') : 'change of plane';
}
function makeCombo(len, pool) {
  const used = new Set(); const pick = pool[Math.floor(Math.random() * pool.length)];
  const chain = [pick]; used.add(pick.m.v);
  while (chain.length < len) {
    const last = chain[chain.length - 1];
    const cands = pool.filter(x => !used.has(x.m.v)).map(x => [linkScore(last, x) + Math.random() * 0.9, x]).sort((p, q) => q[0] - p[0]);
    if (!cands.length) break;
    const nx = cands[Math.floor(Math.random() * Math.min(3, cands.length))][1];
    chain.push(nx); used.add(nx.m.v);
  }
  return chain.map(x => x.key);
}
function comboSet(reroll) {
  const pool = learnedMoves();
  if (pool.length < 2) return [];
  if (!reroll && S.comboSet && S.comboSet.every(c => c.every(k => isDone(k)))) return S.comboSet;
  S.comboSet = [2, 3, 4].map(n => makeCombo(Math.min(n, pool.length), pool)); save();
  return S.comboSet;
}
const byKey = k => MOVES.find(x => x.key === k);
function renderCombos() {
  const back = view.back || { screen: 'world' };
  if (!combosUnlocked()) { toast('Free the Grove Warden to unlock combos.'); return go(back.screen, back); }
  const set = comboSet(view.reroll); view.reroll = false;
  const cards = set.map((keys, ci) => {
    const xs = keys.map(byKey);
    return `<div class="combo-card"><div class="combo-head"><b>Combo ${ci + 1}</b><span class="muted">${xs.length} moves</span><span class="spacer"></span><button class="btn small primary" data-combo="${ci}">Train it &#8594;</button></div>
      ${xs.map((x, k) => `${k ? `<div class="combo-link">&#8595; ${esc(linkText(xs[k - 1], x))}</div>` : ''}
        <div class="combo-move"><img src="https://i.ytimg.com/vi/${x.m.v}/mqdefault.jpg" alt="" loading="lazy"><div><div>${esc(x.m.t)}</div><div class="muted">${esc(DATA[x.ci].biomes[x.bi].name)}${x.boss ? '' : ' · ' + starStr(starsOf(x.key))}</div></div></div>`).join('')}
    </div>`;
  }).join('');
  app.innerHTML = `<div class="screen combos-screen">
    ${topbar({ back: true, title: 'The Flow Weaver', sub: `Chain moves you know into one flow · ${S.combos || 0} flowed` })}
    <div class="combos-body">
      <p class="muted combos-intro">Train each move in the chain, then try the whole thing back to back. Every combo uses only moves you've learned, and the links between them show what stays the same.</p>
      ${set.length ? `<div class="combo-grid">${cards}</div><div style="text-align:center;margin:18px 0 40px"><button class="btn" data-act="reroll">&#8635; New combos</button></div>` : '<p class="muted">Learn at least two moves to weave a combo.</p>'}
    </div></div>`;
  wireTopbar(app, () => go(back.screen, back));
  app.querySelectorAll('[data-combo]').forEach(b => b.onclick = () => {
    unlockAudio(); const keys = set[+b.dataset.combo];
    startTraining(keys.map(byKey), `Combo ${+b.dataset.combo + 1}`, { combo: true, secs: Math.min(S.trainSecs, 45) });
  });
  const rr = app.querySelector('[data-act=reroll]'); if (rr) rr.onclick = () => { view.reroll = true; renderCombos(); };
}

/* ---------------- journeys between lands ---------------- */
const JOURNEYS = [
  { short: 'Sail to Tidewild', warden: 'boss-grove-warden', name: 'The Grove Warden', color: '#5f9c5a', leave: 'travel-1-leave', arrive: 'travel-1-arrive', ride: 'boat',
    route: [[400, 640], [520, 690], [740, 725], [960, 700], [1110, 650]],
    say: st => `The Stillness held me for a long time, and you broke it. You came to Greenreach with an empty staff and leave with ${st.moves} moves${st.flow ? `, ${st.flow} of them in flow` : ''}. My boat is yours. Sail east: the Tide Warden waits across the bay.`,
    sail: 'Across the bay, the Grove Warden’s boat carries you east.',
    welcome: 'Tidewild. Warm wind, salt air, and the Stillness thick in the jungle. Nine places to wake.' },
  { short: 'Climb to Stormspire', warden: 'boss-tide-warden', name: 'The Tide Warden', color: '#3fc4a8', leave: 'travel-2-leave', arrive: 'travel-2-arrive', ride: 'walk',
    route: [[1210, 590], [1290, 470], [1265, 350], [1200, 270], [1150, 215]],
    say: st => `Salt and spin, the tide turns again because of you! ${st.moves} moves of Tidewild now answer to you, and you have practiced on ${st.days} different day${st.days === 1 ? '' : 's'}. Take my lantern. The mountain pass is dark, and the Storm Warden waits at the top.`,
    sail: 'Lantern in hand, you climb the pass into the mountains.',
    welcome: 'Stormspire. The air bites and the peaks are silent. Six places to wake on the climb to the Matrix Gate.' },
  { short: 'Rise to the Skyhold', warden: 'boss-storm-warden', name: 'The Storm Warden', color: '#5fb6f0', leave: 'travel-3-leave', arrive: 'travel-3-arrive', ride: 'wind',
    route: [[1150, 215], [1010, 120], [800, 95], [640, 150], [570, 215]],
    say: st => `Few ever reach the Matrix Gate. You climbed it. ${st.total} moves now turn in your hands${st.combos ? `, and ${st.combos} combo${st.combos === 1 ? '' : 's'} flowed` : ''}. All three Wardens are free, and together we can lift you to the Skyhold. Aurex sleeps there still. Wake it.`,
    sail: 'The three Wardens spin as one, and the wind lifts you into the sky.',
    welcome: 'The Skyhold. Above the clouds, Aurex sleeps. One last dance to wake it.' },
];
let journeyRaf = 0;
function journeyStats(ci) {
  const inLand = MOVES.filter(x => x.ci === ci && !x.boss);
  return { moves: inLand.filter(x => isDone(x.key)).length, flow: inLand.filter(x => starsOf(x.key) === 3).length,
    days: S.days.length, combos: S.combos || 0, total: MOVES.filter(x => !x.boss && isDone(x.key)).length };
}
function renderJourney() {
  const { j, stage } = view, jr = JOURNEYS[j], from = DATA[j], to = DATA[j + 1];
  const next = () => go('journey', Object.assign({}, view, { stage: stage + 1 }));
  const finish = () => to.biomes.length === 1 ? go('biome', { ci: j + 1, bi: 0 }) : go('continent', { ci: j + 1 });
  const skip = `<div class="intro-controls"><button class="btn small" data-act="skip">Skip</button></div>`;
  if (stage === -1) {
    app.innerHTML = `<div class="screen journey dusk">${skip}<div class="shatter"></div><button class="btn primary slidenext" data-act="nextslide">Next &#8594;</button></div>`;
    app.querySelector('[data-act=nextslide]').onclick = next;
    loadArt(jr.leave);   // the painting already shows the Warden free, so it only fades in once the ice has burst
    loadArt(jr.warden, true).then(u => { const h = app.querySelector('.shatter'); if (h) u ? shatter(h, u, next) : next(); });
  } else if (stage === 0) {
    const text = jr.say(journeyStats(j));
    app.innerHTML = `<div class="screen journey dusk">
      <div class="bg reveal" id="bg" style="background-image:url('${sceneSVG('leave' + j, PALETTES[from.id])}')"></div>${skip}
      <div class="speaker"><img id="wardenart" src="${charSVG({ color: jr.color })}" alt=""></div>
      <div class="speech"><div class="kicker">${esc(jr.name)}, freed</div><p id="say"></p>
        <button class="btn primary" data-act="next">Continue &#8594;</button></div></div>`;
    applyArt($('#bg'), jr.leave); putHero($('#bg'), jr.leave); FX.canvas(app.querySelector('.bg'), jr.leave, 1);
    // Freed Warden art if it exists, otherwise the frozen portrait.
    loadArt(jr.warden + '-free', true).then(u => { const el = $('#wardenart'); if (!el) return; if (u) el.src = u; else applyArt(el, jr.warden, { key: true, attr: 'src' }); });
    // Type the words out, the way a character speaks; a click shows it all at once.
    const p = $('#say'), btn = app.querySelector('[data-act=next]'); let n = 0, done = false;
    const tick = () => { n += 2; p.textContent = text.slice(0, n); if (n < text.length) journeyRaf = requestAnimationFrame(tick); else done = true; };
    tick();
    app.querySelector('.speech').onclick = e => { if (e.target === btn) return; cancelAnimationFrame(journeyRaf); p.textContent = text; done = true; };
    btn.onclick = () => { if (done) return next(); cancelAnimationFrame(journeyRaf); p.textContent = text; done = true; };   // first press finishes the line
  } else if (stage === 1) {
    const d = smoothPath(jr.route);
    const ch = CHARACTERS.find(c => c.id === S.char) || CHARACTERS[0], st = STAFFS.find(z => z.id === S.staff) || STAFFS[0];
    const [fx, fy] = jr.route[0], [tx, ty] = jr.route[jr.route.length - 1];
    const minx = Math.min(...jr.route.map(p => p[0])), maxx = Math.max(...jr.route.map(p => p[0]));
    const miny = Math.min(...jr.route.map(p => p[1])), maxy = Math.max(...jr.route.map(p => p[1]));
    // Frame the route, keeping 16:9.
    let w = Math.max(maxx - minx + 420, 700), h = w * 9 / 16;
    if (maxy - miny + 320 > h) { h = maxy - miny + 320; w = h * 16 / 9; }
    const vx = Math.max(0, Math.min(1600 - w, (minx + maxx) / 2 - w / 2)), vy = Math.max(0, Math.min(900 - h, (miny + maxy) / 2 - h / 2));
    app.innerHTML = `<div class="screen journey">
      <div class="bg backdrop" id="bg" style="background-image:url('${sceneSVG('world', PALETTES.world)}')"></div>${skip}
      <div class="map-wrap"><svg id="jsvg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet">
        <image id="mapimg" x="0" y="0" width="1600" height="900" preserveAspectRatio="xMidYMid slice" href="${sceneSVG('world', PALETTES.world)}"/>
        <path id="jroute" class="trail-under" d="${d}"/><path class="trail dim" d="${d}"/><path id="jdone" class="trail" d="${d}"/>
        <g id="rider">
          ${jr.ride === 'wind' ? `<ellipse class="windcol" cx="0" cy="10" rx="46" ry="78" fill="url(#wg)"/>` : ''}
          ${jr.ride === 'walk' ? `<circle cx="34" cy="-56" r="34" fill="url(#lg)"/>` : ''}
          ${jr.ride === 'boat' ? boatArt('jchar', 'x="-85" y="-100" width="170" height="130"') : `<image id="jchar" href="${charSVG(ch)}" x="-26" y="-110" width="52" height="118" preserveAspectRatio="xMidYMax meet"/>
          <image id="jstaff" class="spin-staff" href="${staffSVG(st)}" x="-2" y="-100" width="56" height="56"/>`}
        </g>
        <defs><radialGradient id="lg"><stop offset="0" stop-color="#7ff5e4" stop-opacity=".9"/><stop offset="1" stop-color="#7ff5e4" stop-opacity="0"/></radialGradient>
          <radialGradient id="wg"><stop offset="0" stop-color="#fff6d6" stop-opacity=".85"/><stop offset="1" stop-color="#c58af0" stop-opacity="0"/></radialGradient></defs>
      </svg></div>
      <div class="caption top">${esc(jr.sail)}</div><button class="btn primary slidenext" data-act="nextslide">Next &#8594;</button></div>`;
    applyArt($('#bg'), 'map-world'); applyArt($('#mapimg'), 'map-world', { attr: 'href' });
    applyArt($('#jchar'), 'char-' + ch.id, { key: true, attr: 'href' }); if ($('#jstaff')) applyArt($('#jstaff'), 'staff-' + st.id, { key: true, attr: 'href' });
    const svg = $('#jsvg'), route = $('#jroute'), done = $('#jdone'), rider = $('#rider'), L = route.getTotalLength();
    done.style.strokeDasharray = `${L}`; done.style.strokeDashoffset = `${L}`;
    const T0 = performance.now(), ZOOM = 1400, RIDE = 6500;
    const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const frame = now => {
      const t = now - T0;
      const z = ease(Math.min(1, t / ZOOM));
      svg.setAttribute('viewBox', `${vx * z} ${vy * z} ${1600 + (w - 1600) * z} ${900 + (h - 900) * z}`);
      const r = ease(Math.max(0, Math.min(1, (t - ZOOM) / RIDE)));
      const pt = route.getPointAtLength(r * L);
      const bob = jr.ride === 'boat' ? Math.sin(t / 380) * 4 : jr.ride === 'walk' ? -Math.abs(Math.sin(t / 220)) * 5 : Math.sin(t / 300) * 6;
      const flip = jr.route[jr.route.length - 1][0] < jr.route[0][0] && jr.ride !== 'wind' ? -1 : 1;
      rider.setAttribute('transform', `translate(${pt.x} ${pt.y + bob}) scale(${flip} 1)`);
      done.style.strokeDashoffset = `${L * (1 - r)}`;
      if (t < ZOOM + RIDE + 900) journeyRaf = requestAnimationFrame(frame); else next();
    };
    journeyRaf = requestAnimationFrame(frame);
    app.querySelector('.journey').onclick = e => { if (!e.target.closest('[data-act=skip]')) next(); };
  } else {
    app.innerHTML = `<div class="screen intro-screen journey">
      <div class="bg" id="bg" style="background-image:url('${sceneSVG('arrive' + j, PALETTES[to.id])}')"></div>${skip}
      <div class="frame arriving">${arrivalHTML(jr.ride)}</div>
      <div class="caption">${esc(jr.welcome)}</div>
      <div class="journey-go"><button class="btn primary" data-act="next">Enter ${esc(to.name)} &#8594;</button></div></div>`;
    applyArt($('#bg'), jr.arrive); FX.canvas(app.querySelector('.bg'), jr.arrive, 1);
    applyArt($('#achar'), 'char-' + (S.char || 'ranger'), { key: true, attr: jr.ride === 'boat' ? 'href' : 'src' }); if ($('#astaff')) applyArt($('#astaff'), 'staff-' + (S.staff || 'oakheart'), { key: true, attr: 'src' });
    app.querySelector('[data-act=next]').onclick = finish;
  }
  const sk = app.querySelector('[data-act=skip]'); if (sk) sk.onclick = e => { e.stopPropagation(); finish(); };
}
// The boat with the player sitting in it, staff stowed: the whole boat, then the character from the waist up, then the near side of the hull over them.
function boatArt(id, box) {
  return `<svg ${box} viewBox="0 0 700 534"><image href="${artFile('travel-boat')}" width="700" height="534"/>
    <svg x="40" y="240" width="300" height="222" viewBox="0 0 300 222"><image id="${id}" width="300" height="380" preserveAspectRatio="xMidYMin meet"/></svg><image href="${artFile('travel-boat-front')}" width="700" height="534"/></svg>`;
}
// In the story paintings the player's own character stands where the apprentice was: [middle, feet, height, line the picture hides them below], in the 2400x1350 painting.
const HEROES = { 'intro-6': [775, 1240, 640], 'travel-1-leave': [1778, 1072, 408, 'M1500 0H2100V1000L1967 999L1906 1014L1850 1027L1800 1033L1704 1038L1500 1036Z'], 'travel-2-leave': [1400, 1256, 770] };
function putHero(bg, code) {
  const h = HEROES[code]; if (!h || !bg) return; const [x, y, tall, clip] = h, id = S.char || 'ranger';
  bg.insertAdjacentHTML('beforeend', `<svg class="hero" viewBox="0 0 2400 1350" preserveAspectRatio="xMidYMid slice">${clip ? `<clipPath id="heroclip"><path d="${clip}"/></clipPath>` : `<ellipse cx="${x + tall * .05}" cy="${y - 6}" rx="${tall * .24}" ry="${tall * .035}" fill="#141a20" opacity=".38" style="filter:blur(7px)"/>`}
    <g ${clip ? 'clip-path="url(#heroclip)"' : ''}><image id="hero" x="${x - tall / 2}" y="${y - tall}" width="${tall}" height="${tall}" preserveAspectRatio="xMidYMax meet"/></g></svg>`);
  applyArt(bg.querySelector('#hero'), 'char-' + id, { key: true, attr: 'href' });
}
// The player's own character and staff, placed in the arrival painting.
function arrivalHTML(ride) {
  const who = `<img id="achar" alt=""><img id="astaff" class="spinimg" alt="">`;
  if (ride === 'boat') return `<div class="arr boat"><div class="rock">${boatArt('achar', 'class="hull"')}</div></div>`;
  if (ride === 'walk') return `<div class="arr walk"><i class="lamp"></i>${who}</div>`;
  return `<div class="arr wind"><i class="column"></i>${who}</div>`;
}
// The crystal shakes, cracks, and bursts into pieces of its own picture.
function shatter(host, url, done) {
  const img = new Image();
  img.onload = () => {
    const w = img.naturalWidth, h = img.naturalHeight, H = innerHeight * 0.8, W = H * w / h;
    host.innerHTML = `<div class="crystal" style="width:${W}px;height:${H}px"></div><div class="flash"></div>`;
    const box = host.firstChild, cols = 5, rows = 6, P = [];
    for (let y = 0; y <= rows; y++) { P[y] = []; for (let x = 0; x <= cols; x++) { const j = v => (x % cols && y % rows ? (Math.random() - .5) * v : 0); P[y][x] = [x / cols * 100 + j(15), y / rows * 100 + j(12)]; } }
    const piece = pts => {
      const d = document.createElement('div'), cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3 - 50, cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3 - 50;
      d.style.cssText = `position:absolute;inset:0;background:url("${url}") center/100% 100%;clip-path:polygon(${pts.map(p => p[0] + '% ' + p[1] + '%').join(',')});transform-origin:${cx + 50}% ${cy + 50}%`;
      box.appendChild(d);
      const f = 1.2 + Math.random() * 1.6, n = () => Math.random() - .5;
      d.animate([{ transform: 'none', opacity: 1, offset: 0 }, { transform: 'none', offset: .52, easing: 'cubic-bezier(.1,.6,.4,1)' },
        { transform: `translate(${cx * f}%, ${cy * f + 14}%) rotate(${n() * 320}deg) scale(${.5 + Math.random() * .4})`, opacity: 0, offset: 1 }], { duration: 2900, fill: 'forwards' });
    };
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const a = P[y][x], b = P[y][x + 1], c = P[y + 1][x + 1], d = P[y + 1][x]; if ((x + y) % 2) { piece([a, b, c]); piece([a, c, d]); } else { piece([a, b, d]); piece([b, c, d]); } }
    const cracks = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); cracks.setAttribute('viewBox', '0 0 100 100'); cracks.setAttribute('preserveAspectRatio', 'none'); cracks.setAttribute('class', 'cracks');
    let paths = ''; for (let k = 0; k < 9; k++) { let a = k / 9 * 6.28 + Math.random() * .4, x = 50, y = 48, d = `M${x} ${y}`; for (let i = 0; i < 5; i++) { a += (Math.random() - .5) * 1.1; x += Math.cos(a) * 8.5; y += Math.sin(a) * 8; d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; } paths += `<path d="${d}" pathLength="1" style="animation-delay:${.35 + k * .09}s"/>`; }
    cracks.innerHTML = paths; box.appendChild(cracks);
    setTimeout(() => { if (host.isConnected) done(); }, 2750);
  };
  img.onerror = done; img.src = url;
}
/* ---------------- the caravan ---------------- */
function renderShop() {
  const tab = view.tab || 'outfit', shop = SHOP[tab], cur = (S.look || {})[tab] || '', money = wallet();
  const chip = d => Array.isArray(d) ? `rgb(${hslRGB(...d).map(Math.round)})` : d.h2 !== undefined ? `conic-gradient(${[0, 1, 2, 3, 4, 5, 6].map(k => `rgb(${hslRGB(d.h + (d.h2 - d.h) * (k < 4 ? k / 3 : (6 - k) / 3), .9, .6).map(Math.round)})`)})` : `radial-gradient(circle, #fff, rgb(${hslRGB(d.h, d.s ?? .95, .58).map(Math.round)}) 55%)`;
  const card = (id, name, cost, d) => { const own = !id || S.owned[tab + ':' + id];
    return `<button class="ware ${cur === id ? 'worn' : ''} ${own ? 'own' : cost > money ? 'far' : ''}" data-ware="${id}"><i style="background:${d ? chip(d) : 'repeating-linear-gradient(45deg,#596275 0 6px,#3a4152 6px 12px)'}"></i><b>${name}</b><span>${cur === id ? 'Wearing' : own ? 'Yours' : cost + ' XP'}</span></button>`; };
  app.innerHTML = `<div class="screen shop"><div class="bg" id="bg"></div>
    <div class="shopstage"><img class="wagon" src="${artFile('caravan')}" alt=""><svg viewBox="0 0 520 520">${tokenSVG([395, 450], 2.5, 20)}</svg></div>
    <div class="shoppanel"><div class="shophead"><button class="iconbtn" data-act="back" aria-label="Back">&#8592;</button><div><div class="kicker">The Caravan</div><p id="patter">&ldquo;Nothing here makes you dance better. It only makes them look twice.&rdquo;</p></div><div class="purse"><b>${money}</b><span>XP to spend</span></div></div>
      <div class="tabs">${Object.keys(SHOP).map(k => `<button class="tab ${k === tab ? 'on' : ''}" data-tab="${k}">${SHOP[k].title}</button>`).join('')}</div>
      <div class="wares">${card('', shop.none, 0)}${shop.items.map(x => card(...x)).join('')}</div>
      <div class="buybar"><span id="picked">Choose something to try it on.</span><button class="btn primary" data-act="buy" disabled>Buy</button></div>
      <div class="muted shopnote">Level ${level()} ${rank()}. Buying uses up XP, but your level and rank never go down.</div></div></div>`;
  applyArt($('#bg'), 'bio-bridgewood'); dressToken(); mixAhead(tab);
  const say = t => { $('#patter').textContent = t; };
  let picked = null;
  const buy = app.querySelector('[data-act=buy]'), note = $('#picked');
  const preview = id => { tryOn = Object.assign({}, S.look, { [tab]: id }); dressToken(); };
  const wear = (id, words) => {
    S.look = Object.assign({}, S.look, { [tab]: id }); save(); tryOn = null; renderShop(); $('#patter').textContent = words;
    if (Remote.on) Remote.focus(app.querySelector(`[data-ware="${id}"]`));
  };
  app.querySelectorAll('[data-ware]').forEach(b => {
    const id = b.dataset.ware, it = id && shopItem(tab, id), own = !id || S.owned[tab + ':' + id];
    b.onfocus = b.onmouseenter = () => preview(id);
    b.onclick = () => {
      if (own) return wear(id, '“Suits you.”');
      picked = id; preview(id); app.querySelectorAll('.ware').forEach(x => x.classList.toggle('picked', x === b));
      const short = it[2] - money;
      note.innerHTML = `<b>${it[1]}</b> · ${it[2]} XP`; buy.disabled = short > 0; buy.textContent = short > 0 ? `${short} XP short` : `Buy for ${it[2]} XP`;
      say(short > 0 ? `“${it[1]}! Learn a move or two and come back. I'll hold it for you.”` : `“${it[1]}! A fine eye.”`);
      if (short <= 0 && Remote.on) Remote.focus(buy);
    };
  });
  buy.onclick = () => {
    const it = picked && shopItem(tab, picked); if (!it || it[2] > wallet()) return;
    S.spent = (S.spent || 0) + it[2]; S.owned[tab + ':' + picked] = true;
    wear(picked, `“A pleasure! ${it[1]} is yours.” ${wallet()} XP left.`);
  };
  app.querySelector('.wares').onmouseleave = () => preview(picked || cur);
  app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tryOn = null; view.tab = b.dataset.tab; renderShop(); if (Remote.on) Remote.focus(app.querySelector('.ware.worn') || app.querySelector('.ware')); });
  app.querySelector('[data-act=back]').onclick = () => go('world');
}
/* ---------------- the ending ---------------- */
/* ---------------- the Dream: every move, any time ---------------- */
// Aurex dreams every move ever danced, so here nothing is locked. Filters are remembered while you wander.
const DREAM_KINDS = [['', 'Every kind'], ['Roll', 'Rolls'], ['Spin', 'Spins'], ['Turn', 'Turns'], ['Weave', 'Weaves'], ['Pivot', 'Pivots'], ['Bridge', 'Bridges'], ['Rewind / trap', 'Traps'], ['Transition', 'Transitions']];
let dreamt = { land: '', kind: '', q: '' };
function dreamMoves() {
  const words = dreamt.q.toLowerCase().split(/\s+/).filter(Boolean);
  return MOVES.filter(x => !x.boss && (dreamt.land === '' || (dreamt.land === 'mine' ? isDone(x.key) : x.ci === +dreamt.land)) && (!dreamt.kind || ((x.m.tg || {}).type || []).includes(dreamt.kind))
    && words.every(w => (x.m.t + ' ' + DATA[x.ci].biomes[x.bi].name).toLowerCase().includes(w)));
}
function renderDream() {
  const kinds = DREAM_KINDS.filter(([k]) => !k || MOVES.some(x => !x.boss && ((x.m.tg || {}).type || []).includes(k)));
  app.innerHTML = `<div class="screen shop dreamscreen"><div class="bg" id="bg"></div><div class="frame dreamfx"></div>
    <div class="shoppanel"><div class="shophead"><button class="iconbtn" data-act="back" aria-label="Back">&#8592;</button><div><div class="kicker">Dream</div><p>Aurex dreams every move ever danced. Nothing is locked here. Pick one and dance it.</p></div>
      <button class="btn" data-act="surprise">Surprise me</button><button class="btn primary" data-act="trainall">Train this list</button></div>
      <div class="tabs">${[['', 'All lands'], ...DATA.map((c, i) => [i, c.name]).filter(([i]) => MOVES.some(x => !x.boss && x.ci === i)), ...(learnedMoves().length ? [['mine', 'Moves I know']] : [])].map(([k, t]) => `<button class="tab ${String(k) === String(dreamt.land) ? 'on' : ''}" data-land="${k}">${t}</button>`).join('')}<input id="dq" type="search" placeholder="Search moves" value="${esc(dreamt.q)}"></div>
      <div class="tabs kinds">${kinds.map(([k, t]) => `<button class="tab ${k === dreamt.kind ? 'on' : ''}" data-kind="${k}">${t}</button>`).join('')}</div>
      <div class="dreamlist"></div></div></div>`;
  applyArt($('#bg'), 'bio-aurex-summit' + (S.freed['aurex-summit'] ? '-awake' : '')); FX.canvas(app.querySelector('.dreamfx'), 'aurex-summit', 1);
  const list = app.querySelector('.dreamlist');
  const fill = () => {
    const xs = dreamMoves(); let area = '';
    list.innerHTML = xs.map((x, i) => { const b = DATA[x.ci].biomes[x.bi], head = b.name !== area ? `<h3>${esc(area = b.name)}</h3>` : ''; return `${head}<button class="dreamt ${isDone(x.key) ? 'known' : ''}" data-i="${i}"><b>${esc(x.m.t)}</b>${isDone(x.key) ? `<span>${starStr(starsOf(x.key))}</span>` : ''}</button>`; }).join('') || '<p class="muted">No moves match. Try fewer words.</p>';
    list.querySelectorAll('[data-i]').forEach(b => b.onclick = () => openDream(xs, +b.dataset.i));
  };
  fill();
  app.querySelector('[data-act=back]').onclick = () => go('world');
  app.querySelectorAll('[data-land]').forEach(b => b.onclick = () => { dreamt.land = b.dataset.land; app.querySelectorAll('[data-land]').forEach(x => x.classList.toggle('on', x === b)); list.scrollTop = 0; fill(); });
  app.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => { dreamt.kind = b.dataset.kind; app.querySelectorAll('[data-kind]').forEach(x => x.classList.toggle('on', x === b)); list.scrollTop = 0; fill(); });
  $('#dq').oninput = e => { dreamt.q = e.target.value; fill(); };
  app.querySelector('[data-act=surprise]').onclick = () => { const xs = dreamMoves(); if (xs.length) openDream(xs, Math.floor(Math.random() * xs.length)); };
  app.querySelector('[data-act=trainall]').onclick = () => { unlockAudio(); startTraining(dreamMoves(), 'Dream'); };
}
function openDream(xs, i, tab = 0) {
  const x = xs[i], n = x.m, b = DATA[x.ci].biomes[x.bi], open = biomeUnlocked(x.ci, x.bi), st = starsOf(x.key), vids = [{ label: 'Demo', id: n.v }].concat((n.tut || []).map((t, k) => ({ label: n.tut.length > 1 ? `Full tutorial ${k + 1}` : 'Full tutorial', id: t[0] }))), cur = vids[tab] || vids[0];
  const m = modal(`
    <div class="modal-head"><div class="headtext"><div class="kicker">Dream · ${esc(b.name)} · ${i + 1} of ${xs.length}</div><h2>${esc(n.t)}</h2></div>
      ${vids.length > 1 ? `<div class="tabs">${vids.map((v, k) => `<button class="tab ${k === tab ? 'on' : ''}" data-tab="${k}">${v.label}</button>`).join('')}</div>` : ''}<div class="spacer"></div><button class="iconbtn" data-close aria-label="Close">&#10005;</button></div>
    ${videoHTML(cur.id, n.t)}
    <div class="modal-foot pfoot"><div class="fl"><button class="btn small" data-act="prev" ${i ? '' : 'disabled'}>&#8592; Prev</button><button class="btn small" data-act="next" ${i < xs.length - 1 ? '' : 'disabled'}>Next &#8594;</button></div>
      ${vctlHTML(cur.id)}
      <div class="fr">${open ? `<div class="rate">${[1, 2, 3].map(k => `<button class="btn small star ${st >= k ? 'on' : ''}" data-star="${k}" title="${STAR_LABELS[k]}">${'&#9733;'.repeat(k)} ${STAR_LABELS[k]}</button>`).join('')}</div>` : `<span class="muted">Dance it freely. You can rate it once you reach ${esc(b.name)}.</span>`}</div></div>`, { cls: 'player', onClose: render });
  wireVideo(m.root); touch(x.key); save();
  m.root.querySelectorAll('[data-tab]').forEach(t => t.onclick = () => openDream(xs, i, +t.dataset.tab));
  m.root.querySelector('[data-act=prev]').onclick = () => openDream(xs, i - 1); m.root.querySelector('[data-act=next]').onclick = () => openDream(xs, i + 1);
  m.root.querySelectorAll('[data-star]').forEach(q => q.onclick = () => { const k = +q.dataset.star; setStars(x.key, k); toast(!st ? `+${XP_MOVE + 5 * (k - 1)} XP` : k > st ? `${STAR_LABELS[k]}! +${5 * (k - st)} XP` : 'Rating saved.'); openDream(xs, i, tab); });
}
function renderWake() {
  const known = MOVES.filter(x => !x.boss && isDone(x.key)).length, flow = MOVES.filter(x => !x.boss && starsOf(x.key) === 3).length;
  app.innerHTML = `<div class="screen wake"><div class="bg wakeback" id="bg0"></div><div class="frame"><div class="artlayer" id="bg"></div><div class="artlayer wakeart" id="bg2"></div><div class="wakelight"></div></div>
    <div class="wakecard"><h2>Aurex wakes.</h2><p>The great dragon stirs, and all of Rotara begins to turn again. Aurex leaves you a gift: its own staff.</p>
      <div class="tally"><span><b>${known}</b> moves learned</span><span><b>${flow}</b> in flow</span><span><b>${S.days.length}</b> day${S.days.length === 1 ? '' : 's'} of practice</span></div>
      <button class="btn primary" data-act="ok">Claim the staff</button></div></div>`;
  applyArt($('#bg0'), 'bio-aurex-summit-awake'); applyArt($('#bg'), 'bio-aurex-summit'); applyArt($('#bg2'), 'bio-aurex-summit-awake'); FX.canvas(app.querySelector('.wakelight'), 'wake', 1);
  app.querySelector('[data-act=ok]').onclick = () => { S.staff = 'aurex'; save(); go('staff'); };
}

/* ---------------- SoundCloud: a public profile or playlist, played by SoundCloud's own player and steered from here ---------------- */
const Cloud = (() => {
  let w = null, frame = null, ready = false, want = false, vol = 50, title = '', bad = false, timer = 0;
  // Takes a link, or just a profile name, and returns a plain soundcloud.com address, or '' if it can't be one.
  function clean(v) {
    v = String(v || '').trim().replace(/^@/, '').split(/[?#]/)[0].replace(/\/+$/, ''); if (!v) return '';
    v = v.replace(/^https?:\/\//i, '').replace(/^(www\.|m\.)/i, ''); const short = /^on\.soundcloud\.com\//i.test(v); v = v.replace(/^(on\.)?soundcloud\.com\//i, '');
    return /^[\w-]+(\/[\w-]+){0,4}$/.test(v) ? `https://${short ? 'on.' : ''}soundcloud.com/${v}` : '';
  }
  const note = t => { const n = document.getElementById('scnote'); if (n) n.textContent = t; };
  function fail(why) { clearTimeout(timer); if (bad) return; bad = true; drop(); const n = document.getElementById('scnote'); if (n) n.textContent = why; else toast(why); Music.fallback(); }   // the game's own songs carry on
  function drop() { clearTimeout(timer); if (frame) frame.remove(); frame = w = null; ready = false; title = ''; }
  function reset() { drop(); bad = false; }
  const script = () => window.SC_API || (window.SC_API = new Promise((ok, no) => { const own = document.createElement('script'); own.src = 'https://w.soundcloud.com/player/api.js'; own.onload = () => window.SC && window.SC.Widget ? ok(window.SC.Widget) : no(); own.onerror = () => { window.SC_API = null; own.remove(); no(); }; document.head.append(own); }));
  function open() {
    if (frame) return; const f = frame = document.createElement('iframe'); f.className = 'scplayer'; f.allow = 'autoplay; encrypted-media'; f.tabIndex = -1; f.title = 'SoundCloud player'; f.setAttribute('aria-hidden', 'true');
    f.src = 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(S.sc) + '&auto_play=false&visual=false&show_comments=false&show_teaser=false&hide_related=true&single_active=false'; document.body.append(f);
    timer = setTimeout(() => fail('Couldn\u2019t reach that on SoundCloud. Check the name, and that it\u2019s public.'), 20000);
    script().then(Widget => {
      if (frame !== f) return; w = Widget(f); const E = Widget.Events;
      w.bind(E.READY, () => w.getSounds(list => {
        if (frame !== f) return; if (!list || !list.length) return fail('Nothing public to play there yet.'); clearTimeout(timer); ready = true; w.setVolume(vol); note('Connected.'); if (want) w.play();
        w.bind(E.FINISH, () => w.getCurrentSoundIndex(i => { if (i >= list.length - 1) { w.skip(0); if (want) w.play(); } }));   // round again after the last one
      }));
      w.bind(E.PLAY, () => { if (!want) return w.pause(); w.setVolume(vol); w.getCurrentSound(s => { if (!s || !s.title) return; const t = s.title + (s.user && s.user.username ? ' \u2013 ' + s.user.username : ''); if (t === title) return; title = t; note('Playing from SoundCloud.'); const n = document.getElementById('nowplaying'); if (n) n.textContent = t; else toast('\u266B ' + t + ' \u00B7 SoundCloud'); }); });
      w.bind(E.ERROR, () => { if (!ready) fail('SoundCloud couldn\u2019t open that. Check the name, and that it\u2019s public.'); });
    }).catch(() => { if (frame === f) fail('Couldn\u2019t reach SoundCloud.'); });
  }
  return { clean, reset, on: () => S.mood === 'sc' && !!S.sc && !bad, play() { want = true; open(); if (ready) w.play(); }, pause() { want = false; if (ready) w.pause(); }, next() { if (ready) w.next(); }, volume(v) { vol = Math.round(v * 100); if (ready) w.setVolume(vol); }, get title() { return title; } };
})();

/* ---------------- focus music: seven calm pieces that take turns (made by tools/render_tracks.py) ---------------- */
const Music = (() => {
  // Finished recordings, a few minutes each, shuffled. Playing a file is far lighter than making sound live, so TV sticks stay smooth.
  const SONGS = { snow: 'First Snow', drift: 'Sky Drift', stillwater: 'Still Water', meadow: 'Meadow Waltz', tide: 'Low Tide', lantern: 'Lantern Beat', ember: 'Ember Walk', duskroad: 'Dusk Road', lazytide: 'Lazy River',
    riverrun: 'River Run', spinfire: 'Spinfire', islehop: 'Isle Hop', windborne: 'Windborne', skylineflow: 'Skyline Flow' };
  const MOODS = { calm: ['snow', 'drift', 'stillwater', 'meadow'], groove: ['tide', 'lantern', 'ember', 'duskroad', 'lazytide'], upbeat: ['riverrun', 'spinfire', 'islehop', 'windborne', 'skylineflow'] };   // anything else plays them all
  const picks = () => MOODS[S.mood ?? 'upbeat'] || Object.keys(SONGS);
  const el = new Audio(); el.preload = 'auto';
  let queue = [], song = null;
  const SCENES = { title: 'Rotara Turns', prologue: 'The Stillness', voyage: 'Setting Out', awakening: 'Aurex Wakes', caravan: 'The Caravan' };   // the title theme loops; the prologue is scored to the story slides
  let scene = null;
  const outside = () => !scene && Cloud.on();   // SoundCloud takes over, except where a scene has its own score
  function go(fadeIn) { Cloud.volume(level()); if (outside()) { clearInterval(fade); el.pause(); song = 'sc'; Cloud.play(); return Promise.resolve(); } Cloud.pause(); load(); return el.play().then(() => ramp(level(), fadeIn)); }
  function load() {
    if (scene) { song = scene; el.src = `audio/${scene}.mp3`; return; }
    // go through every song once before any repeats
    if (!queue.length) { queue = picks().slice(); for (let i = queue.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [queue[i], queue[j]] = [queue[j], queue[i]]; } if (queue[0] === song) queue.push(queue.shift()); }
    song = queue.shift(); el.src = `audio/${song}.mp3`;
    const n = document.getElementById('nowplaying'); if (n) n.textContent = SONGS[song];
  }
  let misses = 0;
  el.addEventListener('playing', () => { misses = 0; });
  el.addEventListener('ended', () => { if (scene === 'prologue') return; load(); if (playing) el.play().catch(() => {}); });
  el.addEventListener('error', () => { if (song && ++misses < 7) { scene = null; load(); if (playing) el.play().catch(() => {}); } });
  let playing = false, fade = null;
  const level = () => Math.min(1, 0.9 * (S.musicVol ?? 0.5));
  function ramp(to, ms, done) {
    clearInterval(fade); const from = el.volume, t0 = performance.now();
    fade = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); el.volume = from + (to - from) * k; if (k >= 1) { clearInterval(fade); done && done(); } }, 50);
  }
  // Swap to the music that belongs to this screen, fading between them.
  function setScene(s) { if (s === scene) return; scene = s; if (playing) next(); else song = null; }
  function seek(t) { if (!playing || scene !== 'prologue' || song !== 'prologue') return; ramp(0, 180, () => { try { el.currentTime = t; } catch (e) { /* not loaded yet */ } if (el.paused) el.play().catch(() => {}); ramp(level(), 350); }); }
  function setMood(m) { S.mood = m; save(); queue = []; if (scene || !outside() && picks().includes(song)) return; if (song === 'sc') song = null; if (playing) { if (song === null && outside()) go(0); else next(); } else song = null; }
  function next() {
    if (!playing) { if (!outside()) load(); return; } if (outside() && song === 'sc') return Cloud.next();
    if (song === 'sc' || el.paused) return void go(800).catch(() => {}); ramp(0, 500, () => { if (playing) go(800).catch(() => {}); });
  }
  function fallback() { if (playing && song === 'sc') { song = null; go(800).catch(() => {}); } }
  function start() { if (playing) return; playing = true; if (outside()) return void go(0); if (!song || song === 'sc') load(); el.volume = 0; el.play().then(() => ramp(level(), 2500)).catch(() => { playing = false; }); }
  function stop() { if (!playing) return; playing = false; Cloud.pause(); ramp(0, 600, () => { if (!playing) el.pause(); }); }
  function setVolume() { if (playing) { clearInterval(fade); el.volume = level(); Cloud.volume(level()); } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { el.pause(); if (song === 'sc') Cloud.pause(); } else if (playing) { if (song === 'sc') Cloud.play(); else el.play().catch(() => {}); } });
  return { start, stop, setVolume, setMood, next, seek, setScene, fallback, get title() { return song === 'sc' ? Cloud.title : SONGS[song] || SCENES[song] || ''; }, get playing() { return playing; } };
})();
// Browsers only allow sound after a click or key press, so start on the first one.
// The TV app allows it right away, so also try by itself, and keep listening until it really plays.
const KICKS = ['pointerdown', 'keydown'];
const kickMusic = () => { if (Music.playing) return KICKS.forEach(k => document.removeEventListener(k, kickMusic, true)); if (S.music) Music.start(); };
KICKS.forEach(k => document.addEventListener(k, kickMusic, true));
function toggleMusic() { S.music = !S.music; save(); if (S.music) Music.start(); else Music.stop(); render(); }

/* ---------------- TV remote / keyboard navigation ----------------
   Mouse and touch work as before. The first arrow-key press turns on remote mode:
   arrows move a highlight between buttons and map nodes, OK/Enter presses it, Back goes back. */
const Remote = (() => {
  let on = false;
  const scope = () => modalRoot.querySelector('.modal') || app;
  const SEL = 'button:not([disabled]), a[href], input, [tabindex]:not([tabindex="-1"])';
  const visible = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(el).visibility !== 'hidden'; };
  const items = () => [...scope().querySelectorAll(SEL)].filter(visible);
  const center = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function press(el) {
    if (!el) return;
    if (typeof el.click === 'function' && !(el instanceof SVGElement)) el.click();
    else el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }
  function focus(el) {
    if (!el) return;
    document.querySelectorAll('.kbfocus').forEach(x => x.classList.remove('kbfocus'));
    el.classList.add('kbfocus');
    el.focus({ preventScroll: false });
  }
  function defaultTarget() {
    const sc = scope(), q = s => [...sc.querySelectorAll(s)].filter(visible)[0];
    return q('[data-act=nextslide]') || q('.speech [data-act=next]') || q('[data-star]:not(.on)') || q('[data-act=clear]') || q('[data-v=pause]') || q('[data-act=learn]')
      || q('[data-act=nextarea]') || q('.node.pulse-target') || q('.spot.here') || q('.node:not(.locked)') || q('.spot:not(.locked)')
      || q('.ware.worn') || q('.card.selected') || q('.btn.primary') || items()[0];
  }
  function ensure() {
    if (!on) return;
    const a = document.activeElement;
    if (a && a !== document.body && scope().contains(a) && visible(a)) { a.classList.add('kbfocus'); return; }
    focus(defaultTarget());
  }
  function move(dir) {
    const all = items(); if (!all.length) return;
    const cur = document.activeElement;
    if (!cur || !all.includes(cur)) return focus(defaultTarget());
    if (dir === 'down' && cur.matches('.select-screen .card')) return focus(app.querySelector('.select-footer .btn.primary'));   // down always leads onward
    const [cx, cy] = center(cur), cr = cur.getBoundingClientRect(); let best = null, bestScore = Infinity;
    for (const el of all) {
      if (el === cur) continue;
      const [x, y] = center(el), dx = x - cx, dy = y - cy;
      const main = { left: -dx, right: dx, up: -dy, down: dy }[dir], side = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
      if (main <= 4) continue;
      // Left and right stay in the same row of buttons whenever that row has somewhere to go.
      const er = el.getBoundingClientRect(), offRow = (dir === 'left' || dir === 'right') && !(cur instanceof SVGElement) && (er.top >= cr.bottom - 4 || er.bottom <= cr.top + 4);
      const score = main + side * 2.2 + (offRow ? 5000 : 0);
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (best) focus(best);
  }
  function back() {
    const sc = scope();
    const close = modalRoot.querySelector('[data-close]');
    if (close) return press(close);
    if (modalRoot.innerHTML) { modalRoot.innerHTML = ''; document.documentElement.classList.remove('video-on'); return render(); }
    const b = sc.querySelector('[data-act=back]') || sc.querySelector('[data-act=skip]') || sc.querySelector('[data-t=end]');
    if (b) press(b);
  }
  // Remotes report the D-pad in several ways: modern key names, older names, or only key codes (Android D-pad codes 19-23).
  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Up: 'up', Down: 'down', Left: 'left', Right: 'right' };
  const CODES = { 38: 'up', 40: 'down', 37: 'left', 39: 'right', 19: 'up', 20: 'down', 21: 'left', 22: 'right' };
  let lastKey = '';
  document.addEventListener('keydown', e => {
    lastKey = `${e.key || '?'} (code ${e.keyCode})`;
    const lk = document.getElementById('lastkey'); if (lk) lk.textContent = lastKey;
    const dir = KEYS[e.key] || CODES[e.keyCode];
    const a = document.activeElement, typing = a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && a.type === 'text'));
    const isBack = e.key === 'GoBack' || e.key === 'BrowserBack' || e.keyCode === 4 || e.keyCode === 10009 || (e.key === 'Backspace' && !typing);
    if (dir) {
      if (!on) { on = true; document.documentElement.classList.add('kb'); }
      if (typing && (dir === 'left' || dir === 'right')) return;
      if (a && a.type === 'range' && (dir === 'left' || dir === 'right')) return;
      if (view.screen === 'train' && !modalRoot.innerHTML && (dir === 'left' || dir === 'right')) return;  // training uses left/right for prev/next
      e.preventDefault(); e.stopPropagation();
      if (view.screen === 'intro' && !modalRoot.innerHTML && (dir === 'left' || dir === 'right')) { if (dir === 'left') renderIntro.back(); else press(app.querySelector('[data-act=nextslide]')); return; }   // right and left turn the pages
      if (!document.activeElement || document.activeElement === document.body || !scope().contains(document.activeElement)) return focus(defaultTarget());
      return move(dir);
    }
    if (e.key === 'MediaTrackNext' || e.keyCode === 176 || e.keyCode === 87 && e.key !== 'w' && e.key !== 'W') { e.preventDefault(); return Music.next(); }
    if (isBack) { e.preventDefault(); return back(); }
    if (!on && view.screen === 'intro' && !modalRoot.innerHTML && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return press(app.querySelector('[data-act=nextslide]')); }
    if ((e.key === 'Enter' || e.key === 'Select' || e.key === 'Accept' || e.keyCode === 13 || e.keyCode === 23 || e.keyCode === 66) && on) {
      const t = document.activeElement;
      if (t && t !== document.body && !(t.tagName === 'INPUT' && t.type === 'text')) { e.preventDefault(); e.stopPropagation(); press(t); }
    }
  }, true);
  // Any mouse or touch use hides the highlight again.
  document.addEventListener('pointerdown', () => { if (on) { on = false; document.documentElement.classList.remove('kb'); document.querySelectorAll('.kbfocus').forEach(x => x.classList.remove('kbfocus')); } }, true);
  // After every screen change or popup, put the highlight somewhere sensible.
  const mo = new MutationObserver(() => requestAnimationFrame(ensure));
  mo.observe(app, { childList: true }); mo.observe(modalRoot, { childList: true }); mo.observe(document.body, { childList: true });
  // Android TV browsers send the remote's Back button as "browser back": catch it so it doesn't leave the game.
  try {
    history.pushState({ g: 1 }, '');
    addEventListener('popstate', () => { history.pushState({ g: 1 }, ''); back(); });
  } catch (e) { /* not available */ }
  // The game opens with the highlight already showing, so the first press of OK does something. A click or touch hides it again.
  function wake() { on = true; document.documentElement.classList.add('kb'); focus(defaultTarget()); }
  return { wake, focus, get on() { return on; }, get lastKey() { return lastKey; } };
})();

let lastPortrait = portrait();
window.addEventListener('resize', () => { if (portrait() !== lastPortrait) { lastPortrait = portrait(); if (!modalRoot.innerHTML) render(); } });
// Start: wait (briefly) for the title and selection art so nothing flashes, then fetch the rest in the background.
(function boot() {
  const keyed = c => /^(char|staff|boss)-/.test(c) || c === 'travel-boat';
  const all = typeof ASSET_FILES !== 'undefined' ? Object.keys(ASSET_FILES) : [];
  const rank = c => c === 'title-art' ? 0 : /^(char|staff)-/.test(c) ? 1 : /^(intro-|cursor-)/.test(c) ? 2 : /^map-/.test(c) ? 3 : 4;
  const order = all.sort((a, b) => rank(a) - rank(b)).map(c => [c, keyed(c)]);
  const first = order.filter(([c]) => rank(c) <= 1);
  if (S.char) loadLook('char-' + S.char); if (S.staff) loadLook('staff-' + S.staff);
  app.innerHTML = '<div class="screen boot"><div class="boot-msg">Loading&hellip;</div></div>';
  let started = false;
  const start = () => { if (started) return; started = true; knownLevel = level(); render(); if (S.music) Music.start(); prefetchArt(order); };
  Promise.all(first.map(([c, k]) => loadArt(c, k))).then(start);
  setTimeout(start, 6000);
})();
})();
