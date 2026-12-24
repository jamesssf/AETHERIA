/* Living scenery. Everything here follows one rule from the story: the Stillness stops motion, and
   learning moves brings it back. level 0 = frozen, 1 = fully moving. Coordinates are in the 1600x900 map space. */
window.FX = (() => {
  const mill = (x, y, r, art = 'fx-sails') => ({ art, x: x / 1.5, y: y / 1.5, r: r / 1.5, secs: 9 + r / 25, off: (x * 7) % 90 });
  // Pieces cut from the paintings that travel and fade (tools/moving_pieces.py). Pixels of the 2400x1350 art; "at" staggers them.
  const cloud = (art, w, h, x0, x1, y, secs, at, op = 1) => ({ art, kind: 'cloud', w, h, x: x0, y, dx: x1 - x0, dy: 0, secs, at, op });
  const wave = (art, w, h, x0, y0, x1, y1, secs, at) => ({ art, kind: 'wave', w, h, x: x0, y: y0, dx: x1 - x0, dy: y1 - y0, secs, at, op: 0.95 });
  const swing = (n, x, y, w, h, secs, at) => ({ art: 'fx-swing' + n, kind: 'swing', x, y, w, h, secs, at });
  // things lifted out whole; px, py = where they are held (percent), dx/dy = how far they roam (pixels)
  const thing = (kind, art, x, y, w, h, px, py, secs, at, dx = 0, dy = 0) => ({ kind, art: 'fx-' + art, x, y, w, h, px, py, secs, at, dx, dy });
  const SCENES = {
    'title': { parts: [['motes', 34, '#ffe9b0']] },
    'windmill-meadows': { sprites: [mill(906, 299, 150), mill(557, 297, 58), mill(679, 324, 42), mill(1137, 352, 56), mill(1985, 283, 106)], parts: [['pollen', 26, '#fffbe0']] },
    'twin-falls': { falls: [[286, 128, 426, 465, 9], [522, 128, 632, 400, 7]], parts: [['pollen', 14, '#f4ffd8']] },
    'mirror-lake': { sprites: [{ sheet: 'fx-wheel', cols: 6, rows: 4, secs: 2.4, box: [1226.7, 560, 180, 160] }], parts: [['pollen', 18, '#ffffff'], ['glint', 16, '#ffffff', [600, 420, 1230, 560]]] },
    'bridgewood': { parts: [['leaves', 20, '#b9d36a'], ['fireflies', 14, '#ffe98a']] },
    'lighthouse-point': { drift: [
      cloud('fx-tc3', 620, 200, 900, 2050, 60, 88, 0.05, 0.5), cloud('fx-tc2', 283, 150, 1000, 1900, 120, 70, 0.5, 0.5),
      wave('fx-lw1', 300, 90, -150, 520, 130, 574, 7.5, 0), wave('fx-lw2', 260, 65, -40, 425, 190, 462, 9, 0.45), wave('fx-lw2', 240, 60, 230, 440, 400, 476, 8, 0.8), wave('fx-lw3', 370, 112, -230, 645, 40, 704, 8, 0.3),
      wave('fx-lw1', 320, 96, -40, 742, 220, 796, 7, 0.6), wave('fx-lw4', 250, 40, 350, 735, 500, 768, 6.5, 0.15), wave('fx-lw5', 260, 85, 1110, 380, 1190, 400, 8.5, 0.35),
      { art: 'fx-spray1', kind: 'spray', x: 370, y: 535, w: 100, h: 125, secs: 5.2, at: 0.1 }, { art: 'fx-spray2', kind: 'spray', x: 465, y: 645, w: 140, h: 125, secs: 6.1, at: 0.55 }], beam: [481, 145], parts: [['glint', 12, '#ffe2b0', [0, 250, 330, 370]]] },
    'tidepools': { drift: [
      cloud('fx-tc1', 370, 210, -120, 1150, 58, 84, 0.42), cloud('fx-tc3', 650, 200, 900, 2150, 118, 90, 0.62), cloud('fx-tc2', 283, 150, 700, 1900, 100, 76, 0.12), cloud('fx-tc2', 380, 200, 1500, 2420, 76, 68, 0.5), cloud('fx-tc1', 330, 187, 1150, 2200, 110, 80, 0.9),
      wave('fx-tw1', 310, 100, 1960, 405, 2070, 424, 9, 0), wave('fx-tw2', 400, 70, 1440, 388, 1570, 404, 10, 0.4), wave('fx-tw3', 330, 70, 880, 380, 990, 398, 8, 0.7), wave('fx-tw1', 310, 100, 1760, 455, 1850, 470, 8.5, 0.55)], parts: [['glint', 24, '#fff0dc', [780, 260, 1600, 420]], ['pollen', 10, '#ffe0c8']] },
    'whirlpool-bay': { sprites: [{ art: 'fx-whirl', x: 382, y: 239, r: 293, squash: 100 / 440, secs: 26, off: 0 }], parts: [['rain', 34, '#cfe6f5']] },
    'backwater-mangroves': { parts: [['pads', 11, '#eafff2', null, [[350, 784, 23], [373, 802, 17], [413, 814, 17], [430, 796, 13], [230, 811, 28], [160, 815, 27], [100, 816, 25], [167, 839, 33], [219, 860, 30], [283, 830, 27], [127, 791, 12], [323, 859, 16], [353, 847, 13], [407, 743, 11]]], ['fireflies', 26, '#fff0a0'], ['pollen', 10, '#ffffff']] },
    'weavers-jungle': { drift: [thing('parrot', 'parrot1', 1363, 138, 84, 87, 54, 87, 7.5, 0), thing('parrot', 'parrot2', 1421, 99, 86, 99, 66, 94, 9.2, 0.55)], parts: [['leaves', 22, '#a8cf62'], ['motes', 16, '#fff4b8']] },
    'coral-deep': { drift: [thing('fish', 'fish1', 69, 976, 62, 38, 50, 50, 24, 0.1, 330, 26),
      thing('fish', 'fish2', 171, 963, 77, 82, 50, 50, 34, 0.55, 210, -30),
      thing('fish', 'fish3', 457, 1044, 90, 58, 50, 50, 21, 0.3, 420, 24),
      thing('fish', 'fish4', 587, 1076, 81, 47, 50, 50, 27, 0.75, 360, -34),
      thing('fish', 'fish5', 2010, 924, 74, 44, 50, 50, 23, 0.2, -330, 34),
      thing('fish', 'fish6', 2072, 974, 72, 37, 50, 50, 26, 0.6, -420, 30),
      thing('fish', 'fish7', 2160, 958, 74, 42, 50, 50, 30, 0.85, -300, 26),
      thing('fish', 'fish8', 1902, 1020, 61, 44, 50, 50, 33, 0.35, -260, -26),
      thing('fish', 'fish9', 1817, 1036, 60, 39, 50, 50, 28, 0.05, -240, 30)], parts: [['bubbles', 30, '#d8fbff', [0, 580, 1600, 900]], ['glint', 14, '#ffffff', [0, 300, 1600, 380]]] },
    'corkscrew-caves': { parts: [['motes', 30, '#8fe9ff']] },
    'pivot-isles': { drift: [
      cloud('fx-pc1', 470, 90, 640, 1100, 322, 46, 0.2, 0.95), cloud('fx-pc2', 330, 150, 1650, 2020, 245, 52, 0.6, 0.95), cloud('fx-pc3', 390, 70, 120, 620, 265, 50, 0.45, 0.95), cloud('fx-pc4', 350, 100, 600, 1240, 85, 58, 0.75, 0.95), cloud('fx-pc3', 390, 70, 1250, 1750, 160, 56, 0.05, 0.9),
      swing(1, 1036, 558, 56, 106, 2.7, 0), swing(2, 1894, 622, 73, 126, 3.1, 0.4), swing(3, 463, 560, 36, 60, 2.3, 0.7), swing(4, 1494, 568, 37, 65, 2.4, 0.2)],
      parts: [['birds', 7, '#5b2f3a', [0, 90, 1600, 260]], ['rings', 5, '#ffe9c4', [600, 510, 1010, 640]], ['rings', 5, '#ffe9c4', [470, 700, 780, 880]], ['rings', 3, '#ffe9c4', [150, 480, 400, 540]], ['glint', 34, '#ffe0a8', [760, 392, 1000, 432]], ['fireflies', 10, '#ffd27a']] },
    'propeller-cliffs': { drift: [thing('kite', 'kite1', 616, 113, 183, 150, 92, 50, 4.6, 0.1, 9, 6),
      thing('kite', 'kite2', 535, 303, 82, 60, 49, 70, 3.6, 0.6, 5, 4),
      thing('kite', 'kite3', 610, 291, 128, 87, 70, 56, 4.1, 0.3, 7, 6),
      thing('kite', 'kite4', 1199, 97, 198, 121, 69, 44, 5.2, 0.8, 12, 8),
      thing('kite', 'kite5', 1365, 141, 277, 169, 65, 56, 5.8, 0.45, 11, 9),
      thing('kite', 'kite6', 1221, 342, 115, 118, 17, 24, 3.4, 0.2, 5, 4),
      thing('kite', 'kite7', 1621, 279, 79, 48, 50, 50, 4.4, 0.7, 9, 6),
      thing('kite', 'kite8', 1616, 367, 84, 55, 29, 42, 3.8, 0.5, 5, 4),
      thing('kite', 'kite9', 1740, 151, 114, 83, 70, 41, 3.9, 0.9, 6, 5),
      thing('kite', 'kite10', 1787, 316, 185, 148, 7, 42, 4.9, 0.15, 8, 7),
      thing('kite', 'kite11', 2013, 380, 48, 43, 25, 47, 4.2, 0.35, 7, 5),
      thing('kite', 'seakite1', 1970, 706, 234, 152, 6, 42, 4.3, 0.65, 8, 7)], sprites: [mill(969, 351, 156, 'fx-sails-2'), mill(454, 409, 74, 'fx-sails-2'), mill(1411, 474, 58, 'fx-sails-2')], parts: [['pollen', 18, '#ffffff']] },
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
      case 'birds': { p.x += (16 + 10 * s) * dt; if (p.x > p.box[2] + 30) { p.x = p.box[0] - 30; p.y = p.box[1] + R() * (p.box[3] - p.box[1]); } const f = Math.sin(t * (3 + s) + p.ph) * (Math.sin(t * 0.5 + p.ph) > -0.2 ? 1 : 0.15), z = 5 + 5 * s, y = p.y + Math.sin(t * 0.6 + p.ph) * 8; g.globalAlpha = 0.75; g.lineWidth = 1.7; g.beginPath(); g.moveTo(p.x - z * 1.5, y - z * f * 0.7); g.quadraticCurveTo(p.x - z * 0.6, y - z * (0.35 + f * 0.35), p.x, y); g.quadraticCurveTo(p.x + z * 0.6, y - z * (0.35 + f * 0.35), p.x + z * 1.5, y - z * f * 0.7); g.stroke(); } break;
      case 'rings': { p.h += dt * 0.22 * s; if (p.h > 1) { const q = spawn('rings', p.box); p.x = q.x; p.y = q.y; p.h = 0; } for (const o of [0, 0.22]) { const h = p.h - o; if (h <= 0) continue; g.globalAlpha = 0.5 * (1 - h) * Math.min(1, h * 8) * live; g.lineWidth = 1.5; g.beginPath(); g.ellipse(p.x, p.y, 4 + 38 * h * s, 1 + 8.5 * h * s, 0, 0, 6.283); g.stroke(); } } break;
      case 'pads': {   // slow rings opening around the lily pads
        p.h += dt * 0.17 * (0.7 + 0.5 * s); if (p.h > 1 || !p.pad) { if (p.pad) p.h = 0; p.pad = p.spots[Math.floor(R() * p.spots.length)]; } const [px, py, pr] = p.pad;
        for (const o of [0, 0.26, 0.5]) { const h = p.h - o; if (h <= 0) continue; g.globalAlpha = 0.62 * (1 - h) * Math.min(1, h * 7) * live; g.lineWidth = 1.6; g.beginPath(); g.ellipse(px, py, pr * (1.04 + 1.15 * h), pr * 0.42 * (1.1 + 1.15 * h), 0, 0, 6.283); g.stroke(); } } break;
      case 'cyclone': { const y = 60 + p.h * 340, rr = (1 - p.h) ** 1.6 * 430 + 60, th = p.a + t * (0.5 + 1.1 * p.h); const back = Math.sin(th) < 0; dot(948 + Math.cos(th) * rr * (0.7 + 0.3 * s), y + Math.sin(th) * rr * 0.2, 1 + 1.6 * s, back ? 0.25 : 0.8); } break;
    }
  }
  function canvas(host, id, level) {
    const def = SCENES[id]; if (!def || calm.matches || slow) return;
    const gap = 30;
    const c = document.createElement('canvas'); c.className = 'fxcanvas'; host.appendChild(c);
    const g = c.getContext('2d'); let W = 0;
    const size = () => { const r = host.getBoundingClientRect(); W = r.width; c.width = Math.max(1, Math.round(r.width)); c.height = Math.max(1, Math.round(r.height)); };
    size();
    const ps = []; (def.parts || []).forEach(([k, n, col, box, spots]) => { for (let i = 0; i < n; i++) ps.push([Object.assign(spawn(k, box), { spots, h: i / n }), col]); });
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
    (SCENES[id]?.drift || []).forEach(d => {
      const im = document.createElement('img'), secs = d.secs / (d.kind === 'cloud' ? 0.4 + 0.6 * level : 0.5 + 0.5 * level); im.className = 'drift ' + d.kind; im.alt = '';
      im.style.cssText = `left:${d.x / 24}%;top:${d.y / 13.5}%;width:${d.w / 24}%;height:${d.h / 13.5}%;filter:${filter};--dx:${(d.dx || 0) / d.w * 100}%;--dy:${(d.dy || 0) / d.h * 100}%;--op:${d.op || 1};${d.px !== undefined ? `transform-origin:${d.px}% ${d.py}%;` : ''}animation-duration:${secs}s;animation-delay:-${(d.at * secs).toFixed(2)}s`;
      if (level < 0.01) { im.style.animationPlayState = 'paused'; if (d.kind === 'cloud' || d.kind === 'wave') im.style.animationDelay = `-${((0.2 + d.at * 0.6) * secs).toFixed(2)}s`; if (d.kind === 'spray') im.style.animationDelay = `-${(0.2 * secs).toFixed(2)}s`; }
      im.src = `assets/${d.art}.${ASSET_FILES[d.art] || 'webp'}`; host.appendChild(im);
    });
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
