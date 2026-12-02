/* Mikro Plan · 3D sahne geometrisi (saf JavaScript)
   Plan (x, y) → dünya (X = x, Y = yükseklik, Z = y). Köşe biçimi: konum(3), normal(3), renk(4).
   Normali sıfır olan köşeler ışıklandırılmaz (çizgiler, lambalar). */
(function (root) {
'use strict';
const MP = root.MP, G = MP.geo;

const PALETTE = {
  wood: '#c29a6b', wood2: '#8a6644', white: '#f1f1f3', cream: '#ece5d8', fabric: '#8ea3c2', fabric2: '#a9b6cf', sand: '#d3c1a5', steel: '#bfc4cc',
  dark: '#4a4c54', black: '#2b2c30', green: '#7fa88a', leaf: '#5f9a63', leaf2: '#7cb26f', water: '#9cc9e0', red: '#c06a62', rug: '#cdbfae', gold: '#c9a55c',
  glass: '#a9d4f5', screen: '#26303f', marble: '#dedbd5', terracotta: '#bd7a55', mirror: '#cfe2ee', light: '#ffeebd', fire: '#ff8a2a', felt: '#2f7d55',
  skin: '#e0b79a', guide: '#4b9bff', wall: '#f2f0eb', grey: '#bfc2c8',
};
const ALPHA = { glass: 0.34, guide: 0.28 };
const UNLIT = { light: true, fire: true };
const FLOOR_RGB = { parquet: '#cdab7e', tile: '#c3d1d6', marble: '#dbd9d4', carpet: '#b9adc0', concrete: '#aeb0b2', deck: '#a98560', grass: '#95b985' };

const hexCache = new Map();
function rgb(hex) {
  let v = hexCache.get(hex);
  if (!v) { v = [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255]; hexCache.set(hex, v); }
  return v;
}
const col = (hex, a = 1) => { const c = rgb(hex); return [c[0], c[1], c[2], a]; };
const lighten = (c, k) => [c[0] + (1 - c[0]) * k, c[1] + (1 - c[1]) * k, c[2] + (1 - c[2]) * k, c[3]];
function partColor(name, base) {
  if (name === 'M') return col(PALETTE[base] || PALETTE.fabric);
  if (name === 'N') return lighten(col(PALETTE[base] || PALETTE.fabric), 0.2);
  return col(PALETTE[name] || PALETTE.grey, ALPHA[name] === undefined ? 1 : ALPHA[name]);
}

/* ---------- çokgen üçgenleme (kulak kesme) ---------- */
function cleanRing(pts) {
  const out = [];
  pts.forEach((p) => { const q = out[out.length - 1]; if (!q || Math.abs(q.x - p.x) > 0.05 || Math.abs(q.y - p.y) > 0.05) out.push(p); });
  while (out.length > 1 && Math.abs(out[0].x - out[out.length - 1].x) <= 0.05 && Math.abs(out[0].y - out[out.length - 1].y) <= 0.05) out.pop();
  return out;
}
const same = (p, q) => Math.abs(p.x - q.x) < 0.05 && Math.abs(p.y - q.y) < 0.05;
const tri2 = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
function triangulate(pts) {
  const n = pts.length, out = [];
  if (n < 3) return out;
  const idx = pts.map((_, i) => i);
  const sign = G.area(pts) >= 0 ? 1 : -1;
  let guard = 0;
  while (idx.length > 3 && guard++ < 4000) {
    let cut = -1;
    for (let i = 0; i < idx.length && cut < 0; i++) {
      const ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length];
      const a = pts[ia], b = pts[ib], c = pts[ic];
      const turn = tri2(a, b, c) * sign;
      if (turn < -1e-6) continue;
      if (turn <= 1e-6) { cut = i; break; }
      let blocked = false;
      for (const j of idx) {
        if (j === ia || j === ib || j === ic) continue;
        const q = pts[j];
        if (same(q, a) || same(q, b) || same(q, c)) continue;
        /* kenarın tam üstündeki köşe de kulağı engeller */
        if (tri2(a, b, q) * sign >= -1e-3 && tri2(b, c, q) * sign >= -1e-3 && tri2(c, a, q) * sign >= -1e-3) { blocked = true; break; }
      }
      if (!blocked) { out.push([ia, ib, ic]); cut = i; }
    }
    if (cut < 0) break;
    idx.splice(cut, 1);
  }
  for (let i = 1; i + 1 < idx.length; i++) out.push([idx[0], idx[i], idx[i + 1]]);
  return out;
}

/* ---------- köşe yazıcı ---------- */
function Mesh() {
  const solid = [], alpha = [], lines = [];
  const vert = (arr, x, y, z, nx, ny, nz, c) => arr.push(x, y, z, nx, ny, nz, c[0], c[1], c[2], c[3]);
  const bufFor = (c) => (c[3] < 0.999 ? alpha : solid);
  const tri = (c, a, b, d, n, arr) => {
    const t = arr || bufFor(c);
    vert(t, a[0], a[1], a[2], n[0], n[1], n[2], c); vert(t, b[0], b[1], b[2], n[0], n[1], n[2], c); vert(t, d[0], d[1], d[2], n[0], n[1], n[2], c);
  };
  const quad = (c, p0, p1, p2, p3, n, arr) => { tri(c, p0, p1, p2, n, arr); tri(c, p0, p2, p3, n, arr); };
  const line = (a, b, c) => { vert(lines, a[0], a[1], a[2], 0, 0, 0, c); vert(lines, b[0], b[1], b[2], 0, 0, 0, c); };
  /* düz çokgeni y yüksekliğine ser */
  const flat = (pts, y, c, unlit, arr) => {
    const ring = cleanRing(pts), n = unlit ? [0, 0, 0] : [0, 1, 0];
    triangulate(ring).forEach(([i, j, k]) => tri(c, [ring[i].x, y, ring[i].y], [ring[j].x, y, ring[j].y], [ring[k].x, y, ring[k].y], n, arr));
  };
  /* dikey prizma */
  const prism = (pts, y0, y1, c, o = {}) => {
    const ring = cleanRing(pts);
    if (ring.length < 3 || y1 - y0 < 0.05) return;
    const sign = G.area(ring) >= 0 ? 1 : -1;
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
      const nrm = o.unlit ? [0, 0, 0] : [(sign * dy) / l, 0, (-sign * dx) / l];
      quad(c, [a.x, y0, a.y], [b.x, y0, b.y], [b.x, y1, b.y], [a.x, y1, a.y], nrm);
    });
    flat(ring, y1, o.top || c, o.unlit, o.top ? bufFor(o.top) : null);
    if (y0 > 1) flat(ring, y0, c, o.unlit);
  };
  const outline = (pts, y0, y1, c) => {
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length];
      line([a.x, y1, a.y], [b.x, y1, b.y], c);
      line([a.x, y0, a.y], [b.x, y0, b.y], c);
      line([a.x, y0, a.y], [a.x, y1, a.y], c);
    });
  };
  /* elips tabanlı silindir ya da kesik koni: ring0 alt, ring1 üst */
  const round = (ring0, ring1, y0, y1, c, unlit, edge) => {
    const n = ring0.length;
    const normalAt = (i) => {
      if (unlit) return [0, 0, 0];
      const a = ring0[(i + n - 1) % n], b = ring0[(i + 1) % n], a1 = ring1[(i + n - 1) % n], b1 = ring1[(i + 1) % n];
      const base = Math.hypot(b.x - a.x, b.y - a.y) >= Math.hypot(b1.x - a1.x, b1.y - a1.y);
      const p = base ? a : a1, q = base ? b : b1;
      const tx = q.x - p.x, tz = q.y - p.y, sx = ring1[i].x - ring0[i].x, sz = ring1[i].y - ring0[i].y, sy = y1 - y0;
      /* yüzey normali = teğet × eğim */
      let nx = -tz * sy, ny = tz * sx - tx * sz, nz = tx * sy;
      const cx = ring0.reduce((s, v) => s + v.x, 0) / n, cz = ring0.reduce((s, v) => s + v.y, 0) / n;
      if (nx * (ring0[i].x - cx) + nz * (ring0[i].y - cz) < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const l = Math.hypot(nx, ny, nz) || 1;
      return [nx / l, ny / l, nz / l];
    };
    const normals = ring0.map((_, i) => normalAt(i));
    const buf = bufFor(c);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const p0 = [ring0[i].x, y0, ring0[i].y], p1 = [ring0[j].x, y0, ring0[j].y], p2 = [ring1[j].x, y1, ring1[j].y], p3 = [ring1[i].x, y1, ring1[i].y];
      const v = (p, m) => vert(buf, p[0], p[1], p[2], m[0], m[1], m[2], c);
      v(p0, normals[i]); v(p1, normals[j]); v(p2, normals[j]); v(p0, normals[i]); v(p2, normals[j]); v(p3, normals[i]);
    }
    flat(ring1, y1, c, unlit);
    if (y0 > 1) flat(ring0, y0, c, unlit);
    if (edge) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      line([ring1[i].x, y1, ring1[i].y], [ring1[j].x, y1, ring1[j].y], edge);
    }
  };
  return { solid, alpha, lines, tri, quad, line, flat, prism, outline, round };
}

