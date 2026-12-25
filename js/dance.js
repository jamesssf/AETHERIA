/* The player's character really dancing. The body and arms are cut from the paintings (tools/build_rig.py) and moved by joint tracks
   traced from real dragon staff footage (tools/trace_motion.py). The staff is drawn separately, so any staff and any colour works. */
const Dance = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), VIEW = { x: 900, y: 880, foot: 836 };   // the stage, in rig pixels, with the character's feet near the bottom
  // One pose out of a move, anywhere between two traced frames.
  function pose(mv, ph) {
    const F = mv.frames, n = F.length, at = ((ph % 1) + 1) % 1 * n, i = Math.floor(at) % n, u = at - Math.floor(at), a = F[i], b = F[(i + 1) % n];
    return a.map((v, k) => v + (b[k] - v) * u);
  }
  // The dance: two chi rolls, then the staff wheels round in front of the chest, lifts into a flat spin overhead, and comes back down into the rolls.
  // To the traced pose it adds [19] how flat the spin is seen (1 = facing us, below 0 = overhead, from underneath) and [20] the staff's own roll.
  const SPIN = 5, TURNS = 6, ease = v => (v = Math.max(0, Math.min(1, v))) * v * (3 - 2 * v), mix = (a, b, u) => a + (b - a) * u;
  const total = mv => 2 * mv.secs + SPIN;
  function bend(s, w, a, b, out) {   // the elbow between a shoulder and a wrist, on the outer, lower side
    const dx = w[0] - s[0], dy = w[1] - s[1], d = Math.hypot(dx, dy) || 1, m = Math.max(0, Math.min(1, (d * d + a * a - b * b) / (2 * d * d))), h = Math.sqrt(Math.max(0, a * a - m * m * d * d)), nx = -dy / d * out, ny = dx / d * out;
    return [s[0] + dx * m + nx * h, s[1] + dy * m + ny * h];
  }
  function flow(mv, r, t) {
    const chi = 2 * mv.secs, all = total(mv), v = ((t % all) + all) % all;
    if (v <= chi) { const p = pose(mv, v / mv.secs); p[19] = 1; p[20] = v / mv.secs * 3 * Math.PI; return p; }
    const u = (v - chi) / SPIN, w = ease(u / .11) * ease((1 - u) / .11), up = ease((u - .4) / .16) * ease((.94 - u) / .16), p = pose(mv, 0), J = r.joints, mid = (r.sh[0][0] + r.sh[1][0]) / 2;
    const beat = 2 * Math.PI * u, hx = 20 * Math.sin(beat * 2) * (1 - up * .6), hy = -4 + 5 * Math.cos(beat * 4), lean = .025 * Math.sin(beat * 2);
    const cx = mid + hx + 34 * Math.sin(beat * 2 + .5) * (1 - up), cy = mix(224, -52, up) + hy;
    const reach = i => {   // where one arm goes: the right hand turns the staff at the chest while the left balances; overhead both hold it
      const out = i ? 1 : -1, s = [r.sh[i][0] + hx + lean * (r.hip - r.sh[i][1]), r.sh[i][1] + hy], hand = J[3] - J[2], hold = i ? 1 : up;
      const grip = [mix(cx + out * 40, cx + out * 24, up), mix(cy + 26, cy + 44, up)], free = [s[0] + out * (J[2] * .86), s[1] + 34 + 14 * Math.sin(beat * 2)], W = [mix(free[0], grip[0], hold), mix(free[1], grip[1], hold)];
      const E = bend(s, W, J[1], J[2] - J[1], i ? mix(-1, 1, up) : -1), aim = hold > .5 ? Math.atan2(cy - 8 - W[1], cx - out * 6 - W[0]) : Math.atan2(-.35, out), H = [W[0] + Math.cos(aim) * hand * .72, W[1] + Math.sin(aim) * hand * .72]; return [...E, ...W, ...H];
    };
    // the turning: gathers speed, holds it, and eases off, always finishing on whole turns
    const A = .13, k = 1 / (1 - A), turned = u < A ? k * u * u / (2 * A) : u > 1 - A ? 1 - k * (1 - u) * (1 - u) / (2 * A) : k * (u - A / 2), full = 2 * Math.PI * TURNS * turned;
    const q = [hx, hy, lean, .02 * Math.sin(beat * 2), ...reach(0), ...reach(1), cx, cy, 0].map((x, i) => mix(p[i], x, w)); q[18] = p[18] * (1 - w) + full; q[19] = mix(1, -.2, up); q[20] = 6 * Math.PI + u * 4 * Math.PI; return q;
  }
  // Bends one straightened arm along shoulder, elbow, wrist and fingertip by drawing it in thin slices.
  function arm(g, img, r, i, pts) {
    const [ax, ay, aw, ah] = r.arms[i], J = r.joints, side = i ? 1 : -1, seg = [], R = 15; let was = null;
    for (let k = 0; k < 3; k++) { const dx = pts[k + 1][0] - pts[k][0], dy = pts[k + 1][1] - pts[k][1]; let a = Math.atan2(dy, dx); if (was !== null) { while (a - was > Math.PI) a -= 2 * Math.PI; while (a - was < -Math.PI) a += 2 * Math.PI; } was = a; seg.push({ a, k: Math.hypot(dx, dy) / (J[k + 1] - J[k]) }); }
    let [x, y] = pts[0]; const px = Math.hypot(base[0], base[1]), step = Math.max(5, 2.6 / px), fine = Math.max(1.25, .95 / px), dirAt = s => { for (let k = 1; k < 3; k++) { if (s < J[k] - R) return [seg[k - 1].a, seg[k - 1].k]; if (s < J[k] + R) { const u = (s - J[k] + R) / (2 * R), v = u * u * (3 - 2 * u); return [seg[k - 1].a + (seg[k].a - seg[k - 1].a) * v, seg[k - 1].k + (seg[k].k - seg[k - 1].k) * v]; } } return [seg[2].a, seg[2].k]; };
    const [a0, k0] = dirAt(0); x -= Math.cos(a0) * r.root * k0; y -= Math.sin(a0) * r.root * k0;
    for (let t = 0, prev = a0; t < aw;) {
      const q = t - r.root, [a, k] = dirAt(q), bend = J.some((v, n) => n && n < 3 && Math.abs(q - v) < R), w = Math.min(bend ? fine : step, aw - t), c = Math.cos(a), s = Math.sin(a), fan = Math.abs(a - prev) * ah * .42;   // fine slices through a joint, widened so the outside of the bend stays closed
      g.setTransform(...mul(base, [c * k, s * k, -s * side, c * side, x, y])); g.drawImage(img, ax + t, ay, Math.min(w + 1.2, aw - t), ah, -fan / k / 2, -ah / 2, w + (1.2 + fan) / Math.max(.5, k), ah);
      x += c * w * k; y += s * w * k; t += w; prev = a;
    }
  }
  let base = [1, 0, 0, 1, 0, 0], PERIOD = 8.644, lite = 0;   // the whole dance, fire and all, repeats after this long
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  // Where the hub sits in each staff picture (of 800), its metal, and what burns at the tips when no other fire was bought.
  const STAFF = { oakheart: { hub: 92, metal: '#b08a5a', fire: { h: 26 } }, aurex: { hub: 137, metal: '#d2a344', fire: { h: 46, span: 1.5 } }, tidecaller: { hub: 118, metal: '#b8c6cc', tip: [0, 368, 58, 62], fire: { h: 182, s: .6, cool: 1 } }, stormforged: { hub: 143, metal: '#8f72ad', tip: [8, 362, 80, 74], fire: { h: 276, s: .7, cool: 1 } } };
  const TIPS = 5, hsl = (h, s, l, a) => `hsla(${h},${s * 100}%,${l * 100}%,${a})`;
  // Every tip in the round: five at each end on a wheel that rolls with the staff, seen slightly from the side. z > 0 is nearer to us.
  function tips(p, len, hub) {
    const c = Math.cos(p[18]), s = Math.sin(p[18]), L = len / .95, out = [], reach = L * .118, axle = L * (.5 - hub / 800), f = p[19], q = Math.sqrt(Math.max(0, 1 - f * f)), roll = p[20];
    for (const end of [-1, 1]) for (let i = 0; i < TIPS; i++) {
      const th = roll + i * 2 * Math.PI / TIPS + (end > 0 ? .6 : 0), z = Math.sin(th), u = end * axle + end * L * .03 + z * reach * .42 * f, v = Math.cos(th) * reach;
      out.push({ x: p[16] + c * u - s * v, y: p[17] + (s * u + c * v) * f - q * z * reach, hx: p[16] + c * end * axle, hy: p[17] + s * end * axle * f, z: z * f * reach + q * (s * u + c * v) });
    }
    return out;
  }
  // Fire: every tip sheds small puffs of flame that stay where they were shed, curl, rise and cool. Held still it burns upward; swung, it streams out behind.
  const puffs = {}, HEAT = 8, rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  function heat(f, k) {   // one lick of flame, round at the root and pointed at the tip, ready coloured: k = 0 white-hot ... HEAT-1 nearly out
    const id = [f.h, f.h2, f.s, k].join(); if (puffs[id]) return puffs[id];
    const u = k / (HEAT - 1), warm = f.h < 60 && f.h2 === undefined, s = warm ? Math.max(.85, f.s ?? 1) : f.s ?? .95, h = warm ? Math.min(54, f.h + 22) * (1 - u) + (f.h - 14) * u : f.h2 === undefined ? f.h + 8 - 20 * u : f.h + (f.h2 - f.h) * u, l = (f.h2 === undefined ? [.92, .76, .64, .57, .52, .47, .41, .34] : [.82, .64, .58, .55, .54, .53, .5, .42])[k];
    const c = document.createElement('canvas'); c.width = 48; c.height = 96; const g = c.getContext('2d'), r = g.createRadialGradient(24, 68, 0, 24, 58, 56);
    r.addColorStop(0, hsl(h, s, Math.min(.95, l + .12), 1)); r.addColorStop(.35, hsl(h, s, l, .92)); r.addColorStop(.75, hsl(h, s, l * .88, .6)); r.addColorStop(1, hsl(h, s, l * .8, .1));
    g.filter = 'blur(2.2px)'; g.fillStyle = r; g.beginPath(); g.moveTo(24, 5); g.bezierCurveTo(30, 30, 44, 46, 43, 68); g.bezierCurveTo(42, 84, 33, 91, 24, 91); g.bezierCurveTo(15, 91, 6, 84, 5, 68); g.bezierCurveTo(4, 48, 20, 34, 24, 5); g.fill(); return (puffs[id] = c);
  }
  function halo(f) {
    const id = 'halo' + [f.h, f.s]; if (puffs[id]) return puffs[id]; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, hsl(f.h, f.s ?? .95, .56, .42)); r.addColorStop(1, hsl(f.h, f.s ?? .95, .5, 0)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (puffs[id] = c);
  }
  function flames(g, trail, i, t, f, near) {
    const n = trail.length - 1, T = trail.T, big = (near ? 1 : .84) * (f.cool ? .6 : 1), px = Math.hypot(base[0], base[1]), N = Math.round((24 + 44 * Math.max(0, T - .3)) * (px < .35 ? .6 : px < .6 ? .8 : 1) * (lite ? .65 : 1)), list = [], turns = Math.round(PERIOD / T), sway = 2 * Math.PI * Math.round(9 * PERIOD / 6.283) / PERIOD, wrap = (v, n) => ((v % n) + n) % n;
    for (let j = 0; j < N; j++) {
      const v = t * turns / PERIOD + j / N + i * .37, whole = Math.floor(v), cyc = wrap(whole, turns), a = v - whole, at = a * n, k = Math.min(n - 1, Math.floor(at)), u = at - k, p = trail[k][i], q = trail[k + 1][i], r1 = rnd(j + i * 31, cyc), r2 = rnd(j + 7, cyc + i * 13), old = a * T;
      const x = p.x + (q.x - p.x) * u + (r1 - .5) * (5 + 30 * a) + Math.sin(t * sway + i * 2 + a * 9) * 7 * a, y = p.y + (q.y - p.y) * u - old * (70 + 90 * r2) - 30 * a * a + (r2 - .5) * 6;
      const w = trail[Math.min(n, k + 2)][i]; list.push([a, x, y, (13.5 * (a < .12 ? .72 + a * 2.3 : 1) * (1 - a) ** .6 * (.6 + .75 * r1) + 1.2) * big, Math.min(HEAT - 1, Math.floor((.13 + a * .95 + (r2 - .5) * .2) * HEAT)), (w.x - p.x) * .8 + (r1 - .5) * 16, (w.y - p.y) * .8 - 22 - 14 * r2]);
    }
    const [x0, y0] = [trail[0][i].x, trail[0][i].y]; list.sort((a, b) => b[0] - a[0]); const m = g.getTransform();
    const R = 38 * big; g.drawImage(halo(f), x0 - R, y0 - R, 2 * R, 2 * R);   // the light around it
    for (const [a, x, y, r, k, dx, dy] of list) {   // each lick leans back along the way it came, and upward
      const d = Math.hypot(dx, dy) || 1, c = -dy / d, s = dx / d, long = 1.05 + Math.min(1.15, d / 70); g.setTransform(m); g.transform(c, s, -s, c, x, y); g.globalAlpha = Math.min(1, 1.2 - a * a * .9); g.drawImage(heat(f, Math.max(0, k)), -r, -r * 2.7 * long, r * 2, r * 4 * long);
    }
    g.setTransform(m); g.globalAlpha = 1;
    const sparks = 2 + Math.round((f.dust || 0) / 14);   // sparks let go and drift up
    for (let k = 0; k < sparks; k++) { const beat = Math.round(PERIOD * .9), v = t * beat / PERIOD + k / sparks + i * .29, whole = Math.floor(v), cyc = wrap(whole, beat), u = v - whole, q = trail[Math.min(n, 1 + Math.floor(rnd(k, cyc + i) * n))][i]; g.fillStyle = hsl(f.h2 === undefined ? f.h + 10 : f.h + (f.h2 - f.h) * u, f.s ?? .95, .8, (1 - u) * .9); g.beginPath(); g.arc(q.x + (rnd(k + 3, cyc) - .5) * 46 * u, q.y - 8 - u * 52, 2.3 - 1.4 * u, 0, 6.283); g.fill(); }
  }
  // The staff: its shaft and hubs, metal spokes, and what burns at the ends.
  function staff(g, img, mv, rig, t, kind, want) {
    PERIOD = total(mv); const K = STAFF[kind] || STAFF.oakheart, f = want || K.fire, painted = !want && K.tip, S = img.naturalWidth || img.width, L = mv.staff / .95, N = 13, trail = [], T = trail.T = .25 + .16 * (f.span || 1.15); let p;
    for (let k = 0; k < N; k++) { const q = flow(mv, rig, t - T * k / (N - 1)); if (!k) p = q; trail.push(tips(q, mv.staff, K.hub)); }
    const now = trail[0], order = now.map((q, i) => i).sort((a, b) => now[a].z - now[b].z);
    const spoke = i => { const q = now[i]; g.setTransform(...base); g.lineCap = 'round'; for (const [w, c] of [[6, 'rgba(40,26,14,.8)'], [3.4, K.metal]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(q.hx, q.hy); g.lineTo(q.x, q.y); g.stroke(); } };
    const lit = i => { g.setTransform(...base); flames(g, trail, i, t, f, now[i].z > 0); if (painted) { const [sx, sy, sw, sh] = K.tip, z = L / 800, q = now[i]; g.drawImage(img, sx * S / 800, sy * S / 800, sw * S / 800, sh * S / 800, q.x - sw * z / 2, q.y - sh * z / 2, sw * z, sh * z); } };
    order.filter(i => now[i].z <= 0).forEach(i => { spoke(i); lit(i); });
    const c = Math.cos(p[18]), s = Math.sin(p[18]) * p[19], d = Math.hypot(c, s) || .001, half = L * (.5 - (K.hub - 23) / 800); g.save(); g.setTransform(...mul(base, [c, s, -s / d, c / d, p[16], p[17]])); g.beginPath(); g.rect(-half, -L * .036, half * 2, L * .072); g.clip(); g.drawImage(img, -L / 2, -L / 2, L, L); g.restore();
    order.filter(i => now[i].z > 0).forEach(i => { spoke(i); lit(i); });
  }
  function draw(g, W, H, img, rig, stick, mv, t, kind, fire, step) {
    const k = Math.min(H / VIEW.y, W / (VIEW.x * .84)), p = flow(mv, rig, t), rise = step ? -9 * step.a * Math.abs(Math.sin(step.p)) : 0; if (rise) { p[1] += rise; for (const i of [5, 7, 9, 11, 13, 15, 17]) p[i] += rise; }
    const [hx, hy, lean, nod] = p, bw = rig.body[0], ox = VIEW.x / 2 - bw / 2, oy = VIEW.foot - rig.foot; base = [k, 0, 0, k, (W - VIEW.x * k) / 2, H - VIEW.y * k];
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); base = mul(base, [1, 0, 0, 1, ox, oy]);
    g.setTransform(...mul(base, [1, 0, 0, 1, bw / 2 + hx * .4, rig.foot + 2])); g.fillStyle = 'rgba(10,14,20,.28)'; g.beginPath(); g.ellipse(0, 0, bw * .36, 13, 0, 0, 6.283); g.fill();
    // the body sways as one piece: feet planted, hips shifting, chest leaning, head following
    const sway = y => y > rig.hip ? (u => [hx * u * u * (3 - 2 * u), hy * u])(Math.max(0, Math.min(1, (rig.foot - y) / (rig.foot - rig.hip)))) : [hx + lean * (rig.hip - y) + (y < rig.neck ? nod * (rig.neck - y) : 0), hy];
    const ground = rig.foot - rig.hip, slab = (x0, x1, y0, y1, a, b, o) => { const h = y1 - y0; if (h < .5) return; g.setTransform(...mul(base, [1, 0, (b[0] - a[0]) / h, 1 + (b[1] - a[1]) / h, a[0], y0 + a[1]])); g.drawImage(img, x0, y0 - o, x1 - x0, h + o, x0, -o, x1 - x0, h + o); };
    const neck = Math.round(rig.neck), hip = Math.round(rig.hip), stride = step && step.a > .01 ? step : null, legs = stride ? 12 : 6, down = [hip]; for (let i = 1; i <= legs; i++) down.push(Math.round(rig.hip + ground * i / legs)); down.push(rig.body[1]);
    if (!stride) for (let i = 0; i < down.length - 1; i++) slab(0, bw, down[i], down[i + 1], sway(down[i]), sway(down[i + 1]), 1);
    else {   // walking: the wide stance closes up and the legs take turns, knee bending as the foot swings through and flat on the ground as it bears weight
      const mid = bw / 2, one = side => {
        const c = Math.sin(stride.p + (side > 0 ? Math.PI : 0)), lift = Math.max(0, c) * stride.a, swing = -Math.cos(stride.p + (side > 0 ? Math.PI : 0)) * stride.dir * stride.a;
        const leg = y => { const u = Math.max(0, Math.min(1, (y - rig.hip) / ground)), [x0, y0] = sway(y); return [x0 - side * 62 * stride.a * u ** 1.15 - side * lift * 13 * Math.sin(Math.PI * u) + swing * 34 * u ** 1.3, y0 - lift * 74 * u ** 1.6]; };
        const x0 = side < 0 ? 0 : mid - 3, x1 = side < 0 ? mid + 3 : bw; for (let i = 0; i < down.length - 1; i++) slab(x0, x1, down[i], down[i + 1], leg(down[i]), leg(down[i + 1]), 1);
      };
      (Math.sin(stride.p) > 0 ? [1, -1] : [-1, 1]).forEach(one);   // the raised leg is the nearer one
    }
    slab(0, bw, neck, hip, sway(neck), sway(hip), 1); slab(0, bw, 0, neck, sway(0), sway(neck), 0);
    const at = q => [q[0] + hx + lean * (rig.hip - q[1]), q[1] + hy], A = [at(rig.sh[0]), [p[4], p[5]], [p[6], p[7]], [p[8], p[9]]], B = [at(rig.sh[1]), [p[10], p[11]], [p[12], p[13]], [p[14], p[15]]];
    arm(g, img, rig, 0, A); arm(g, img, rig, 1, B);
    if (stick) staff(g, stick, mv, rig, t, kind, fire);
  }
  // Drawing a dancer takes hundreds of small strokes, too many for a TV stick to repeat all day. So each look is drawn once per frame of its
  // loop and then simply replayed. Only a big dancer or a walking one is drawn live.
  const books = new Map(), BUDGET = 18e6;
  function book(sig, w, h, count) {
    const key = [sig, w, h].join('|'); let b = books.get(key);
    if (b) { books.delete(key); books.set(key, b); return b; }
    b = { frames: new Array(count).fill(null), left: count, size: count * w * h }; books.set(key, b);
    let all = [...books.values()].reduce((n, x) => n + x.size, 0); for (const [k, x] of books) { if (all <= BUDGET || x === b) break; all -= x.size; x.frames.forEach(f => { if (f) f.width = 0; }); books.delete(k); }
    return b;
  }
  const ids = new WeakMap(); let nextId = 1; const idOf = o => { if (!o) return 0; if (!ids.has(o)) ids.set(o, nextId++); return ids.get(o); };
  // Keeps a canvas dancing until it leaves the page. "look" may change at any time; look().still holds the pose.
  function mount(canvas, look, place) {
    const g = canvas.getContext('2d'); let t = 1 + Math.random() * 2, last = 0, placed = -1e9, walked = false, shown = '', pace = 33, late = 0;
    const step = now => {
      if (!canvas.isConnected) return; requestAnimationFrame(step);
      if (document.hidden || document.documentElement.classList.contains('video-on')) { last = 0; return; }
      const { body, stick, id, staff: kind, fire, still } = look(); if (!body || !RIGS[id]) return;
      const dt = last ? now - last : 0; if (last && dt < 30) return; last = now;
      if (place && (canvas.step || walked || canvas.moved || now - placed > 400)) { place(canvas); placed = now; canvas.moved = false; } walked = !!canvas.step;
      const cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw || !ch) return;
      const dpr = Math.min(2, devicePixelRatio || 1), small = ch * dpr <= 440, cap = small ? 310 : [640, 460, 340][lite], z = Math.min(dpr, cap / ch), w = Math.round(cw * z), h = Math.round(ch * z), hold = still || calm.matches;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; shown = ''; }
      const mv = RIGS[id].moves['chi-roll'], sig = [idOf(body), idOf(stick), kind, fire ? [fire.h, fire.h2, fire.s, fire.dust] : ''].join(); if (hold && shown.startsWith(sig + '#') && !canvas.step) return;
      if (!hold) t += Math.min(canvas.busy ? 75 : 100, dt) / 1000;   // while frames are still being drawn, a slow device plays a touch slower instead of skipping
      if (small && !canvas.step) {
        const loop = total(mv), count = Math.round(loop * (h <= 240 ? 24 : 20)), n = Math.floor((t % loop) / loop * count) % count; if (shown === sig + '#' + n) return;
        const bw = Math.min(w, Math.round(h * 1.22)), b = book(sig, bw, h, count); let f = b.frames[n];
        if (!f) { f = b.frames[n] = document.createElement('canvas'); f.width = bw; f.height = h; draw(f.getContext('2d'), bw, h, body, RIGS[id], stick, mv, n * loop / count, kind, fire); b.left--; } canvas.busy = b.left > 0;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.drawImage(f, Math.round((w - bw) / 2), 0); shown = sig + '#' + n; return;
      }
      draw(g, w, h, body, RIGS[id], stick, mv, t, kind, fire, canvas.step); shown = sig + '#';
      if (dt && dt < 400) { pace += (dt - pace) * .06; if (pace > 48 && ++late > 40 && lite < 2) { lite++; late = 0; pace = 33; } }   // a device that can't keep up gets a lighter picture
    };
    requestAnimationFrame(step);
  }
  return { mount, draw, VIEW, total, has: id => typeof RIGS !== 'undefined' && !!RIGS[id] };
})();
