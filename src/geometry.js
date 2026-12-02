/* Mikro Plan · geometri (saf JavaScript, birim: cm)
   Duvar ağı, köşe birleşimleri, otomatik oda bulma, yakalama ve çakışma hesapları. */
(function (root) {
'use strict';
const MP = root.MP || (root.MP = {});

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const add = (a, b, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k });
const cross = (a, b) => a.x * b.y - a.y * b.x;
const dot = (a, b) => a.x * b.x + a.y * b.y;
const unit = (v) => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; };
const nL = (d) => ({ x: -d.y, y: d.x });
const wallLen = (w) => dist(w.a, w.b);
const wallDir = (w) => unit(sub(w.b, w.a));
const wallPoint = (w, u) => add(w.a, wallDir(w), u);

/* noktayı doğru parçasına izdüşür: u = a'dan itibaren cm (parça içine sıkıştırılmış) */
function project(p, a, b) {
  const L = dist(a, b);
  if (L < 1e-6) return { u: 0, raw: 0, d: dist(p, a), x: a.x, y: a.y };
  const d = { x: (b.x - a.x) / L, y: (b.y - a.y) / L };
  const raw = (p.x - a.x) * d.x + (p.y - a.y) * d.y;
  const u = clamp(raw, 0, L);
  const x = a.x + d.x * u, y = a.y + d.y * u;
  return { u, raw, d: Math.hypot(p.x - x, p.y - y), x, y };
}
/* iki doğrunun kesişimi: p + s·r = q + v·e */
function lineHit(p, r, q, e) {
  const den = cross(r, e);
  if (Math.abs(den) < 1e-9) return null;
  const qp = sub(q, p);
  const s = cross(qp, e) / den, v = cross(qp, r) / den;
  return { s, v, x: p.x + r.x * s, y: p.y + r.y * s };
}

/* ---------- duvar ağı ---------- */
const NODE_TOL = 2;
function buildGraph(walls) {
  const nodes = [];
  const nodeAt = (p) => {
    for (let i = 0; i < nodes.length; i++) if (Math.abs(nodes[i].x - p.x) <= NODE_TOL && Math.abs(nodes[i].y - p.y) <= NODE_TOL) return i;
    nodes.push({ x: p.x, y: p.y });
    return nodes.length - 1;
  };
  walls.forEach((w) => { nodeAt(w.a); nodeAt(w.b); });
  const edges = [], seen = new Map();
  walls.forEach((w) => {
    const L = wallLen(w);
    if (L < NODE_TOL) return;
    const d = wallDir(w), cuts = [0, L];
    walls.forEach((v) => {
      if (v === w) return;
      [v.a, v.b].forEach((e) => {
        const q = project(e, w.a, w.b);
        if (q.d <= NODE_TOL && q.u > NODE_TOL && q.u < L - NODE_TOL) cuts.push(q.u);
      });
      const M = wallLen(v);
      if (M < NODE_TOL) return;
      const h = lineHit(w.a, d, v.a, wallDir(v));
      if (h && h.s > NODE_TOL && h.s < L - NODE_TOL && h.v > NODE_TOL && h.v < M - NODE_TOL) cuts.push(h.s);
    });
    cuts.sort((x, y) => x - y);
    let s0 = 0, n0 = nodeAt(w.a);
    for (let i = 1; i < cuts.length; i++) {
      const s1 = cuts[i];
      const n1 = nodeAt(i === cuts.length - 1 ? w.b : add(w.a, d, s1));
      if (n1 === n0) continue;
      const key = Math.min(n0, n1) + ':' + Math.max(n0, n1);
      if (seen.has(key)) {
        const e = edges[seen.get(key)];
        if (w.t > e.t) e.t = w.t;
      } else {
        seen.set(key, edges.length);
        edges.push({ a: n0, b: n1, wall: w.id, s0, s1, t: w.t });
      }
      n0 = n1; s0 = s1;
    }
  });
  const adj = nodes.map(() => []);
  edges.forEach((e, i) => { adj[e.a].push(i); adj[e.b].push(i); });
  return { nodes, edges, adj };
}