/* ---------- parçaları dünyaya yerleştir ---------- */
function emit(mesh, parts, map, base, edge, clipTop = Infinity) {
  parts.forEach((q) => {
    const type = q[0], z0 = q[5], z1 = Math.min(q[6], clipTop), name = q[7];
    if (z0 >= clipTop || z1 - z0 < 0.05) return;
    const c = partColor(name, base), unlit = !!UNLIT[name];
    if (type === 'b' || type === 'o') {
      let local;
      if (type === 'b') local = [[q[1], q[2]], [q[3], q[2]], [q[3], q[4]], [q[1], q[4]]];
      else {
        const t = ((q[8] || 0) * Math.PI) / 180, cs = Math.cos(t), sn = Math.sin(t), hw = q[3] / 2, hd = q[4] / 2;
        local = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([x, y]) => [q[1] + x * cs - y * sn, q[2] + x * sn + y * cs]);
      }
      const pts = local.map(([x, y]) => map(x, y));
      mesh.prism(pts, z0, z1, c, { unlit });
      const big = Math.max(Math.abs(local[1][0] - local[0][0]) + Math.abs(local[1][1] - local[0][1]), Math.abs(local[2][0] - local[1][0]) + Math.abs(local[2][1] - local[1][1]), z1 - z0);
      if (edge && big > 9) mesh.outline(pts, z0, z1, edge);
      return;
    }
    const cx = q[1], cy = q[2];
    const rx0 = q[3], ry0 = type === 'y' ? q[4] : q[3];
    const rx1 = type === 'y' ? q[3] : q[4], ry1 = type === 'y' ? q[4] : q[4];
    const big = Math.max(rx0, ry0, rx1, ry1);
    const seg = Math.round(G.clamp(big / 2.2, 10, 28));
    const ring = (rx, ry) => { const out = []; for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2; out.push(map(cx + Math.cos(a) * Math.max(0.05, rx), cy + Math.sin(a) * Math.max(0.05, ry))); } return out; };
    mesh.round(ring(rx0, ry0), ring(rx1, ry1), z0, z1, c, unlit, edge && big > 7 ? edge : null);
  });
}
function itemMap(it) {
  const cx = it.x + it.w / 2, cy = it.y + it.h / 2, t = (it.rot * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), f = it.flip ? -1 : 1;
  return (lx, ly) => { const x = lx * f; return { x: cx + x * c - ly * s, y: cy + x * s + ly * c }; };
}
function itemRange(art, it) {
  let lo = Infinity, hi = -Infinity;
  art.p.forEach((q) => { lo = Math.min(lo, q[5]); hi = Math.max(hi, q[6]); });
  if (lo === Infinity) return { lo: 0, hi: it.z || 1 };
  return { lo, hi };
}

