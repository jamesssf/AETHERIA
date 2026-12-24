/* Living paintings. The graphics chip redraws only the moving parts of a painting (water, leaves, clouds, sails of cloth),
   bending the picture by a motion map from tools/motion_maps.py. Speed and reach follow the player's progress: 0 = the Stillness. */
window.Living = (() => {
  const VS = 'attribute vec2 p; varying vec2 v; void main(){ v=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }';
  const FS = `precision highp float; varying vec2 v; uniform sampler2D art, map; uniform float t, live, gray, lum;
    vec2 un(vec2 c){ return (c*255.-128.)/127.; }
    void main(){
      float y = v.y*.5;
      vec4 a = texture2D(map, vec2(v.x, clamp(y, .003, .497)));
      vec4 b = texture2D(map, vec2(v.x, clamp(y+.5, .503, .997)));
      vec2 flow = un(a.rg), sway = un(b.rg); float ph = a.b*6.2832, rip = b.b;
      float move = max(max(length(flow), length(sway)), rip);
      if (move < .035) discard;
      vec2 q = v*vec2(1600.,900.);
      float w = t*1.25 + ph*2.;
      vec2 d = sway*vec2(14.,10.)*(sin(w)*.75 + sin(w*1.73+1.3)*.35);
      d += rip*vec2(4.6*sin(q.y*.13 + t*1.5 + sin(q.x*.021)*2.) + 1.6*sin(q.y*.31 - t*2.1 + q.x*.03), 1.5*sin(q.x*.05 + t*1.2));
      vec2 u = q - d*live;
      float k = t/2.6 + a.b*.35, p0 = fract(k), p1 = fract(k+.5);
      vec2 f = flow*85.*live;
      vec3 c = mix(texture2D(art, (u - f*(p0-.5))/vec2(1600.,900.)).rgb, texture2D(art, (u - f*(p1-.5))/vec2(1600.,900.)).rgb, abs(p0*2.-1.));
      c = mix(c, vec3(dot(c, vec3(.2126,.7152,.0722))), gray)*lum;
      float o = smoothstep(.035, .09, move);
      gl_FragColor = vec4(c*o, o);
    }`;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let cv, gl, U, cur = null, token = 0, last = 0, clock = 0, avg = 33, n = 0, prev = 0;
  const st = { tired: 0 };
  function init() {
    if (cv) return !!gl;
    cv = document.createElement('canvas'); cv.className = 'living';
    gl = cv.getContext('webgl', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return false;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('living:', gl.getProgramInfoLog(pr)); gl = null; return false; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    U = {}; ['art', 'map', 't', 'live', 'gray', 'lum'].forEach(k => U[k] = gl.getUniformLocation(pr, k));
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    [0, 1].forEach(i => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b)); });
    gl.uniform1i(U.art, 0); gl.uniform1i(U.map, 1);
    cv.addEventListener('webglcontextlost', () => { st.tired = 3; cv.remove(); });
    requestAnimationFrame(frame);
    return true;
  }
  const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const tone = f => ({ gray: +(/grayscale\(([\d.]+)/.exec(f || '')?.[1] || 0), lum: +(/brightness\(([\d.]+)/.exec(f || '')?.[1] ?? 1) });
  // Put the moving layer right above the still painting. "from" lets color and motion ease in from where they were.
  function attach(art, id, { live = 1, filter = '', from = null } = {}) {
    if (calm.matches || st.tired > 2 || typeof ASSET_FILES === 'undefined' || !ASSET_FILES['mo-' + id] || !ASSET_FILES[id] || !init()) return;
    const mine = ++token, to = Object.assign({ live }, tone(filter)), now = from ? Object.assign({ live: from.live }, tone(from.filter)) : to;
    const ready = cur && cur.id === id;
    if (!ready) cur = null;
    art.after(cv); cv.style.opacity = ready ? 1 : 0;
    const begin = () => { cur = { id, to, now: Object.assign({}, now) }; cv.style.opacity = 1; };
    if (ready) return begin();
    Promise.all([img(`assets/${id}.${ASSET_FILES[id]}`), img(`assets/mo-${id}.png`)]).then(async ([a, m]) => {
      if (mine !== token) return;
      const max = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)), lite = document.documentElement.classList.contains('lite'), w = Math.min(lite ? 1600 : max, a.naturalWidth);
      const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * 9 / 16); c.getContext('2d').drawImage(a, 0, 0, c.width, c.height);
      gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c);
      gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, m);
      begin();
    }).catch(() => { /* no map: the painting simply stays still */ });
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const gone = !cur || !cv.isConnected || document.hidden || document.documentElement.classList.contains('video-on');
    if (gone) { prev = 0; n = 0; return; }
    // If the device can't keep up, step down: first no particles, then fewer pixels, then a still painting.
    if (prev) { avg += (Math.min(250, now - prev) - avg) * 0.05; if (++n > 90 && avg > 62) { st.tired++; n = 0; avg = 33; if (st.tired === 1) document.querySelectorAll('.fxcanvas').forEach(c => c.remove()); if (st.tired > 2) return cv.remove(); } }
    prev = now;
    if (now - last < 38) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const k = Math.min(1, dt * 1.6), N = cur.now, T = cur.to; for (const q of ['live', 'gray', 'lum']) N[q] += (T[q] - N[q]) * k;
    const reach = N.live < 0.01 ? 0 : 0.35 + 0.65 * N.live; clock = (clock + dt * (reach && 0.4 + 0.6 * N.live)) % 6000;
    const lite = document.documentElement.classList.contains('lite'), W = Math.round(Math.min(lite ? 1280 : 1920, cv.clientWidth * (window.devicePixelRatio || 1)) * (st.tired > 1 ? 0.6 : 1)), H = Math.round(W * 9 / 16);
    if (cv.width !== W && W) { cv.width = W; cv.height = H; }
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (!reach) return;   // fully still: the painting underneath shows as it is
    gl.uniform1f(U.t, clock); gl.uniform1f(U.live, reach); gl.uniform1f(U.gray, N.gray); gl.uniform1f(U.lum, N.lum);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return Object.assign(st, { attach, get canvas() { return cv; } });
})();