/* her kenar için gönyeli köşe noktaları. Çokgen: A.r, A.c, A.l, B.r, B.c, B.l */
function joinEdges(g) {
  const ends = g.edges.map(() => ({ A: {}, B: {} }));
  g.nodes.forEach((N, ni) => {
    const inc = g.adj[ni].map((ei) => {
      const e = g.edges[ei], atA = e.a === ni, O = g.nodes[atA ? e.b : e.a];
      const d = unit(sub(O, N));
      return { end: ends[ei][atA ? 'A' : 'B'], d, h: e.t / 2, ang: Math.atan2(d.y, d.x) };
    }).sort((p, q) => p.ang - q.ang);
    inc.forEach((c) => { c.end.c = { x: N.x, y: N.y }; });
    if (inc.length === 1) {
      const c = inc[0];
      c.end.l = add(N, nL(c.d), c.h); c.end.r = add(N, nL(c.d), -c.h);
      return;
    }
    for (let i = 0; i < inc.length; i++) {
      const cur = inc[i], nxt = inc[(i + 1) % inc.length];
      const p1 = add(N, nL(cur.d), cur.h), p2 = add(N, nL(nxt.d), -nxt.h);
      const hit = Math.abs(cross(cur.d, nxt.d)) > 0.06 ? lineHit(p1, cur.d, p2, nxt.d) : null;
      if (hit && dist(hit, N) <= 4 * Math.max(cur.h, nxt.h)) { cur.end.l = { x: hit.x, y: hit.y }; nxt.end.r = { x: hit.x, y: hit.y }; }
      else { cur.end.l = p1; nxt.end.r = p2; }
    }
  });
  return g.edges.map((e, i) => {
    const A = ends[i].A, B = ends[i].B, a = g.nodes[e.a], b = g.nodes[e.b];
    return { ...e, i, A, B, pa: a, pb: b, d: unit(sub(b, a)), len: dist(a, b), poly: [A.r, A.c, A.l, B.r, B.c, B.l] };
  });
}

/* kenar üzerinde [u0,u1] aralığına karşılık gelen duvar parçası çokgeni */
function edgeRange(je) {
  const pr = (p) => (p.x - je.pa.x) * je.d.x + (p.y - je.pa.y) * je.d.y;
  return {
    lo: Math.max(pr(je.A.l), pr(je.A.r), 0), hi: Math.min(pr(je.B.l), pr(je.B.r), je.len),
  };
}
function edgePiece(je, u0, u1, atStart, atEnd) {
  const n = nL(je.d), h = je.t / 2;
  const side = (u, k) => add(add(je.pa, je.d, u), n, h * k);
  const head = atStart ? [je.A.r, je.A.c, je.A.l] : [side(u0, -1), side(u0, 1)];
  const tail = atEnd ? [je.B.r, je.B.c, je.B.l] : [side(u1, 1), side(u1, -1)];
  return head.concat(tail);
}

/* ---------- çokgenler ---------- */
function area(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a.x * b.y - b.x * a.y; }
  return s / 2;
}
function pointInPoly(p, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
/* her kenarı kendi yüzüne doğru (nL yönü) yarım kalınlık kadar kaydır */
function offsetPoly(pts, halves) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], prev = pts[(i - 1 + n) % n], next = pts[(i + 1) % n];
    const d0 = unit(sub(p, prev)), d1 = unit(sub(next, p));
    const h0 = halves[(i - 1 + n) % n], h1 = halves[i];
    const q0 = add(p, nL(d0), h0), q1 = add(p, nL(d1), h1);
    const hit = Math.abs(cross(d0, d1)) > 0.06 ? lineHit(q0, d0, q1, d1) : null;
    if (hit && dist(hit, p) <= 6 * Math.max(h0, h1, 1)) out.push({ x: hit.x, y: hit.y });
    else if (dist(q0, q1) < 0.01) out.push(q0);
    else out.push(q0, q1);
  }
  return out;
}