/* ---------- duvar yükseklikleri ---------- */
function exteriorInfo(model) {
  const inRoom = (q) => model.rooms.some((r) => G.insideRoom(q, r));
  return model.joined.map((e) => {
    const n = G.nL(e.d), mid = G.add(e.pa, e.d, e.len / 2), probe = e.t / 2 + 4;
    const plus = inRoom(G.add(mid, n, probe)), minus = inRoom(G.add(mid, n, -probe));
    if (plus === minus) return null;
    return plus ? { x: -n.x, y: -n.y } : { x: n.x, y: n.y };
  });
}
/* mode: 'auto' | 'full' | 'low' · cam: { x, y } hedeften kameraya yatay yön · pitch: derece */
function wallHeights(model, H, mode, cam, pitch, ext) {
  const info = ext || exteriorInfo(model);
  return model.joined.map((e, i) => {
    if (mode === 'full') return H;
    if (mode === 'low') return Math.min(H, 100);
    if (pitch > 66) return H;
    const out = info[i];
    if (out) return out.x * cam.x + out.y * cam.y > 0.22 ? 14 : H;
    return Math.min(H, 118);
  });
}

/* ---------- döşeme deseni ---------- */
function clipLine(rings, axis, v) {
  const other = axis === 'x' ? 'y' : 'x', hits = [];
  rings.forEach((ring) => ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    if ((a[axis] > v) !== (b[axis] > v)) hits.push(a[other] + ((b[other] - a[other]) * (v - a[axis])) / (b[axis] - a[axis]));
  }));
  hits.sort((x, y) => x - y);
  const out = [];
  for (let i = 0; i + 1 < hits.length; i += 2) out.push([hits[i], hits[i + 1]]);
  return out;
}
function floorPattern(mesh, r, y) {
  const rings = [r.inner, ...r.holes.map((h) => h.inner)];
  const xs = r.inner.map((q) => q.x), ys = r.inner.map((q) => q.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (x1 - x0 > 6000 || y1 - y0 > 6000) return;
  const ink = [0.18, 0.12, 0.07, 0.17];
  const run = (axis, step, from, to) => {
    for (let v = from + step; v < to - 0.5; v += step) {
      clipLine(rings, axis, v).forEach(([a, b]) => mesh.line(axis === 'y' ? [a, y, v] : [v, y, a], axis === 'y' ? [b, y, v] : [v, y, b], ink));
    }
  };
  if (r.floor === 'tile' || r.floor === 'marble') { const s = r.floor === 'tile' ? 60 : 90; run('x', s, x0, x1); run('y', s, y0, y1); return; }
  if (r.floor !== 'parquet' && r.floor !== 'deck') return;
  const alongX = x1 - x0 >= y1 - y0, axis = alongX ? 'y' : 'x', step = r.floor === 'deck' ? 15 : 22;
  const from = alongX ? y0 : x0, to = alongX ? y1 : x1;
  run(axis, step, from, to);
  /* tahta ek yerleri */
  let row = 0;
  for (let v = from; v < to - 0.5; v += step, row++) {
    const mid = Math.min(v + step / 2, to - 0.5), end = Math.min(v + step, to);
    clipLine(rings, axis, mid).forEach(([a, b]) => {
      for (let u = a + 30 + ((row * 47) % 110); u < b - 8; u += 130) mesh.line(alongX ? [u, y, v] : [v, y, u], alongX ? [u, y, end] : [end, y, u], ink);
    });
  }
}

/* ---------- sahne ---------- */
function build(p, model, opts) {
  const o = { mode: 'auto', cam: { x: 0.5, y: 0.8 }, pitch: 38, dark: false, ...opts };
  const mesh = Mesh();
  const picks = [];
  const H = p.height || 280;
  const L = p.layers || {};
  const heights = o.heights || wallHeights(model, H, o.mode, o.cam, o.pitch);
  const edgeInk = [0.08, 0.08, 0.1, 0.2];

  /* zemin ızgarası */
  const b = MP.model.bounds(p, model.graph) || { x0: -200, y0: -200, x1: 600, y1: 500 };
  const gx0 = Math.floor((b.x0 - 300) / 100) * 100, gx1 = Math.ceil((b.x1 + 300) / 100) * 100, gy0 = Math.floor((b.y0 - 300) / 100) * 100, gy1 = Math.ceil((b.y1 + 300) / 100) * 100;
  const gridInk = o.dark ? [1, 1, 1, 0.07] : [0.15, 0.17, 0.22, 0.09];
  const gstep = Math.max(100, Math.ceil(Math.max(gx1 - gx0, gy1 - gy0) / 8000) * 100);
  for (let x = gx0; x <= gx1; x += gstep) mesh.line([x, -1.5, gy0], [x, -1.5, gy1], gridInk);
  for (let y = gy0; y <= gy1; y += gstep) mesh.line([gx0, -1.5, y], [gx1, -1.5, y], gridInk);

  /* oda döşemeleri: büyükten küçüğe, iç içe odalar üstte kalsın */
  model.rooms.slice().sort((a, c) => c.gross - a.gross).forEach((r, i) => {
    const y = Math.min(i, 30) * 0.02;
    mesh.flat(r.pts, y, col(FLOOR_RGB[r.floor] || FLOOR_RGB.parquet), false);
    floorPattern(mesh, r, y + 0.25);
  });

  /* duvarlar ve boşluklar */
  if (L.walls !== false) {
    const face = col(PALETTE.wall), cap = col(o.dark ? '#8b8b94' : '#55555e');
    const corners = new Map();
    const cornerAt = (q, d, h) => {
      const key = Math.round(q.x) + ':' + Math.round(q.y);
      let list = corners.get(key);
      if (!list) corners.set(key, (list = []));
      list.push({ q, d, h });
    };
    const wallById = new Map(p.walls.map((w) => [w.id, w]));
    model.joined.forEach((e, ei) => {
      const h = heights[ei];
      const range = G.edgeRange(e);
      const cuts = L.openings === false ? [] : p.openings.filter((q) => q.wall === e.wall)
        .map((q) => ({ o: q, a: Math.max(q.pos - q.w / 2 - e.s0, range.lo), b: Math.min(q.pos + q.w / 2 - e.s0, range.hi) }))
        .filter((c) => c.b - c.a > 0.5).sort((x, y) => x.a - y.a);
      const piece = (u0, u1, atStart, atEnd) => {
        const pts = G.edgePiece(e, u0, u1, atStart, atEnd);
        mesh.prism(pts, 0, h, face, { top: cap });
        const hp = atStart ? 3 : 2;
        const hPlus = atStart ? pts[2] : pts[1], hMinus = pts[0], tPlus = pts[hp], tMinus = atEnd ? pts[hp + 2] : pts[hp + 1];
        [[hPlus, tPlus], [hMinus, tMinus]].forEach(([s, t]) => {
          if (Math.hypot(t.x - s.x, t.y - s.y) < 0.3) return;
          mesh.line([s.x, h, s.y], [t.x, h, t.y], edgeInk);
          mesh.line([s.x, 0.4, s.y], [t.x, 0.4, t.y], edgeInk);
        });
        [[hPlus, atStart], [hMinus, atStart], [tPlus, atEnd], [tMinus, atEnd]].forEach(([q, atNode]) => {
          if (atNode) cornerAt(q, e.d, h); else mesh.line([q.x, 0, q.y], [q.x, h, q.y], edgeInk);
        });
      };
      let cursor = range.lo, first = true;
      cuts.forEach((c) => {
        if (c.a < cursor - 0.5) return;
        piece(cursor, c.a, first, false);
        const span = G.edgePiece(e, c.a, c.b, false, false);
        const sill = c.o.type === 'window' ? c.o.sill : 0, top = sill + c.o.hgt;
        if (sill > 0.5) mesh.prism(span, 0, Math.min(sill, h), face, { top: sill >= h ? cap : face });
        if (top < h - 0.5) mesh.prism(span, top, h, face, { top: cap });
        cursor = c.b; first = false;
      });
      piece(cursor, range.hi, first, true);
      /* boşta kalan duvar uçları */
      [['a', e.A], ['b', e.B]].forEach(([key, end]) => {
        if (model.graph.adj[e[key]].length !== 1) return;
        [h, 0.4].forEach((y) => { mesh.line([end.l.x, y, end.l.y], [end.r.x, y, end.r.y], edgeInk); });
      });
      const mid = G.add(e.pa, e.d, e.len / 2);
      picks.push({ kind: 'wall', id: e.wall, box: { cx: mid.x, cz: mid.y, hw: e.len / 2, hd: e.t / 2, rot: Math.atan2(e.d.y, e.d.x), y0: 0, y1: h } });
    });
    corners.forEach((list) => {
      const straight = list.length === 2 && Math.abs(G.cross(list[0].d, list[1].d)) < 0.05 && Math.abs(list[0].h - list[1].h) < 0.5;
      if (straight) return;
      const q = list[0].q, h = Math.max(...list.map((v) => v.h));
      mesh.line([q.x, 0, q.y], [q.x, h, q.y], edgeInk);
    });
    if (L.openings !== false) {
      p.openings.forEach((q) => {
        const w = wallById.get(q.wall);
        if (!w) return;
        let h = null;
        model.joined.forEach((e, ei) => { if (e.wall === w.id && q.pos >= e.s0 - 0.5 && q.pos <= e.s1 + 0.5 && h === null) h = heights[ei]; });
        if (h === null) h = H;
        const f = MP.openingFrame(w, q);
        const top = Math.min(H, (q.type === 'window' ? q.sill : 0) + q.hgt);
        if (h > 40) emit(mesh, MP.opening3D(q, w.t, H), f.toWorld, 'fabric', edgeInk, h);
        picks.push({ kind: 'opening', id: q.id, box: { cx: f.c.x, cz: f.c.y, hw: q.w / 2, hd: w.t / 2 + 3, rot: Math.atan2(f.d.y, f.d.x), y0: q.type === 'window' ? Math.min(q.sill, h) : 0, y1: Math.max(Math.min(top, h), 16) } });
      });
    }
  }

  /* eşyalar */
  if (L.objects !== false) {
    p.items.forEach((it) => {
      const def = MP.defOf(it.kind), art = MP.drawItem(it.kind, it.w, it.h, it.z || def.z);
      const range = itemRange(art, it);
      if (o.mode !== 'full' && range.lo >= 200 && (def.high || def.cat === 'aydinlatma')) return;
      if (o.mode === 'auto' && L.walls !== false && (def.onwall || def.high) && range.lo > 25) {
        const c = { x: it.x + it.w / 2, y: it.y + it.h / 2 };
        let best = null;
        model.joined.forEach((e, ei) => {
          const d = G.project(c, e.pa, e.pb).d - e.t / 2 - Math.min(it.w, it.h) / 2;
          if (d < 14 && (!best || d < best.d)) best = { d, h: heights[ei] };
        });
        if (best && best.h < range.lo + 12) return;
      }
      emit(mesh, art.p, itemMap(it), it.color || def.color, edgeInk);
      if (!def.flat && !def.high && range.lo < 12 && range.hi > 8) {
        mesh.flat(G.corners(it, -2), 0.7, [0.05, 0.04, 0.03, 0.09], true);
        mesh.flat(G.corners(it, -7), 0.68, [0.05, 0.04, 0.03, 0.06], true);
      }
      picks.push({ kind: 'item', id: it.id, box: { cx: it.x + it.w / 2, cz: it.y + it.h / 2, hw: it.w / 2, hd: it.h / 2, rot: (it.rot * Math.PI) / 180, y0: Math.max(0, range.lo), y1: Math.max(range.hi, range.lo + 2) } });
    });
  }

  return { solid: new Float32Array(mesh.solid), alpha: new Float32Array(mesh.alpha), lines: new Float32Array(mesh.lines), picks, heights };
}

/* seçim vurgusu */
function highlight(sel, picks, model) {
  const mesh = Mesh(), floor = Mesh();
  const fill = [0.0, 0.46, 0.95, 0.2], ink = [0.0, 0.44, 0.9, 1];
  if (sel && sel.room) {
    const r = model.rooms.find((q) => G.insideRoom(sel.room, q));
    if (r) {
      floor.flat(r.inner, 1.4, [fill[0], fill[1], fill[2], 0.28], true);
      r.inner.forEach((a, i) => { const c = r.inner[(i + 1) % r.inner.length]; mesh.line([a.x, 2, a.y], [c.x, 2, c.y], ink); });
    }
  }
  const ids = new Set((sel && sel.ids) || []);
  picks.filter((k) => ids.has(k.id)).forEach((k) => {
    const bx = k.box, c = Math.cos(bx.rot), s = Math.sin(bx.rot), g = 1.5;
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const x = i * (bx.hw + g), z = j * (bx.hd + g); return { x: bx.cx + x * c - z * s, y: bx.cz + x * s + z * c }; });
    mesh.prism(pts, bx.y0, bx.y1 + g, fill, { unlit: true });
    mesh.outline(pts, bx.y0 + 0.5, bx.y1 + g, ink);
  });
  return { floor: new Float32Array(floor.alpha.concat(floor.solid)), alpha: new Float32Array(mesh.alpha.concat(mesh.solid)), lines: new Float32Array(mesh.lines) };
}

