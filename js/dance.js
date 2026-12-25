/* The player's character really dancing. The body and arms are cut from the paintings (tools/build_rig.py) and moved by joint tracks
   traced from real dragon staff footage (tools/trace_motion.py). The staff is drawn separately, so any staff and any colour works. */
const Dance = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), VIEW = { x: 900, y: 760, foot: 716 };   // the stage, in rig pixels, with the character's feet near the bottom
  // One pose out of a move, anywhere between two traced frames.
  function pose(mv, ph) {
    const F = mv.frames, n = F.length, at = ((ph % 1) + 1) % 1 * n, i = Math.floor(at) % n, u = at - Math.floor(at), a = F[i], b = F[(i + 1) % n];
    return a.map((v, k) => v + (b[k] - v) * u);
  }
  // Bends one straightened arm along shoulder, elbow, wrist and fingertip by drawing it in thin slices.
  function arm(g, img, r, i, pts) {
    const [ax, ay, aw, ah] = r.arms[i], J = r.joints, side = i ? 1 : -1, seg = [], R = 15; let was = null;
    for (let k = 0; k < 3; k++) { const dx = pts[k + 1][0] - pts[k][0], dy = pts[k + 1][1] - pts[k][1]; let a = Math.atan2(dy, dx); if (was !== null) { while (a - was > Math.PI) a -= 2 * Math.PI; while (a - was < -Math.PI) a += 2 * Math.PI; } was = a; seg.push({ a, k: Math.hypot(dx, dy) / (J[k + 1] - J[k]) }); }
    let [x, y] = pts[0]; const step = 5, dirAt = s => { for (let k = 1; k < 3; k++) { if (s < J[k] - R) return [seg[k - 1].a, seg[k - 1].k]; if (s < J[k] + R) { const u = (s - J[k] + R) / (2 * R), v = u * u * (3 - 2 * u); return [seg[k - 1].a + (seg[k].a - seg[k - 1].a) * v, seg[k - 1].k + (seg[k].k - seg[k - 1].k) * v]; } } return [seg[2].a, seg[2].k]; };
    const [a0, k0] = dirAt(0); x -= Math.cos(a0) * r.root * k0; y -= Math.sin(a0) * r.root * k0;
    for (let t = 0, prev = a0; t < aw;) {
      const q = t - r.root, [a, k] = dirAt(q), bend = J.some((v, n) => n && n < 3 && Math.abs(q - v) < R), w = Math.min(bend ? 1.25 : step, aw - t), c = Math.cos(a), s = Math.sin(a), fan = Math.abs(a - prev) * ah * .42;   // fine slices through a joint, widened so the outside of the bend stays closed
      g.setTransform(...mul(base, [c * k, s * k, -s * side, c * side, x, y])); g.drawImage(img, ax + t, ay, Math.min(w + 1.2, aw - t), ah, -fan / k / 2, -ah / 2, w + (1.2 + fan) / Math.max(.5, k), ah);
      x += c * w * k; y += s * w * k; t += w; prev = a;
    }
  }
  let base = [1, 0, 0, 1, 0, 0];
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  // The staff: its shaft, and a wheel of tips at each end that rolls as the staff rolls along the arms.
  function staff(g, img, x, y, a, len, roll) {
    const S = img.naturalWidth || img.width, L = len / .95, mid = .3, c = Math.cos(a), s = Math.sin(a), put = (sx, sw, flat) => { g.setTransform(...mul(base, [c, s, -s * flat, c * flat, x, y])); g.drawImage(img, sx * S, 0, sw * S, S, (sx - .5) * L, -L / 2, sw * L, L); };
    const f1 = Math.cos(roll), f2 = Math.sin(roll);
    for (const f of Math.abs(f1) > Math.abs(f2) ? [f2, f1] : [f1, f2]) { const q = Math.abs(f) < .04 ? .04 : f; put(0, .5 - mid, q); put(.5 + mid, .5 - mid, q); }
    g.save(); g.setTransform(...mul(base, [c, s, -s, c, x, y])); g.beginPath(); g.rect(-L * .37, -L * .04, L * .74, L * .08); g.clip(); g.drawImage(img, -L / 2, -L / 2, L, L); g.restore();
  }
  function draw(g, W, H, img, rig, stick, mv, ph, roll) {
    const k = Math.min(H / VIEW.y, W / (VIEW.x * .84)), p = pose(mv, ph), [hx, hy, lean, nod] = p, bw = rig.body[0], ox = VIEW.x / 2 - bw / 2, oy = VIEW.foot - rig.foot; base = [k, 0, 0, k, (W - VIEW.x * k) / 2, H - VIEW.y * k];
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); base = mul(base, [1, 0, 0, 1, ox, oy]);
    g.setTransform(...mul(base, [1, 0, 0, 1, bw / 2 + hx * .4, rig.foot + 2])); g.fillStyle = 'rgba(10,14,20,.28)'; g.beginPath(); g.ellipse(0, 0, bw * .36, 13, 0, 0, 6.283); g.fill();
    // the body sways as one piece: feet planted, hips shifting, chest leaning, head following
    const sway = y => y > rig.hip ? (u => [hx * u * u * (3 - 2 * u), hy * u])(Math.max(0, Math.min(1, (rig.foot - y) / (rig.foot - rig.hip)))) : [hx + lean * (rig.hip - y) + (y < rig.neck ? nod * (rig.neck - y) : 0), hy];
    const cuts = [0, Math.round(rig.neck), Math.round(rig.hip)], legs = 6; for (let i = 1; i <= legs; i++) cuts.push(Math.round(rig.hip + (rig.foot - rig.hip) * i / legs)); cuts.push(rig.body[1]);
    for (let i = 0; i < cuts.length - 1; i++) { const y0 = cuts[i], y1 = cuts[i + 1], h = y1 - y0; if (h < .5) continue; const [dx0, dy0] = sway(y0), [dx1, dy1] = sway(y1); g.setTransform(...mul(base, [1, 0, (dx1 - dx0) / h, 1 + (dy1 - dy0) / h, dx0, y0 + dy0])); const o = i ? 1 : 0; g.drawImage(img, 0, y0 - o, bw, h + o, 0, -o, bw, h + o); }
    const at = q => [q[0] + hx + lean * (rig.hip - q[1]), q[1] + hy], A = [at(rig.sh[0]), [p[4], p[5]], [p[6], p[7]], [p[8], p[9]]], B = [at(rig.sh[1]), [p[10], p[11]], [p[12], p[13]], [p[14], p[15]]];
    arm(g, img, rig, 0, A); arm(g, img, rig, 1, B);
    if (stick) staff(g, stick, p[16], p[17], p[18], mv.staff, roll);
  }
  // Rolls one way for a while, eases to a stop, then rolls back the other way, like a real warm-up.
  function clock(t, secs) {
    const turns = 5, ease = .5, run = turns * secs, T = run + ease * 2, u = t % (2 * T), back = u >= T, v = back ? u - T : u;
    const d = v < ease ? v * v / (2 * ease) : v < T - ease ? v - ease / 2 : T - ease * 1.5 + (ease - (T - v) ** 2 / (2 * ease)) - ease / 2 + 0;
    const full = T - ease; return (back ? full - Math.min(full, d) : Math.min(full, d)) / secs;
  }
  // Keeps a canvas dancing until it leaves the page. "look" may change at any time.
  function mount(canvas, look, place) {
    const g = canvas.getContext('2d'); let t = Math.random() * 6, last = 0, seen = -1;
    const step = now => {
      if (!canvas.isConnected) return; requestAnimationFrame(step);
      if (document.hidden || document.documentElement.classList.contains('video-on')) { last = 0; return; }
      if (now - last < 30 && last) return; const { body, stick, id } = look(); if (!body || !RIGS[id]) return;
      if (last && !calm.matches) t += Math.min(.1, (now - last) / 1000); last = now; if (calm.matches && seen === body) return; seen = body;
      if (place) place(canvas);
      const box = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = Math.round(box.width * d), h = Math.round(box.height * d); if (!w || !h) return; if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const mv = RIGS[id].moves['chi-roll'], ph = clock(t, mv.secs); draw(g, w, h, body, RIGS[id], stick, mv, ph, ph * 2 * Math.PI * 1.5);
    };
    requestAnimationFrame(step);
  }
  return { mount, draw, VIEW, has: id => typeof RIGS !== 'undefined' && !!RIGS[id] };
})();