function bridges(g) {
  const num = g.nodes.map(() => -1), low = g.nodes.map(() => 0), out = new Set();
  let t = 0;
  const visit = (root) => {
    const stack = [{ v: root, via: -1, i: 0 }];
    num[root] = low[root] = t++;
    while (stack.length) {
      const f = stack[stack.length - 1];
      if (f.i < g.adj[f.v].length) {
        const ei = g.adj[f.v][f.i++];
        if (ei === f.via) continue;
        const e = g.edges[ei], to = e.a === f.v ? e.b : e.a;
        if (num[to] === -1) { num[to] = low[to] = t++; stack.push({ v: to, via: ei, i: 0 }); }
        else low[f.v] = Math.min(low[f.v], num[to]);
      } else {
        stack.pop();
        const par = stack[stack.length - 1];
        if (par) { low[par.v] = Math.min(low[par.v], low[f.v]); if (low[f.v] > num[par.v]) out.add(f.via); }
      }
    }
  };
  g.nodes.forEach((_, i) => { if (num[i] === -1) visit(i); });
  return out;
}

/* kapalı duvar döngüleri = odalar */
function findRooms(g) {
  const dead = bridges(g);
  const nbr = g.nodes.map(() => []);
  g.edges.forEach((e, i) => { if (!dead.has(i)) { nbr[e.a].push({ to: e.b, t: e.t }); nbr[e.b].push({ to: e.a, t: e.t }); } });
  nbr.forEach((list, v) => {
    const N = g.nodes[v];
    list.forEach((x) => { x.ang = Math.atan2(g.nodes[x.to].y - N.y, g.nodes[x.to].x - N.x); });
    list.sort((p, q) => p.ang - q.ang);
  });
  const comp = g.nodes.map(() => -1);
  let nc = 0;
  nbr.forEach((l, v) => {
    if (comp[v] !== -1 || !l.length) return;
    const st = [v]; comp[v] = nc;
    while (st.length) { const x = st.pop(); nbr[x].forEach((y) => { if (comp[y.to] === -1) { comp[y.to] = nc; st.push(y.to); } }); }
    nc++;
  });
  const used = new Set(), faces = [];
  nbr.forEach((list, v0) => list.forEach((first) => {
    if (used.has(v0 + '>' + first.to)) return;
    const ids = [], halves = [];
    let u = v0, v = first.to, t = first.t, guard = 0;
    while (!used.has(u + '>' + v) && guard++ < 5000) {
      used.add(u + '>' + v); ids.push(u); halves.push(t / 2);
      const l = nbr[v], k = l.findIndex((x) => x.to === u), nx = l[(k - 1 + l.length) % l.length];
      u = v; v = nx.to; t = nx.t;
    }
    const pts = ids.map((i) => g.nodes[i]);
    faces.push({ ids, pts, halves, a: area(pts), comp: comp[v0] });
  }));
  const rooms = faces.filter((f) => f.a > 100).map((f) => ({ pts: f.pts, ids: f.ids, comp: f.comp, gross: f.a, inner: offsetPoly(f.pts, f.halves), holes: [] }));
  faces.filter((f) => f.a < -100).forEach((o) => {
    let best = null;
    rooms.forEach((r) => {
      if (r.comp !== o.comp && pointInPoly(o.pts[0], r.pts) && (!best || r.gross < best.gross)) best = r;
    });
    if (best) best.holes.push({ pts: o.pts, inner: offsetPoly(o.pts, o.halves) });
  });
  rooms.forEach((r) => {
    const holeA = r.holes.reduce((s, h) => s + Math.abs(area(h.inner)), 0);
    r.net = Math.max(0, area(r.inner) - holeA);
    r.perim = r.inner.reduce((s, p, i) => s + dist(p, r.inner[(i + 1) % r.inner.length]), 0);
    r.label = labelPoint(r);
  });
  rooms.sort((p, q) => Math.round(p.label.y / 100) - Math.round(q.label.y / 100) || p.label.x - q.label.x);
  return rooms;
}
function insideRoom(p, r) { return pointInPoly(p, r.pts) && !r.holes.some((h) => pointInPoly(p, h.pts)); }
function labelPoint(r) {
  const xs = r.inner.map((p) => p.x), ys = r.inner.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  let best = { x: cx, y: cy }, score = -Infinity;
  const rings = [r.inner, ...r.holes.map((h) => h.inner)];
  for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) {
    const p = { x: x0 + ((x1 - x0) * i) / 16, y: y0 + ((y1 - y0) * j) / 16 };
    if (!insideRoom(p, r)) continue;
    let m = Infinity;
    rings.forEach((ring) => ring.forEach((a, k) => { m = Math.min(m, project(p, a, ring[(k + 1) % ring.length]).d); }));
    const s = m - 0.04 * Math.hypot(p.x - cx, p.y - cy);
    if (s > score) { score = s; best = p; }
  }
  return best;
}