/* ışın ile döndürülmüş kutu kesişimi */
function rayBox(origin, dir, bx) {
  const c = Math.cos(bx.rot), s = Math.sin(bx.rot);
  const px = origin[0] - bx.cx, pz = origin[2] - bx.cz;
  const o = [px * c + pz * s, origin[1], -px * s + pz * c];
  const d = [dir[0] * c + dir[2] * s, dir[1], -dir[0] * s + dir[2] * c];
  const min = [-bx.hw, bx.y0, -bx.hd], max = [bx.hw, bx.y1, bx.hd];
  let t0 = 0, t1 = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < min[i] || o[i] > max[i]) return null; continue; }
    let a = (min[i] - o[i]) / d[i], b = (max[i] - o[i]) / d[i];
    if (a > b) { const t = a; a = b; b = t; }
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    if (t0 > t1) return null;
  }
  return t0;
}
function pickRay(origin, dir, picks) {
  let best = null;
  picks.forEach((k) => {
    const t = rayBox(origin, dir, k.box);
    if (t === null) return;
    const score = t - (k.kind === 'opening' ? 14 : k.kind === 'item' ? 1 : 0);
    if (!best || score < best.score) best = { kind: k.kind, id: k.id, t, score };
  });
  return best;
}

MP.mesh3d = { PALETTE, FLOOR_RGB, triangulate, build, wallHeights, exteriorInfo, highlight, rayBox, pickRay, itemRange };
})(typeof window !== 'undefined' ? window : globalThis);
