/* Mikro Plan · 3D görünüm (bağımlılıksız WebGL): döndürme, kuşbakışı, ön görünüm, göz hizasında gezinti */
(function () {
'use strict';
const { useState, useEffect, useRef } = React;
const MP = window.MP, G = MP.geo, M = MP.model, UI = MP.ui, S3 = MP.mesh3d;
const { Icon } = UI;
const { clamp } = G;

const FOV = (36 * Math.PI) / 180, WALK_FOV = (64 * Math.PI) / 180, EYE = 162;
const VS = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec4 aCol;
uniform mat4 uVP;
varying vec4 vCol;
void main() {
  gl_Position = uVP * vec4(aPos, 1.0);
  float l = 1.0;
  if (dot(aNor, aNor) > 0.25) {
    vec3 n = normalize(aNor);
    float hemi = mix(0.55, 0.72, n.y * 0.5 + 0.5);
    float sun = max(dot(n, normalize(vec3(-0.42, 0.74, 0.52))), 0.0) * 0.36;
    float fill = max(dot(n, normalize(vec3(0.80, 0.22, -0.40))), 0.0) * 0.13;
    l = hemi + sun + fill;
  }
  vCol = vec4(min(aCol.rgb * l, vec3(1.0)), aCol.a);
}`;
const FS = `
precision mediump float;
varying vec4 vCol;
void main() { gl_FragColor = vCol; }`;

function makeGL(canvas) {
  const opts = { antialias: true, alpha: true, premultipliedAlpha: true };
  const gl = canvas.getContext('webgl', opts) || canvas.getContext('experimental-webgl', opts);
  if (!gl) return null;
  const shader = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  gl.useProgram(prog);
  const loc = { pos: gl.getAttribLocation(prog, 'aPos'), nor: gl.getAttribLocation(prog, 'aNor'), col: gl.getAttribLocation(prog, 'aCol'), vp: gl.getUniformLocation(prog, 'uVP') };
  [loc.pos, loc.nor, loc.col].forEach((a) => gl.enableVertexAttribArray(a));
  const buffers = {};
  const upload = (name, data) => {
    const b = buffers[name] || (buffers[name] = { id: gl.createBuffer(), n: 0 });
    gl.bindBuffer(gl.ARRAY_BUFFER, b.id); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); b.n = data.length / 10;
  };
  const draw = (name, mode) => {
    const b = buffers[name];
    if (!b || !b.n) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, b.id);
    gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, 40, 0);
    gl.vertexAttribPointer(loc.nor, 3, gl.FLOAT, false, 40, 12);
    gl.vertexAttribPointer(loc.col, 4, gl.FLOAT, false, 40, 24);
    gl.drawArrays(mode, 0, b.n);
  };
  return { gl, loc, upload, draw };
}

/* kamera: konum, ileri, sağ, yukarı */
function basis(cam) {
  if (cam.walk) {
    const cp = Math.cos(cam.wpitch), sp = Math.sin(cam.wpitch), sy = Math.sin(cam.wyaw), cy = Math.cos(cam.wyaw);
    const f = [-sy * cp, sp, -cy * cp], r = [cy, 0, -sy];
    return { eye: [cam.ex, EYE, cam.ez], f, r, u: cross3(r, f), fov: WALK_FOV };
  }
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
  const f = [-sy * cp, -sp, -cy * cp], r = [cy, 0, -sy];
  return { eye: [cam.tx - f[0] * cam.dist, cam.ty - f[1] * cam.dist, cam.tz - f[2] * cam.dist], f, r, u: cross3(r, f), fov: FOV };
}
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function viewProj(b, aspect, near, far) {
  const { r, u, f, eye } = b;
  const V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot3(r, eye), -dot3(u, eye), dot3(f, eye), 1];
  const t = 1 / Math.tan(b.fov / 2);
  const P = [t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0];
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let row = 0; row < 4; row++) { let s = 0; for (let k = 0; k < 4; k++) s += P[k * 4 + row] * V[c * 4 + k]; out[c * 4 + row] = s; }
  return out;
}

const PRESETS = { persp: { yaw: -0.5, pitch: 0.66 }, top: { yaw: 0, pitch: 1.5607 }, front: { yaw: 0, pitch: 0.2 } };

function Scene3D({ p, model, sel, setSel, dark, coarse, wallMode, setWallMode, sceneRef, fitKey, compact }) {
  const wrap = useRef(null), canvas = useRef(null);
  const R = useRef(null);
  const [failed, setFailed] = useState(false);
  const [walking, setWalking] = useState(false);
  const [preset, setPreset] = useState('persp');
  const L = useRef({});
  L.current = { p, model, sel, setSel, dark, wallMode };

  if (!R.current) {
    R.current = {
      cam: { walk: false, yaw: PRESETS.persp.yaw, pitch: PRESETS.persp.pitch, dist: 1200, tx: 250, ty: 40, tz: 200, ex: 0, ez: 0, wyaw: 0, wpitch: -0.08 },
      mesh: null, sig: '', dirtyMesh: true, dirtySel: true, raf: 0, touched: false, w: 0, h: 0, keys: new Set(), last: 0, ext: null, extFor: null,
    };
  }
  const st = R.current;

  const camDir = () => ({ x: Math.sin(st.cam.yaw), y: Math.cos(st.cam.yaw) });
  const heightsNow = () => {
    const cur = L.current;
    if (st.extFor !== cur.model) { st.ext = S3.exteriorInfo(cur.model); st.extFor = cur.model; }
    return S3.wallHeights(cur.model, cur.p.height || 280, st.cam.walk ? 'full' : cur.wallMode, camDir(), (st.cam.pitch * 180) / Math.PI, st.ext);
  };

  const render = () => {
    const E = st.engine, cv = canvas.current;
    if (!E || !cv || !st.w || !st.h) return;
    const cur = L.current, { gl } = E;
    if (gl.isContextLost()) return;
    const heights = heightsNow(), sig = heights.join() + (st.cam.walk ? 'w' : '');
    if (st.dirtyMesh || sig !== st.sig) {
      st.mesh = S3.build(cur.p, cur.model, { mode: st.cam.walk ? 'full' : cur.wallMode, heights, dark: cur.dark });
      E.upload('solid', st.mesh.solid); E.upload('alpha', st.mesh.alpha); E.upload('lines', st.mesh.lines);
      st.sig = sig; st.dirtyMesh = false; st.dirtySel = true;
    }
    if (st.dirtySel) {
      const hl = S3.highlight(cur.sel, st.mesh.picks, cur.model);
      E.upload('selF', hl.floor); E.upload('selA', hl.alpha); E.upload('selL', hl.lines); st.dirtySel = false;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2), pw = Math.round(st.w * dpr), ph = Math.round(st.h * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
    gl.viewport(0, 0, pw, ph);
    gl.clearColor(0, 0, 0, 0);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const b = basis(st.cam);
    const near = st.cam.walk ? 6 : clamp(st.cam.dist * 0.04, 8, 400), far = st.cam.walk ? 12000 : st.cam.dist * 5 + 6000;
    gl.uniformMatrix4fv(E.loc.vp, false, viewProj(b, st.w / st.h, near, far));
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    E.draw('solid', gl.TRIANGLES);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    E.draw('lines', gl.LINES);
    E.draw('alpha', gl.TRIANGLES);
    E.draw('selF', gl.TRIANGLES);
    gl.disable(gl.DEPTH_TEST);
    E.draw('selA', gl.TRIANGLES);
    E.draw('selL', gl.LINES);
  };

  const step = (now) => {
    st.raf = 0;
    if (st.cam.walk && st.keys.size) {
      const dt = Math.min(0.05, (now - (st.last || now)) / 1000 || 0.016);
      walkBy(dt);
      st.last = now;
      render(); schedule();
      return;
    }
    st.last = 0;
    render();
  };
  const schedule = () => { if (!st.raf) st.raf = requestAnimationFrame(step); };

  /* ---------- gezinti ---------- */
  const blocked = (x, z) => {
    const cur = L.current.p;
    return cur.walls.some((w) => {
      const q = G.project({ x, y: z }, w.a, w.b);
      if (q.d > w.t / 2 + 14) return false;
      return !cur.openings.some((o) => o.wall === w.id && o.type === 'door' && Math.abs(q.u - o.pos) < o.w / 2 - 6);
    });
  };
  const moveEye = (dx, dz) => {
    const c = st.cam, free = blocked(c.ex, c.ez);
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 8));
    for (let i = 0; i < n; i++) {
      const sx = dx / n, sz = dz / n;
      if (free || !blocked(c.ex + sx, c.ez + sz)) { c.ex += sx; c.ez += sz; } else if (!blocked(c.ex + sx, c.ez)) c.ex += sx; else if (!blocked(c.ex, c.ez + sz)) c.ez += sz;
    }
  };
  const walkBy = (dt) => {
    const k = st.keys, c = st.cam;
    const fwd = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0);
    const side = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0);
    const turn = (k.has('arrowleft') ? 1 : 0) - (k.has('arrowright') ? 1 : 0);
    c.wyaw += turn * dt * 1.9;
    const sp = (k.has('shift') ? 360 : 180) * dt;
    const sy = Math.sin(c.wyaw), cy = Math.cos(c.wyaw);
    if (fwd || side) moveEye((-sy * fwd + cy * side) * sp, (-cy * fwd - sy * side) * sp);
  };
  const startWalk = () => {
    const cur = L.current;
    const room = cur.model.rooms.slice().sort((a, b) => b.net - a.net)[0];
    const b = M.bounds(cur.p, cur.model.graph) || { cx: 250, cy: 200 };
    const mid = room ? room.label : { x: b.cx, y: b.cy };
    let at = room ? room.label : { x: b.cx, y: b.cy + 100 };
    if (room) {
      const tall = cur.p.items.filter((it) => { const def = MP.defOf(it.kind), r = S3.itemRange(MP.drawItem(it.kind, it.w, it.h, it.z || def.z), it); return r.lo < 150 && r.hi > 120; });
      let score = -1;
      room.inner.forEach((v) => {
        const gap = Math.hypot(mid.x - v.x, mid.y - v.y); if (gap < 120) return;
        const q = { x: v.x + ((mid.x - v.x) / gap) * 70, y: v.y + ((mid.y - v.y) / gap) * 70 };
        if (gap <= score || !G.insideRoom(q, room) || tall.some((it) => { const r = G.aabb(it); return q.x > r.l - 20 && q.x < r.r + 20 && q.y > r.t - 20 && q.y < r.b + 20; })) return;
        score = gap; at = q;
      });
    }
    const c = st.cam;
    c.walk = true; c.ex = at.x; c.ez = at.y; c.wpitch = -0.2;
    c.wyaw = Math.hypot(mid.x - at.x, mid.y - at.y) > 1 ? Math.atan2(at.x - mid.x, at.y - mid.y) : 0;
    st.keys.clear(); setWalking(true); st.dirtyMesh = true; schedule();
    if (wrap.current) wrap.current.focus({ preventScroll: true });
  };
  const stopWalk = () => { st.cam.walk = false; st.keys.clear(); setWalking(false); st.dirtyMesh = true; schedule(); };

  /* ---------- kadraj ---------- */
  const fit = () => {
    if (!st.w || !st.h) return;
    const cur = L.current, c = st.cam;
    const b = M.bounds(cur.p, cur.model.graph) || { x0: 0, y0: 0, x1: 500, y1: 400, cx: 250, cy: 200 };
    const top = c.pitch > 1.2;
    const H = cur.p.walls.length ? (cur.wallMode === 'full' ? cur.p.height : 120) : 80;
    c.tx = b.cx; c.tz = b.cy; c.ty = top ? 0 : H * 0.3;
    const { r, u, f } = basis(c);
    const tv = Math.tan(FOV / 2), th = tv * (st.w / st.h);
    let need = 300;
    [b.x0, b.x1].forEach((x) => [b.y0, b.y1].forEach((z) => [0, H].forEach((y) => {
      const q = [x - c.tx, y - c.ty, z - c.tz], depth = dot3(q, f);
      need = Math.max(need, Math.abs(dot3(q, r)) / th - depth, Math.abs(dot3(q, u)) / (tv * 0.84) - depth);
    })));
    c.dist = need * 1.06;
    st.touched = false;
    schedule();
  };
  const applyPreset = (id) => {
    if (st.cam.walk) stopWalk();
    Object.assign(st.cam, PRESETS[id]);
    setPreset(id); st.dirtyMesh = true; fit();
  };

  const screenshot = (done) => {
    const cv = canvas.current;
    if (!st.engine || !cv) { done(null); return; }
    render();
    const out = document.createElement('canvas');
    out.width = cv.width; out.height = cv.height;
    const g = out.getContext('2d');
    g.fillStyle = L.current.dark ? '#17181b' : '#eef0f3';
    g.fillRect(0, 0, out.width, out.height);
    g.drawImage(cv, 0, 0);
    out.toBlob(done, 'image/png');
  };

  /* ---------- kurulum ---------- */
  useEffect(() => {
    const cv = canvas.current, el = wrap.current;
    if (!cv) return undefined;
    const init = () => {
      try { st.engine = makeGL(cv); } catch (e) { console.error(e); st.engine = null; }
      if (!st.engine) setFailed(true);
      st.dirtyMesh = true; st.dirtySel = true;
    };
    init();
    const lost = (e) => { e.preventDefault(); st.engine = null; };
    const restored = () => { init(); schedule(); };
    cv.addEventListener('webglcontextlost', lost); cv.addEventListener('webglcontextrestored', restored);
    const resize = () => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      st.w = Math.round(r.width); st.h = Math.round(r.height);
      if (!st.touched) fit(); else schedule();
      render();
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(el);
    return () => {
      ro.disconnect();
      cv.removeEventListener('webglcontextlost', lost); cv.removeEventListener('webglcontextrestored', restored);
      if (st.raf) cancelAnimationFrame(st.raf);
      st.raf = 0; st.engine = null; st.keys.clear(); st.cam.walk = false;
    };
  }, []); // eslint-disable-line

  useEffect(() => { st.dirtyMesh = true; if (!st.touched && !st.cam.walk) fit(); else schedule(); }, [p, model, dark, wallMode]); // eslint-disable-line
  useEffect(() => { st.dirtySel = true; schedule(); }, [sel]); // eslint-disable-line
  const firstFit = useRef(true);
  useEffect(() => { if (firstFit.current) { firstFit.current = false; return; } fit(); }, [fitKey]); // eslint-disable-line

  useEffect(() => {
    if (!sceneRef) return undefined;
    sceneRef.current = {
      fit,
      screenshot,
      key: (e) => {
        if (!st.cam.walk) return false;
        const k = e.key.toLowerCase();
        if (k === 'escape') { stopWalk(); return true; }
        if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) { st.keys.add(k); schedule(); return true; }
        return false;
      },
    };
    return () => { sceneRef.current = null; };
  });
  useEffect(() => {
    const up = (e) => { st.keys.delete((e.key || '').toLowerCase()); };
    const clear = () => st.keys.clear();
    window.addEventListener('keyup', up); window.addEventListener('blur', clear);
    return () => { window.removeEventListener('keyup', up); window.removeEventListener('blur', clear); };
  }, []); // eslint-disable-line

  /* ---------- işaretçi ---------- */
  const pts = useRef(new Map());
  const gest = useRef(null);
  const pan = (dx, dy) => {
    const c = st.cam, k = (2 * c.dist * Math.tan(FOV / 2)) / st.h;
    const sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), squash = 1 / Math.max(0.45, Math.sin(c.pitch));
    c.tx += -cy * dx * k - sy * dy * k * squash;
    c.tz += sy * dx * k - cy * dy * k * squash;
  };
  const zoom = (f) => {
    const c = st.cam;
    if (c.walk) { const m = (1 - f) * 220; moveEye(-Math.sin(c.wyaw) * m, -Math.cos(c.wyaw) * m); } else c.dist = clamp(c.dist * f, 120, 40000);
    st.touched = true; schedule();
  };
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return undefined;
    const wheel = (e) => { e.preventDefault(); const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; zoom(Math.exp(dy * (e.ctrlKey ? 0.012 : 0.0014))); };
    cv.addEventListener('wheel', wheel, { passive: false });
    return () => cv.removeEventListener('wheel', wheel);
  }, []); // eslint-disable-line

  const onDown = (e) => {
    try { canvas.current.setPointerCapture(e.pointerId); } catch (err) { /* yoksay */ }
    if (wrap.current) wrap.current.focus({ preventScroll: true });
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.current.size === 2) {
      const [a, b] = [...pts.current.values()];
      gest.current = { type: 'two', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      return;
    }
    gest.current = { type: e.button === 2 || e.button === 1 || e.shiftKey ? 'pan' : 'orbit', x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
  };
  const onMove = (e) => {
    if (!pts.current.has(e.pointerId)) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gest.current; if (!g) return;
    const c = st.cam;
    if (g.type === 'two') {
      if (pts.current.size < 2) return;
      const [a, b] = [...pts.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      zoom(g.d / d);
      if (!c.walk) pan(mx - g.mx, my - g.my);
      g.d = d; g.mx = mx; g.my = my; schedule();
      return;
    }
    if (!g.moved && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < (coarse ? 7 : 4)) return;
    g.moved = true; st.touched = true;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    g.x = e.clientX; g.y = e.clientY;
    if (c.walk) { c.wyaw += dx * 0.0042; c.wpitch = clamp(c.wpitch + dy * 0.0035, -1.2, 1.2); } else if (g.type === 'pan') pan(dx, dy);
    else {
      c.yaw -= dx * 0.0068; c.pitch = clamp(c.pitch + dy * 0.0058, 0.05, 1.5607);
      if (preset) setPreset(null);
    }
    schedule();
  };
  const onUp = (e) => {
    if (!pts.current.delete(e.pointerId)) return;
    const g = gest.current;
    if (pts.current.size) { if (g && g.type === 'two') gest.current = { type: 'none', moved: true }; return; }
    gest.current = null;
    if (!g || g.moved || g.type === 'two' || g.type === 'none' || e.type === 'pointercancel' || e.button === 2 || !st.mesh) return;
    const rc = canvas.current.getBoundingClientRect(), b = basis(st.cam);
    const nx = ((e.clientX - rc.left) / rc.width) * 2 - 1, ny = 1 - ((e.clientY - rc.top) / rc.height) * 2;
    const tv = Math.tan(b.fov / 2), th = tv * (rc.width / rc.height);
    const dir = [0, 1, 2].map((i) => b.f[i] + b.r[i] * nx * th + b.u[i] * ny * tv);
    const len = Math.hypot(...dir), d = dir.map((v) => v / len);
    const hit = S3.pickRay(b.eye, d, st.mesh.picks);
    if (hit) { L.current.setSel({ ids: [hit.id] }); return; }
    if (d[1] < -1e-4) {
      const t = -b.eye[1] / d[1], q = { x: b.eye[0] + d[0] * t, y: b.eye[2] + d[2] * t };
      L.current.setSel(L.current.model.rooms.some((r) => G.insideRoom(q, r)) ? { room: q } : null);
    } else L.current.setSel(null);
  };

  const hold = (key) => ({
    onPointerDown: (e) => { e.preventDefault(); st.keys.add(key); schedule(); },
    onPointerUp: () => st.keys.delete(key), onPointerLeave: () => st.keys.delete(key), onPointerCancel: () => st.keys.delete(key),
  });
  const shot = () => screenshot((blob) => { if (blob) UI.downloadBlob(blob, UI.slug(L.current.p.name) + '-3d.png'); });

  return (
    <div className={'pane scene3d' + (walking ? ' walking' : '') + (dark ? ' is-dark' : '')} ref={wrap} tabIndex={-1}>
      <canvas ref={canvas} role="img" aria-label="3D oda görünümü" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onContextMenu={(e) => e.preventDefault()}
        onDoubleClick={() => { if (!st.cam.walk) fit(); }} />
      {failed && <div className="scene-fail glass"><b>3D görünüm açılamadı</b><p>Tarayıcınızda WebGL kapalı ya da desteklenmiyor. 2D plan sorunsuz çalışmaya devam eder.</p></div>}
      {!failed && !p.walls.length && !p.items.length && <div className="scene-empty glass">2D planda duvar çizdikçe burada yükselir.</div>}
      {walking && (
        <>
          <div className="walk-tip glass">{coarse ? 'Sürükleyerek çevrenize bakın' : 'Sürükleyerek bakın, W A S D ya da ok tuşlarıyla yürüyün'}</div>
          {coarse && (
            <div className="walk-pad glass">
              <button className="ibtn up" aria-label="İleri yürü" {...hold('w')}><Icon n="chevron" size={22} /></button>
              <button className="ibtn left" aria-label="Sola dön" {...hold('arrowleft')}><Icon n="chevron" size={22} /></button>
              <button className="ibtn down" aria-label="Geri yürü" {...hold('s')}><Icon n="chevron" size={22} /></button>
              <button className="ibtn right" aria-label="Sağa dön" {...hold('arrowright')}><Icon n="chevron" size={22} /></button>
            </div>
          )}
        </>
      )}
      {!failed && (
        <div className={'scene-ctl' + (compact ? ' compact' : '')}>
          {walking ? (
            <div className="glass seg-bar"><button className="tbtn on" onClick={stopWalk}><Icon n="x" size={18} /><b>Gezintiden çık</b></button><button className="tbtn" onClick={shot} aria-label="3D görüntüyü PNG olarak indir" title="Görüntüyü indir"><Icon n="camera" size={18} /></button></div>
          ) : (
            <>
              <div className="glass seg-bar" role="toolbar" aria-label="Kamera">
                <button className={'tbtn' + (preset === 'persp' ? ' on' : '')} onClick={() => applyPreset('persp')} title="Perspektif görünüm"><Icon n="cube" size={18} /><span>Perspektif</span></button>
                <button className={'tbtn' + (preset === 'top' ? ' on' : '')} onClick={() => applyPreset('top')} title="Üstten görünüm"><Icon n="plan" size={18} /><span>Üstten</span></button>
                <button className={'tbtn' + (preset === 'front' ? ' on' : '')} onClick={() => applyPreset('front')} title="Önden görünüm"><Icon n="orbit" size={18} /><span>Önden</span></button>
                <button className="tbtn" onClick={startWalk} title="Göz hizasında gezin"><Icon n="walk" size={18} /><span>Gez</span></button>
                <span className="vsep" />
                <button className="tbtn" onClick={fit} aria-label="Kadraja sığdır" title="Kadraja sığdır"><Icon n="fit" size={18} /></button>
                <button className="tbtn" onClick={shot} aria-label="3D görüntüyü PNG olarak indir" title="Görüntüyü indir"><Icon n="camera" size={18} /></button>
              </div>
              <div className="glass seg-bar walls-mode" role="radiogroup" aria-label="3D duvar görünümü">
                {[['auto', 'Akıllı duvar', 'Kameraya bakan duvarlar alçalır'], ['full', 'Tam boy', 'Tüm duvarlar tavana kadar'], ['low', 'Alçak', 'Tüm duvarlar bel hizasında']].map(([v, l, t]) => (
                  <button key={v} role="radio" aria-checked={wallMode === v} className={'tbtn' + (wallMode === v ? ' on' : '')} onClick={() => setWallMode(v)} title={t}>{l}</button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

Object.assign(UI, { Scene3D });
})();
