/* Living scenery. Everything here follows one rule from the story: the Stillness stops motion, and
   learning moves brings it back. level 0 = frozen, 1 = fully moving. Coordinates are in the 1600x900 map space. */
window.FX = (() => {
  const mill = (x, y, r, art = 'fx-sails') => ({ art, x: x / 1.5, y: y / 1.5, r: r / 1.5, secs: 9 + r / 25, off: (x * 7) % 90 });
  const SCENES = {
    'title': { parts: [['motes', 34, '#ffe9b0']] },
    'windmill-meadows': { sprites: [mill(906, 299, 150), mill(557, 297, 58), mill(679, 324, 42), mill(1137, 352, 56), mill(1985, 283, 106)], parts: [['pollen', 26, '#fffbe0']] },
    'twin-falls': { falls: [[286, 128, 426, 465, 9], [522, 128, 632, 400, 7]], parts: [['pollen', 14, '#f4ffd8']] },
    'mirror-lake': { sprites: [{ sheet: 'fx-wheel', cols: 6, rows: 4, secs: 2.4, box: [1226.7, 560, 180, 160] }], parts: [['pollen', 18, '#ffffff'], ['glint', 16, '#ffffff', [600, 420, 1230, 560]]] },
    'bridgewood': { parts: [['leaves', 20, '#b9d36a'], ['fireflies', 14, '#ffe98a']] },
    'lighthouse-point': { beam: [481, 145], parts: [['glint', 22, '#ffe2b0', [0, 260, 420, 600]]] },
    'tidepools': { parts: [['glint', 24, '#fff0dc', [780, 260, 1600, 420]], ['pollen', 10, '#ffe0c8']] },
    'whirlpool-bay': { sprites: [{ art: 'fx-whirl', x: 382, y: 239, r: 293, squash: 100 / 440, secs: 26, off: 0 }], parts: [['rain', 34, '#cfe6f5']] },
    'backwater-mangroves': { parts: [['fireflies', 26, '#fff0a0'], ['pollen', 10, '#ffffff']] },
    'weavers-jungle': { parts: [['leaves', 22, '#a8cf62'], ['motes', 16, '#fff4b8']] },
    'coral-deep': { parts: [['bubbles', 30, '#d8fbff', [0, 580, 1600, 900]], ['glint', 14, '#ffffff', [0, 300, 1600, 380]]] },
    'corkscrew-caves': { parts: [['motes', 30, '#8fe9ff']] },
    'pivot-isles': { parts: [['glint', 34, '#ffe0a8', [0, 380, 1600, 860]], ['fireflies', 10, '#ffd27a']] },
    'propeller-cliffs': { sprites: [mill(969, 351, 156, 'fx-sails-2'), mill(454, 409, 74, 'fx-sails-2'), mill(1411, 474, 58, 'fx-sails-2')], parts: [['pollen', 18, '#ffffff']] },
    'glacier-looms': { mist: [[500, 120, 0.5, 52], [640, 160, 0.4, 74]], parts: [['snow', 60, '#ffffff']] },
    'fountain-gorge': { falls: [[538, 0, 590, 370, 4], [1066, 230, 1130, 600, 6], [215, 420, 370, 860, 8]], parts: [['snow', 34, '#ffffff']] },
    'shifting-peaks': { falls: [[470, 380, 640, 560, 7], [990, 350, 1100, 520, 6]], parts: [['snow', 60, '#ffffff']] },
    'cyclone-plateau': { mist: [[430, 90, 0.35, 46], [480, 130, 0.3, 64]], parts: [['cyclone', 90, '#f4ecff'], ['snow', 24, '#ffffff']] },
    'stairs-of-the-sky': { mist: [[560, 180, 0.35, 80]], parts: [['motes', 22, '#fff2cf'], ['leaves', 8, '#d9c26a']] },
    'matrix-gate': { parts: [['snow', 26, '#e8fff6'], ['motes', 26, '#9dffd8']] },
    'aurex-summit': { parts: [['motes', 46, '#e6c8ff'], ['motes', 16, '#ffe08a']] },
    'travel-1-arrive': { parts: [['glint', 24, '#fff2d0', [0, 300, 1600, 380]], ['bubbles', 18, '#d8fbff', [0, 600, 1600, 900]]] },
    'travel-2-arrive': { parts: [['snow', 90, '#ffffff']] },
    'travel-3-leave': { parts: [['snow', 26, '#e8fff6'], ['motes', 40, '#ffe9a0']] },
    'travel-3-arrive': { parts: [['rise', 60, '#ffeeb0'], ['motes', 20, '#e6c8ff']] },
    'wake': { parts: [['rise', 70, '#ffe08a'], ['motes', 40, '#fff2c8']] },
  };
  const lite = () => document.documentElement.classList.contains('lite');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const R = Math.random; let slow = false;   // set when a device can't keep up: particles then stay off
  function spawn(kind, box) {
    const [x0, y0, x1, y1] = box || [0, 0, 1600, 900];
    return { kind, box: [x0, y0, x1, y1], x: x0 + R() * (x1 - x0), y: y0 + R() * (y1 - y0), s: 0.5 + R(), ph: R() * 6.28, a: R() * 6.28, r: 60 + R() * 420, h: R() };
  }
  // Moves one particle by dt seconds and draws it. "live" fades them from grey and hanging still to bright.
  function draw(g, p, color, dt, t, live) {
    const wrap = (dx, dy) => {
      const [x0, y0, x1, y1] = p.box, w = x1 - x0, h = y1 - y0;
      p.x = x0 + ((p.x + dx - x0) % w + w) % w; p.y = y0 + ((p.y + dy - y0) % h + h) % h;
    };
    const dot = (x, y, r, a) => { g.globalAlpha = a * (0.4 + 0.6 * live); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); };
    g.fillStyle = g.strokeStyle = live > 0.02 ? color : '#c9cdd6';
    const s = p.s, w = Math.sin(t * 0.8 * s + p.ph);
    switch (p.kind) {
      case 'pollen': wrap((14 + 10 * s) * dt, w * 8 * dt); dot(p.x, p.y, 1.4 + 1.4 * s, 0.7); break;
      case 'motes': wrap(w * 10 * dt, -(6 + 8 * s) * dt); { const a = 0.35 + 0.45 * Math.sin(t * 1.1 + p.ph) ** 2; dot(p.x, p.y, 5 * s, a * 0.22); dot(p.x, p.y, 1.6 * s, a); } break;
      case 'rise': wrap(w * 16 * dt, -(60 + 90 * s) * dt); dot(p.x, p.y, 5 * s, 0.18); dot(p.x, p.y, 1.8 * s, 0.85); break;
      case 'fireflies': wrap(Math.cos(t * 0.5 + p.ph) * 22 * dt, w * 18 * dt); { const a = Math.max(0, Math.sin(t * 1.3 * s + p.ph)); dot(p.x, p.y, 9, a * 0.22); dot(p.x, p.y, 2.4, a); } break;
      case 'snow': wrap((w * 18 + 14) * dt, (24 + 34 * s) * dt); dot(p.x, p.y, 1.2 + 1.9 * s, 0.8); break;
      case 'rain': wrap(-90 * dt, 520 * s * dt); g.globalAlpha = 0.28; g.lineWidth = 1.3; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + 4, p.y - 20 * s); g.stroke(); break;
      case 'bubbles': wrap(w * 10 * dt, -(22 + 30 * s) * dt); g.globalAlpha = 0.55; g.lineWidth = 1.2; g.beginPath(); g.arc(p.x, p.y, 2 + 3.4 * s, 0, 6.283); g.stroke(); break;
      case 'glint': { const a = Math.max(0, Math.sin(t * 1.5 * s + p.ph)); g.globalAlpha = a * 0.75 * live; g.beginPath(); g.ellipse(p.x, p.y, 9 * s + 3, 1.3, 0, 0, 6.283); g.fill(); if (a < 0.02 && live > 0) { const q = spawn('glint', p.box); p.x = q.x; p.y = q.y; } } break;
      case 'leaves': wrap((20 + 16 * s) * dt + w * 14 * dt, (18 + 20 * s) * dt); g.save(); g.translate(p.x, p.y); g.rotate(p.a + t * 0.9 * s); g.scale(1, 0.35 + 0.5 * Math.abs(w)); g.globalAlpha = 0.8; g.beginPath(); g.ellipse(0, 0, 6 * s + 2, 3 * s + 1, 0, 0, 6.283); g.fill(); g.restore(); break;
      case 'cyclone': { const y = 60 + p.h * 340, rr = (1 - p.h) ** 1.6 * 430 + 60, th = p.a + t * (0.5 + 1.1 * p.h); const back = Math.sin(th) < 0; dot(948 + Math.cos(th) * rr * (0.7 + 0.3 * s), y + Math.sin(th) * rr * 0.2, 1 + 1.6 * s, back ? 0.25 : 0.8); } break;
    }
  }
  function canvas(host, id, level) {
    const def = SCENES[id]; if (!def || calm.matches || slow) return;
    const few = lite() ? 0.45 : 1, gap = lite() ? 48 : 30;   // TV sticks get fewer particles, drawn less often
    const c = document.createElement('canvas'); c.className = 'fxcanvas'; host.appendChild(c);
    const g = c.getContext('2d'); let W = 0;
    const size = () => { const r = host.getBoundingClientRect(); W = r.width; c.width = Math.max(1, Math.round(r.width)); c.height = Math.max(1, Math.round(r.height)); };
    size();
    const ps = []; (def.parts || []).forEach(([k, n, col, box]) => { for (let i = 0; i < n * few; i++) ps.push([spawn(k, box), col]); });
    const drops = []; (def.falls || []).forEach(f => { for (let i = 0; i < f[4] * 5; i++) drops.push({ f, u: R(), v: R(), s: 0.7 + R() * 0.6 }); });
    let avg = gap, seen = 0, last = 0, clock = R() * 20, shown = level;
    const st = { level };
    const frame = now => {
      if (!c.isConnected) return;
      requestAnimationFrame(frame);
      if (now - last < gap || document.hidden || document.documentElement.classList.contains('video-on')) return;
      if (last && now - last < 1000) { avg += (now - last - avg) * 0.05; if (++seen > 60 && avg > gap + 60) { slow = true; return c.remove(); } }
      const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
      if (Math.abs(host.clientWidth - W) > 1) size();
      shown += (st.level - shown) * Math.min(1, dt * 1.2);
      const mv = shown < 0.01 ? 0 : 0.25 + 0.75 * shown; clock += dt * mv;
      const cover = Math.max(c.width / 1600, c.height / 900);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
      g.setTransform(cover, 0, 0, cover, (c.width - 1600 * cover) / 2, (c.height - 900 * cover) / 2);
      if (def.beam && shown > 0.05) beam(g, def.beam, clock, shown);
      g.lineCap = 'round'; g.strokeStyle = '#fff';
      for (const d of drops) {   // falling water: soft streaks that speed up as they drop
        const [x0, y0, x1, y1] = d.f, w = (x1 - x0) * 0.55, len = 26 * d.s;
        d.v += dt * mv * (0.35 + d.v * 0.9) * d.s * 300 / (y1 - y0) * 1.4; if (d.v > 1) { d.v = 0; d.u = R(); }
        const x = x0 + d.u * w + d.v * (x1 - x0 - w), y = y0 + d.v * (y1 - y0);
        g.globalAlpha = 0.5 * Math.sin(Math.PI * Math.min(1, d.v + 0.08)) * (0.25 + 0.75 * shown); g.lineWidth = 2.6 * d.s;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x1 - x0 - w) / (y1 - y0) * len, y + len); g.stroke();
      }
      for (const [p, col] of ps) draw(g, p, col, dt * mv, clock, shown);
      g.globalAlpha = 1;
    };
    requestAnimationFrame(frame);
    return st;
  }
  function beam(g, [x, y], t, live) {
    for (const o of [0, Math.PI]) {
      const th = t * 0.7 + o, dx = Math.cos(th), face = 0.5 + 0.5 * Math.sin(th), L = 1150 * dx, sp = 34 + 120 * face;
      const gr = g.createLinearGradient(x, y, x + (L || 1), y);
      gr.addColorStop(0, `rgba(255,236,170,${0.55 * live})`); gr.addColorStop(1, 'rgba(255,236,170,0)');
      g.globalAlpha = 0.35 + 0.65 * face; g.fillStyle = gr;
      g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x + L, y - sp); g.lineTo(x + L, y + sp * 0.8); g.lineTo(x, y + 4); g.fill();
    }
    g.globalAlpha = 1;
  }
  // A thing turning in depth (the waterwheel): pre-drawn frames shown in turn, which costs a TV stick almost nothing.
  function flipbook(host, s, level, filter) {
    const c = document.createElement('canvas'), im = new Image(), [x, y, bw, bh] = s.box, total = s.cols * s.rows; let at = 0, last = 0, shown = -1;
    c.className = 'sprite'; c.style.cssText = `left:${x / 16}%;top:${y / 9}%;width:${bw / 16}%;height:${bh / 9}%;filter:${filter}`; host.appendChild(c);
    im.onload = () => {
      const fw = c.width = im.naturalWidth / s.cols, fh = c.height = im.naturalHeight / s.rows, g = c.getContext('2d');
      const show = f => { shown = f; g.clearRect(0, 0, fw, fh); g.drawImage(im, (f % s.cols) * fw, Math.floor(f / s.cols) * fh, fw, fh, 0, 0, fw, fh); };
      show(0); if (level < 0.01 || calm.matches) return;
      const speed = total / s.secs * (0.3 + 0.7 * level);
      const step = now => {
        if (!c.isConnected) return; requestAnimationFrame(step);
        if (document.hidden || document.documentElement.classList.contains('video-on')) { last = 0; return; }
        if (last) at = (at + Math.min(0.2, (now - last) / 1000) * speed) % total; last = now;
        const f = Math.floor(at); if (f !== shown) show(f);
      };
      requestAnimationFrame(step);
    };
    im.src = `assets/${s.sheet}.${ASSET_FILES[s.sheet]}`;
  }
  // Cut-out pieces of the painting (windmill sails, whirlpools). Plain images, so even a TV stick turns them smoothly.
  function sprites(host, id, level, filter, src) {
    (SCENES[id]?.mist || []).forEach(([y, h, op, secs], i) => {   // low drifting snow-mist
      const m = document.createElement('div'); m.className = 'mist'; m.style.cssText = `top:${y / 9}%;height:${h / 9}%;opacity:${op};animation-duration:${secs}s;animation-delay:-${i * 23 + 9}s;${level < 0.01 ? 'animation-play-state:paused' : ''}`; host.appendChild(m);
    });
    (SCENES[id]?.sprites || []).forEach(s => {
      const w = document.createElement('div'), im = document.createElement('img');
      w.className = 'sprite'; w.style.cssText = `left:${(s.x - s.r) / 16}%;top:${(s.y - s.r) / 9}%;width:${s.r / 8}%;height:${s.r / 4.5}%;transform:scaleY(${s.squash || 1});filter:${filter}`;
if (s.sheet) return flipbook(host, s, level, filter);
      im.alt = ''; im.src = src(s.art); im.style.animationDuration = `${s.secs / (0.3 + 0.7 * level)}s`; im.style.animationDelay = `-${s.off / 10}s`;
      if (level < 0.01) im.style.animationName = 'none';
      w.appendChild(im); host.appendChild(w);
    });
  }
  return { canvas, sprites, has: id => !!SCENES[id] };
})();