/* ---------- çakışık duvarları birleştirme ---------- */
function mergeCollinear(walls, openings) {
  let W = walls.slice(), O = openings.slice();
  const dropped = [];
  let again = true;
  while (again) {
    again = false;
    for (let i = 0; i < W.length && !again; i++) {
      const A = W[i], La = wallLen(A), d = wallDir(A);
      if (La < NODE_TOL) continue;
      for (let j = i + 1; j < W.length && !again; j++) {
        const B = W[j];
        if (wallLen(B) < NODE_TOL || Math.abs(cross(d, wallDir(B))) > 0.012) continue;
        if (Math.abs(cross(d, sub(B.a, A.a))) > 3 || Math.abs(cross(d, sub(B.b, A.a))) > 3) continue;
        const p0 = dot(sub(B.a, A.a), d), p1 = dot(sub(B.b, A.a), d);
        const lo = Math.min(p0, p1), hi = Math.max(p0, p1);
        if (Math.min(La, hi) - Math.max(0, lo) <= 3) continue;
        const nlo = Math.min(0, lo), nhi = Math.max(La, hi);
        const merged = { ...A, a: add(A.a, d, nlo), b: add(A.a, d, nhi), t: Math.max(A.t, B.t) };
        const flipped = dot(d, wallDir(B)) < 0;
        const mine = O.filter((o) => o.wall === A.id).map((o) => ({ ...o, pos: o.pos - nlo }));
        const theirs = [];
        O.filter((o) => o.wall === B.id).forEach((o) => {
          const pos = dot(sub(wallPoint(B, o.pos), A.a), d) - nlo;
          const m = { ...o, wall: A.id, pos };
          if (flipped) { m.side = -(o.side || 1); m.hinge = o.hinge === 'end' ? 'start' : 'end'; }
          const clash = mine.some((q) => Math.abs(q.pos - pos) < (q.w + m.w) / 2 - 2);
          if (clash) dropped.push(m); else theirs.push(m);
        });
        O = O.filter((o) => o.wall !== A.id && o.wall !== B.id).concat(mine, theirs);
        W[i] = merged; W.splice(j, 1);
        again = true;
      }
    }
  }
  return { walls: W, openings: O, dropped };
}

/* ---------- duvar çizerken yakalama ---------- */
function snapPoint(p, walls, o) {
  const tol = o.tol || 10, from = o.from || null, grid = o.grid || 1;
  if (!o.enabled) return { x: Math.round(p.x), y: Math.round(p.y), type: 'free', guides: [] };
  let best = null;
  walls.forEach((w) => [w.a, w.b].forEach((e) => { const d = dist(p, e); if (d <= tol && (!best || d < best.d)) best = { x: e.x, y: e.y, d, type: 'node', guides: [] }; }));
  if (best) return best;
  let ang = null;
  if (from) {
    const a = Math.atan2(p.y - from.y, p.x - from.x) * 180 / Math.PI, near = Math.round(a / 45) * 45;
    if (o.ortho || Math.abs(a - near) < 5) ang = near * Math.PI / 180;
  }
  let on = null;
  walls.forEach((w) => {
    const q = project(p, w.a, w.b);
    if (q.d <= tol && (!on || q.d < on.q.d)) on = { w, q };
  });
  const dir = ang === null ? null : { x: Math.cos(ang), y: Math.sin(ang) };
  if (on) {
    if (dir) {
      const h = lineHit(from, dir, on.w.a, wallDir(on.w));
      if (h && h.s > 0 && h.v >= -0.5 && h.v <= wallLen(on.w) + 0.5 && dist(h, p) <= tol * 1.6) return { x: h.x, y: h.y, type: 'wall', guides: [] };
    }
    const u = clamp(Math.round(on.q.u / grid) * grid, 0, wallLen(on.w));
    const s = wallPoint(on.w, u);
    return { x: s.x, y: s.y, type: 'wall', guides: [] };
  }
  const guides = [];
  const ends = [];
  walls.forEach((w) => ends.push(w.a, w.b));
  if (from) ends.push(from);
  if (dir) {
    const len = dot(sub(p, from), dir);
    let s = Math.max(0, Math.round(len / grid) * grid), q = add(from, dir, s), gd = tol;
    ends.forEach((e) => {
      ['x', 'y'].forEach((k) => {
        if (Math.abs(dir[k]) < 0.3) return;
        const t = (e[k] - from[k]) / dir[k];
        if (t > 1 && Math.abs(t - len) < gd) { gd = Math.abs(t - len); q = add(from, dir, t); guides.length = 0; guides.push({ a: e, b: q }); }
      });
    });
    return { x: q.x, y: q.y, type: 'angle', guides };
  }
  let x = Math.round(p.x / grid) * grid, y = Math.round(p.y / grid) * grid, gx = null, gy = null, bx = tol, by = tol;
  ends.forEach((e) => {
    if (Math.abs(e.x - p.x) < bx) { bx = Math.abs(e.x - p.x); x = e.x; gx = e; }
    if (Math.abs(e.y - p.y) < by) { by = Math.abs(e.y - p.y); y = e.y; gy = e; }
  });
  if (gx) guides.push({ a: gx, b: { x, y } });
  if (gy) guides.push({ a: gy, b: { x, y } });
  return { x, y, type: 'grid', guides };
}

function nearestWall(walls, p) {
  let best = null;
  walls.forEach((w) => {
    const q = project(p, w.a, w.b), d = Math.max(0, q.d - w.t / 2);
    if (!best || d < best.d - 0.01 || (Math.abs(d - best.d) <= 0.01 && q.d < best.q.d)) best = { wall: w, q, d };
  });
  return best;
}

/* ---------- döndürülmüş dikdörtgenler ---------- */
function corners(o, shrink = 0) {
  const cx = o.x + o.w / 2, cy = o.y + o.h / 2, t = (o.rot || 0) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
  const hw = Math.max(0.5, o.w / 2 - shrink), hh = Math.max(0.5, o.h / 2 - shrink);
  return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => ({ x: cx + x * c - y * s, y: cy + x * s + y * c }));
}
function aabb(o) {
  const t = (o.rot || 0) * Math.PI / 180, c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t));
  const ex = (o.w * c + o.h * s) / 2, ey = (o.w * s + o.h * c) / 2, cx = o.x + o.w / 2, cy = o.y + o.h / 2;
  return { cx, cy, ex, ey, l: cx - ex, r: cx + ex, t: cy - ey, b: cy + ey };
}
function convexOverlap(P, Q) {
  const sets = [P, Q];
  for (let k = 0; k < 2; k++) {
    const S = sets[k];
    for (let i = 0; i < S.length; i++) {
      const ax = nL(sub(S[(i + 1) % S.length], S[i]));
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      P.forEach((p) => { const v = dot(p, ax); a0 = Math.min(a0, v); a1 = Math.max(a1, v); });
      Q.forEach((p) => { const v = dot(p, ax); b0 = Math.min(b0, v); b1 = Math.max(b1, v); });
      if (a1 <= b0 + 1e-6 || b1 <= a0 + 1e-6) return false;
    }
  }
  return true;
}
function wallRect(w, grow = 0) {
  const d = wallDir(w), n = nL(d), h = w.t / 2 + grow;
  return [add(w.a, n, -h), add(w.b, n, -h), add(w.b, n, h), add(w.a, n, h)];
}

MP.geo = {
  clamp, dist, sub, add, cross, dot, unit, nL, wallLen, wallDir, wallPoint, project, lineHit,
  buildGraph, joinEdges, edgeRange, edgePiece, area, pointInPoly, offsetPoly, findRooms, insideRoom,
  mergeCollinear, snapPoint, nearestWall, corners, aabb, convexOverlap, wallRect,
};
})(typeof window !== 'undefined' ? window : globalThis);
