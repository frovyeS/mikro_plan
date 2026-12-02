/* Mikro Plan · proje modeli (v3)
   walls: {id, a, b, t} orta eksen · openings: {id, wall, type, style, pos, w, hgt, sill, hinge, side}
   items: {id, kind, name, x, y (döndürülmemiş sol üst), w, h, z, rot, flip, color, lock}
   rooms: {id, x, y, name, floor} oda içi çapa noktası · measures: {id, a, b} · texts: {id, x, y, text, size} */
(function (root) {
'use strict';
const MP = root.MP;
const G = MP.geo;
const { clamp, dist, sub, add, cross, dot } = G;

const uid = () => 'id' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const num = (v, d) => { const k = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(k) ? k : d; };
const r1 = (v) => Math.round(v * 10) / 10;
const DEF_LAYERS = { walls: true, openings: true, objects: true, labels: true, notes: true };
const FLOORS = [
  { id: 'auto', name: 'Otomatik' }, { id: 'parquet', name: 'Parke', c: '#c9a87a' }, { id: 'tile', name: 'Seramik', c: '#b9cbd1' }, { id: 'marble', name: 'Mermer', c: '#d8d6d2' },
  { id: 'carpet', name: 'Halı kaplama', c: '#b5a8bd' }, { id: 'concrete', name: 'Beton', c: '#aaacae' }, { id: 'deck', name: 'Deck', c: '#a9825c' }, { id: 'grass', name: 'Çim', c: '#93b784' },
];

function blank(name) {
  return { version: 3, name: name || 'Yeni Plan', unit: 'cm', height: 280, wallT: 15, walls: [], openings: [], items: [], rooms: [], measures: [], texts: [], layers: { ...DEF_LAYERS } };
}
const mkWall = (x1, y1, x2, y2, t) => ({ id: uid(), a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, t: t || 15 });
/* iç ölçüsü verilen dikdörtgen oda için dört duvar (orta eksen) */
function rectWalls(x, y, w, h, t) {
  const k = t / 2, x0 = x - k, y0 = y - k, x1 = x + w + k, y1 = y + h + k;
  return [mkWall(x0, y0, x1, y0, t), mkWall(x1, y0, x1, y1, t), mkWall(x0, y1, x1, y1, t), mkWall(x0, y0, x0, y1, t)];
}
function fixOpening(wall, o) {
  const len = G.wallLen(wall);
  const w = clamp(num(o.w, 90), 30, Math.max(30, len));
  return { ...o, w, pos: len <= w ? len / 2 : clamp(num(o.pos, len / 2), w / 2, len - w / 2) };
}
function mkOpening(def, wallId, pos, extra) {
  return { id: uid(), wall: wallId, type: def.type, style: def.style, pos, w: def.w, hgt: def.hgt, sill: def.sill, hinge: 'start', side: 1, ...extra };
}
function mkItem(kind, cx, cy, extra) {
  const d = MP.defOf(kind);
  const it = { id: uid(), kind: d.kind, name: d.name, w: d.w, h: d.h, z: d.z, rot: 0, ...extra };
  it.x = cx - it.w / 2; it.y = cy - it.h / 2;
  return it;
}
/* serili eşyalar en altta, yüksektekiler en üstte */
const rank = (it) => { const d = MP.defOf(it.kind); return d.flat ? 0 : d.high ? 2 : 1; };
const sortItems = (items) => items.map((it, i) => [it, i]).sort((p, q) => rank(p[0]) - rank(q[0]) || p[1] - q[1]).map((v) => v[0]);

function cleanup(p) {
  const walls = p.walls.filter((w) => G.wallLen(w) >= 5);
  const byId = new Map(walls.map((w) => [w.id, w]));
  return { ...p, walls, openings: p.openings.filter((o) => byId.has(o.wall)).map((o) => fixOpening(byId.get(o.wall), o)) };
}
function addWalls(p, walls, openings = []) {
  const m = G.mergeCollinear(p.walls.concat(walls), p.openings.concat(openings));
  return { p: cleanup({ ...p, walls: m.walls, openings: m.openings }), dropped: m.dropped };
}

/* ---------- eski biçimlerden dönüştürme ---------- */
function fromLegacy(d) {
  const r = d.room;
  const room = { w: clamp(num(r.w, 500), 100, 3000), h: clamp(num(r.h, 400), 100, 3000), wall: clamp(num(r.wall, 15), 5, 60), height: clamp(num(r.height, 280), 200, 600) };
  const p = blank(String(d.name || 'Yeni Plan').slice(0, 60));
  p.height = room.height; p.wallT = room.wall;
  const t = room.wall, [N, E, S, W] = rectWalls(0, 0, room.w, room.h, t);
  p.walls = [N, E, S, W];
  const side = { N, E, S, W }, intoRoom = { N: 1, E: 1, S: -1, W: -1 };
  const convert = (list, type) => (Array.isArray(list) ? list : []).forEach((o) => {
    let wallKey = side[o.wall] ? o.wall : null, pos = num(o.pos, NaN);
    if (!wallKey) { wallKey = num(o.y, 0) >= room.h - 20 ? 'S' : 'N'; pos = num(o.x, 0) + num(o.w, 90) / 2; }
    if (!Number.isFinite(pos)) pos = (wallKey === 'N' || wallKey === 'S' ? room.w : room.h) / 2;
    const def = MP.openingDef({ type, style: type === 'door' ? 'single' : 'double' });
    p.openings.push(fixOpening(side[wallKey], {
      ...mkOpening(def, side[wallKey].id, pos + t / 2), id: o.id || uid(), w: num(o.w, def.w), hgt: num(o.hgt, def.hgt), sill: type === 'window' ? num(o.sill, 90) : 0,
      hinge: o.hinge === 'end' ? 'end' : 'start', side: intoRoom[wallKey] * (o.out ? -1 : 1),
    }));
  });
  convert(d.doors, 'door'); convert(d.windows, 'window');
  p.items = (d.items || []).map((o) => normItem(o)).filter(Boolean);
  p.items = sortItems(p.items);
  if (d.layers) p.layers = { ...DEF_LAYERS, walls: d.layers.walls !== false, objects: d.layers.objects !== false, openings: d.layers.openings !== false };
  return p;
}
function normItem(o) {
  if (!o || typeof o !== 'object') return null;
  const def = MP.BY_KIND[o.kind] || MP.CATALOG.find((c) => c.name === o.name) || MP.BOX_DEF;
  const it = {
    id: o.id || uid(), kind: def.kind, name: String(o.name || def.name).slice(0, 60), x: num(o.x, 0), y: num(o.y, 0),
    w: clamp(num(o.w, def.w), 5, 2000), h: clamp(num(o.h, def.h), 5, 2000), z: clamp(num(o.z, def.z), 1, 600),
    rot: ((Math.round(num(o.rot, 0)) % 360) + 360) % 360,
  };
  if (o.flip) it.flip = true;
  if (typeof o.color === 'string' && /^[a-z0-9]+$/i.test(o.color)) it.color = o.color;
  if (o.lock) it.lock = true;
  return it;
}
function normPoint(q) { return q && Number.isFinite(num(q.x, NaN)) && Number.isFinite(num(q.y, NaN)) ? { x: num(q.x, 0), y: num(q.y, 0) } : null; }
function migrate(d) {
  if (!d || typeof d !== 'object') return null;
  if (d.room && Array.isArray(d.items) && !Array.isArray(d.walls)) return fromLegacy(d);
  if (!Array.isArray(d.walls) || !Array.isArray(d.items)) return null;
  const p = blank(String(d.name || 'Yeni Plan').slice(0, 60));
  p.height = clamp(num(d.height, 280), 200, 600); p.wallT = clamp(num(d.wallT, 15), 5, 60);
  p.walls = d.walls.map((w) => { const a = normPoint(w && w.a), b = normPoint(w && w.b); return a && b ? { id: String(w.id || uid()), a, b, t: clamp(num(w.t, 15), 3, 100) } : null; }).filter(Boolean);
  p.openings = (d.openings || []).filter(Boolean).map((o) => {
    const type = o.type === 'window' ? 'window' : 'door', def = MP.openingDef({ type, style: o.style });
    return { id: String(o.id || uid()), wall: String(o.wall), type, style: def.style, pos: num(o.pos, 0), w: num(o.w, def.w), hgt: clamp(num(o.hgt, def.hgt), 20, 600), sill: clamp(num(o.sill, def.sill), 0, 400), hinge: o.hinge === 'end' ? 'end' : 'start', side: o.side === -1 ? -1 : 1 };
  });
  p.items = d.items.map(normItem).filter(Boolean);
  p.rooms = (d.rooms || []).map((m) => { const q = normPoint(m); return q ? { ...q, id: String(m.id || uid()), name: String(m.name || '').slice(0, 40), floor: FLOORS.some((f) => f.id === m.floor) ? m.floor : 'auto' } : null; }).filter(Boolean);
  p.measures = (d.measures || []).map((m) => { const a = normPoint(m && m.a), b = normPoint(m && m.b); return a && b ? { id: String(m.id || uid()), a, b } : null; }).filter(Boolean);
  p.texts = (d.texts || []).map((m) => { const q = normPoint(m); return q ? { ...q, id: String(m.id || uid()), text: String(m.text || '').slice(0, 120), size: clamp(num(m.size, 22), 8, 120) } : null; }).filter(Boolean);
  p.layers = { ...DEF_LAYERS, ...(d.layers || {}) };
  return cleanup(p);
}
const isEmpty = (p) => !p.walls.length && !p.items.length && !p.texts.length && !p.measures.length;

/* ---------- odalar ---------- */
function guessName(items) {
  const has = (...ks) => items.some((i) => ks.some((k) => i.kind === k || i.kind.startsWith(k + '_')));
  const cat = (c) => items.some((i) => MP.defOf(i.kind).cat === c);
  if (has('car')) return 'Garaj';
  if (has('toilet', 'shower', 'bath', 'jacuzzi')) return has('shower', 'bath', 'jacuzzi') ? 'Banyo' : 'WC';
  const kitchen = has('stove', 'stove5', 'ksink', 'ksink2', 'khob', 'khob5', 'hob', 'counter', 'counter60', 'island', 'island_bar');
  const living = has('sofa', 'sofa2', 'sofa4', 'lsofa', 'usofa', 'chesterfield', 'tv');
  if (kitchen && living) return 'Salon ve mutfak';
  if (kitchen) return 'Mutfak';
  if (has('crib', 'bunk', 'kidbed', 'toybox')) return 'Çocuk odası';
  if (has('bed', 'bedset', 'roundbed')) return 'Yatak odası';
  if (has('meeting4', 'meeting8', 'meeting12')) return 'Toplantı odası';
  if (has('workstation', 'reception')) return 'Ofis';
  if (living) return 'Salon';
  if (cat('calisma')) return 'Çalışma odası';
  if (has('dining2', 'dining4', 'dining6', 'dining8', 'dining4r', 'dining6r')) return 'Yemek odası';
  if (cat('antre')) return 'Antre';
  return '';
}
function computeRooms(p, graph) {
  const raw = G.findRooms(graph || G.buildGraph(p.walls));
  const used = new Set();
  let n = 0;
  return raw.map((r, i) => {
    const meta = p.rooms.find((m) => !used.has(m.id) && G.insideRoom(m, r)) || null;
    if (meta) used.add(meta.id);
    const inside = p.items.filter((it) => G.insideRoom({ x: it.x + it.w / 2, y: it.y + it.h / 2 }, r));
    const guess = guessName(inside);
    const name = (meta && meta.name) || guess || 'Oda ' + ++n;
    let floor = (meta && meta.floor) || 'auto';
    const auto = floor === 'auto';
    if (auto) floor = /Banyo|WC|Mutfak$/.test(name) ? 'tile' : name === 'Garaj' ? 'concrete' : /Balkon|Teras/.test(name) ? 'deck' : 'parquet';
    return { ...r, key: i, meta, name, floor, auto, items: inside };
  });
}

/* ---------- duvar düzenleme (hep hareket başındaki duruma göre hesaplanır) ---------- */
const NEAR = 2.5;
const samePt = (a, b) => Math.abs(a.x - b.x) <= NEAR && Math.abs(a.y - b.y) <= NEAR;
function applyWalls(base, changed) {
  const walls = base.walls.map((w) => changed.get(w.id) || w);
  const openings = base.openings.map((o) => {
    const nw = changed.get(o.wall);
    if (!nw) return o;
    const old = base.walls.find((w) => w.id === o.wall);
    const da = sub(nw.a, old.a), db = sub(nw.b, old.b);
    let pos = o.pos;
    if (Math.hypot(da.x - db.x, da.y - db.y) > 0.5) {
      if (Math.hypot(da.x, da.y) < 0.5) pos = o.pos;
      else if (Math.hypot(db.x, db.y) < 0.5) pos = G.wallLen(nw) - (G.wallLen(old) - o.pos);
      else pos = G.project(G.wallPoint(old, o.pos), nw.a, nw.b).u;
    }
    return fixOpening(nw, { ...o, pos });
  });
  return { ...base, walls, openings };
}
/* duvarı kendi dikinde kaydır: bağlı duvarlar açısını koruyarak uzar/kısalır */
function dragWall(base, id, offset) {
  const W = base.walls.find((w) => w.id === id);
  if (!W || Math.abs(offset) < 1e-6) return base;
  const d = G.wallDir(W), nrm = G.nL(d), A = add(W.a, nrm, offset), len = G.wallLen(W);
  const changed = new Map();
  const get = (w) => changed.get(w.id) || { ...w };
  const onNew = (w) => { const h = G.lineHit(w.a, G.wallDir(w), A, d); return h && dist(h, w.a) < 20000 ? { x: h.x, y: h.y } : null; };
  const others = base.walls.filter((w) => w.id !== id && Math.abs(cross(d, G.wallDir(w))) > 0.08);
  const moved = { ...W };
  ['a', 'b'].forEach((end) => {
    const P0 = W[end];
    const joined = others.filter((w) => samePt(w.a, P0) || samePt(w.b, P0));
    const host = joined.length ? null : others.find((w) => { const q = G.project(P0, w.a, w.b); return q.d <= NEAR && q.u > NEAR && q.u < G.wallLen(w) - NEAR; });
    const guide = joined[0] || host;
    const target = (guide && onNew(guide)) || add(P0, nrm, offset);
    moved[end] = target;
    joined.forEach((w) => { const c = get(w); if (samePt(w.a, P0)) c.a = target; else c.b = target; changed.set(w.id, c); });
  });
  changed.set(id, moved);
  others.forEach((w) => ['a', 'b'].forEach((end) => {
    const q = G.project(w[end], W.a, W.b);
    if (q.d <= NEAR && q.u > NEAR && q.u < len - NEAR) { const t = onNew(w); if (t) { const c = get(w); c[end] = t; changed.set(w.id, c); } }
  }));
  return applyWalls(base, changed);
}
/* köşe noktasını taşı: o noktadaki tüm uçlar ve üzerine oturan duvarlar birlikte gelir */
function dragNode(base, from, to) {
  const changed = new Map();
  base.walls.forEach((w) => {
    const a = samePt(w.a, from), b = samePt(w.b, from);
    if (a || b) changed.set(w.id, { ...w, a: a ? { ...to } : w.a, b: b ? { ...to } : w.b });
  });
  [...changed.values()].forEach((nw) => {
    const old = base.walls.find((w) => w.id === nw.id), len = G.wallLen(old);
    base.walls.forEach((w) => {
      if (w.id === old.id) return;
      ['a', 'b'].forEach((end) => {
        if (samePt(w[end], from)) return;
        const q = G.project(w[end], old.a, old.b);
        if (q.d <= NEAR && q.u > NEAR && q.u < len - NEAR) {
          const c = changed.get(w.id) || { ...w };
          c[end] = add(nw.a, sub(nw.b, nw.a), q.u / len); changed.set(w.id, c);
        }
      });
    });
  });
  return applyWalls(base, changed);
}
/* uzunluk değiştir: b ucunda dik duvar varsa o duvar kaydırılır (oda orantılı büyür) */
function setWallLength(base, id, value) {
  const W = base.walls.find((w) => w.id === id);
  if (!W) return base;
  const len = G.wallLen(W), delta = value - len, d = G.wallDir(W);
  if (Math.abs(delta) < 0.05) return base;
  const cand = base.walls.filter((w) => {
    if (w.id === id || Math.abs(cross(d, G.wallDir(w))) < 0.5) return false;
    return samePt(w.a, W.b) || samePt(w.b, W.b) || G.project(W.b, w.a, w.b).d <= NEAR;
  }).sort((p, q) => Math.abs(cross(d, G.wallDir(q))) - Math.abs(cross(d, G.wallDir(p))))[0];
  if (cand) {
    /* komşunun normali boyunca kaydırma miktarı: W doğrultusunda delta ilerlesin */
    const off = delta * dot(d, G.nL(G.wallDir(cand)));
    return dragWall(base, cand.id, off);
  }
  return dragNode(base, W.b, add(W.a, d, value));
}

/* ---------- gruplar (çoklu seçim, şablon, kopyala/yapıştır) ---------- */
function bounds(g, graph) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const put = (q) => { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); };
  (g.walls || []).forEach((w) => G.wallRect(w).forEach(put));
  if (graph) G.joinEdges(graph).forEach((e) => e.poly.forEach(put));
  (g.items || []).forEach((it) => { const a = G.aabb(it); put({ x: a.l, y: a.t }); put({ x: a.r, y: a.b }); });
  (g.texts || []).forEach(put);
  (g.measures || []).forEach((m) => { put(m.a); put(m.b); });
  if (x0 === Infinity) return null;
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
const emptyGroup = () => ({ walls: [], openings: [], items: [], rooms: [], texts: [], measures: [] });
function pickGroup(p, ids) {
  const has = new Set(ids);
  const walls = p.walls.filter((w) => has.has(w.id)), wset = new Set(walls.map((w) => w.id));
  const g = { walls, openings: p.openings.filter((o) => wset.has(o.wall)), items: p.items.filter((i) => has.has(i.id)), texts: p.texts.filter((i) => has.has(i.id)), measures: p.measures.filter((i) => has.has(i.id)), rooms: [] };
  if (walls.length >= 3) computeRooms({ ...p, walls }).forEach((r) => p.rooms.forEach((m) => { if (G.insideRoom(m, r) && !g.rooms.includes(m)) g.rooms.push(m); }));
  return g;
}
function mapGroup(g, fn, itemFn, openingFn) {
  return {
    walls: g.walls.map((w) => ({ ...w, a: fn(w.a), b: fn(w.b) })),
    openings: openingFn ? g.openings.map(openingFn) : g.openings,
    items: g.items.map((it) => {
      const c = fn({ x: it.x + it.w / 2, y: it.y + it.h / 2 }), n2 = itemFn ? itemFn(it) : it;
      return { ...n2, x: c.x - it.w / 2, y: c.y - it.h / 2 };
    }),
    rooms: g.rooms.map((m) => ({ ...m, ...fn(m) })),
    texts: g.texts.map((m) => ({ ...m, ...fn(m) })),
    measures: g.measures.map((m) => ({ ...m, a: fn(m.a), b: fn(m.b) })),
  };
}
const moveGroup = (g, dx, dy) => mapGroup(g, (q) => ({ x: q.x + dx, y: q.y + dy }));
const rotateGroup = (g, cx, cy, deg = 90) => {
  const t = (deg * Math.PI) / 180, c = Math.round(Math.cos(t) * 1e9) / 1e9, s = Math.round(Math.sin(t) * 1e9) / 1e9;
  return mapGroup(g, (q) => ({ x: cx + (q.x - cx) * c - (q.y - cy) * s, y: cy + (q.x - cx) * s + (q.y - cy) * c }), (it) => ({ ...it, rot: ((it.rot + deg) % 360 + 360) % 360 }));
};
const mirrorGroup = (g, cx) => mapGroup(g, (q) => ({ x: 2 * cx - q.x, y: q.y }), (it) => ({ ...it, rot: (360 - it.rot) % 360, flip: !it.flip }), (o) => ({ ...o, side: -o.side }));
function freshIds(g) {
  const map = new Map();
  const walls = g.walls.map((w) => { const id = uid(); map.set(w.id, id); return { ...w, id, a: { ...w.a }, b: { ...w.b } }; });
  const re = (list) => list.map((v) => ({ ...v, id: uid() }));
  return { walls, openings: g.openings.map((o) => ({ ...o, id: uid(), wall: map.get(o.wall) })), items: re(g.items), rooms: re(g.rooms), texts: re(g.texts), measures: re(g.measures) };
}
/* bir grubu plana ekler: mevcut çizim korunur, üst üste gelen duvarlar tek duvar olur */
function insertGroup(p, group) {
  const g = freshIds(group);
  const incoming = new Set(g.openings.map((o) => o.id));
  const merged = addWalls(p, g.walls, g.openings);
  const next = { ...merged.p, items: sortItems(merged.p.items.concat(g.items)), rooms: merged.p.rooms.concat(g.rooms), texts: merged.p.texts.concat(g.texts), measures: merged.p.measures.concat(g.measures) };
  /* ortak duvara denk gelen yeni pencereler atlanır */
  const shared = new Set();
  const mineWalls = new Set(g.walls.map((w) => w.id));
  next.openings = next.openings.filter((o) => {
    if (incoming.has(o.id) && o.type === 'window' && !mineWalls.has(o.wall)) { shared.add(o.id); return false; }
    return true;
  });
  const alive = new Set(next.walls.map((w) => w.id));
  const ids = [...g.walls.filter((w) => alive.has(w.id)), ...g.items, ...g.texts, ...g.measures].map((v) => v.id);
  return { p: next, ids, skipped: merged.dropped.length + shared.size };
}
function removeIds(p, ids) {
  const has = new Set(ids);
  return cleanup({ ...p, walls: p.walls.filter((w) => !has.has(w.id)), openings: p.openings.filter((o) => !has.has(o.id)), items: p.items.filter((i) => !has.has(i.id)), texts: p.texts.filter((i) => !has.has(i.id)), measures: p.measures.filter((i) => !has.has(i.id)) });
}
/* seçili parçaları yerinde değiştir (taşı, döndür, aynala) */
function replaceGroup(p, g) {
  const sw = (list, repl) => { const m = new Map(repl.map((v) => [v.id, v])); return list.map((v) => m.get(v.id) || v); };
  return { ...p, walls: sw(p.walls, g.walls), openings: sw(p.openings, g.openings), items: sw(p.items, g.items), rooms: sw(p.rooms, g.rooms), texts: sw(p.texts, g.texts), measures: sw(p.measures, g.measures) };
}
/* grubu yerleştirirken mevcut duvarlara hizala */
function snapGroup(g, walls, dx, dy, tol) {
  let bx = tol, by = tol, ox = 0, oy = 0, nbest = tol * 1.2, node = null;
  g.walls.forEach((w) => [w.a, w.b].forEach((e) => walls.forEach((v) => [v.a, v.b].forEach((f) => {
    const d = Math.hypot(e.x + dx - f.x, e.y + dy - f.y);
    if (d < nbest) { nbest = d; node = { dx: f.x - e.x, dy: f.y - e.y }; }
  }))));
  if (node) return node;
  const axis = (w) => (Math.abs(w.a.x - w.b.x) < 0.5 ? 'x' : Math.abs(w.a.y - w.b.y) < 0.5 ? 'y' : null);
  g.walls.forEach((w) => {
    const k = axis(w);
    if (!k) return;
    walls.forEach((v) => {
      if (axis(v) !== k) return;
      const diff = v.a[k] - (w.a[k] + (k === 'x' ? dx : dy));
      if (k === 'x' && Math.abs(diff) < bx) { bx = Math.abs(diff); ox = diff; }
      if (k === 'y' && Math.abs(diff) < by) { by = Math.abs(diff); oy = diff; }
    });
  });
  return { dx: dx + ox, dy: dy + oy };
}

/* tek bir odayı (kendi kenar duvarları, kapı/pencereleri ve içindekilerle) bağımsız grup olarak çıkar */
function roomGroup(p, room) {
  const walls = [], openings = [];
  const pts = room.pts;
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length];
    const len = dist(a, b);
    if (len < 5) return;
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const d = G.unit(sub(b, a));
    const src = p.walls.filter((w) => G.project(mid, w.a, w.b).d < 3 && Math.abs(cross(d, G.wallDir(w))) < 0.02).sort((x, y) => y.t - x.t)[0];
    if (!src) return;
    const nw = mkWall(a.x, a.y, b.x, b.y, src.t);
    walls.push(nw);
    p.openings.filter((o) => o.wall === src.id).forEach((o) => {
      const c = G.wallPoint(src, o.pos), u = dot(sub(c, a), d);
      if (u < 0 || u > len) return;
      const flipped = dot(d, G.wallDir(src)) < 0;
      openings.push({ ...o, wall: nw.id, pos: u, side: flipped ? -o.side : o.side, hinge: flipped ? (o.hinge === 'end' ? 'start' : 'end') : o.hinge });
    });
  });
  const m = G.mergeCollinear(walls, openings);
  const inside = (q) => G.insideRoom(q, room);
  return {
    walls: m.walls, openings: m.openings,
    items: p.items.filter((it) => inside({ x: it.x + it.w / 2, y: it.y + it.h / 2 })),
    rooms: p.rooms.filter((r) => inside(r)), texts: p.texts.filter(inside), measures: p.measures.filter((v) => inside(v.a) && inside(v.b)),
  };
}

/* ---------- eşyayı duvara yaslama ---------- */
function snapItem(it, walls, tol, autoRotate) {
  const def = MP.defOf(it.kind);
  const cx = it.x + it.w / 2, cy = it.y + it.h / 2;
  let rot = it.rot;
  if (autoRotate && def.wall) {
    let best = null;
    walls.forEach((w) => {
      const q = G.project({ x: cx, y: cy }, w.a, w.b);
      if (q.raw < 0 || q.raw > G.wallLen(w)) return;
      const gap = q.d - w.t / 2 - it.h / 2;
      if (gap < tol * 1.5 && gap > -it.h * 0.7 && (!best || Math.abs(gap) < Math.abs(best.gap))) best = { w, q, gap };
    });
    if (best) {
      const toward = { x: cx - best.q.x, y: cy - best.q.y };
      if (Math.hypot(toward.x, toward.y) > 0.5) rot = ((Math.round((Math.atan2(toward.y, toward.x) * 180) / Math.PI - 90) % 360) + 360) % 360;
    }
  }
  let o = { ...it, rot };
  /* duvar yüzlerine yapış (her açıda) */
  for (let pass = 0; pass < 2; pass++) {
    let best = null;
    const cs = G.corners(o), c = { x: o.x + o.w / 2, y: o.y + o.h / 2 };
    walls.forEach((w) => {
      const d = G.wallDir(w), nrm = G.nL(d), s = dot(sub(c, w.a), nrm) >= 0 ? 1 : -1;
      const us = cs.map((q) => dot(sub(q, w.a), d)), vs = cs.map((q) => dot(sub(q, w.a), nrm) * s);
      if (Math.max(...us) < 2 || Math.min(...us) > G.wallLen(w) - 2) return;
      const gap = Math.min(...vs) - w.t / 2;
      if (Math.abs(gap) < tol && (!best || Math.abs(gap) < Math.abs(best.gap))) best = { gap, nx: nrm.x * s, ny: nrm.y * s };
    });
    if (!best || Math.abs(best.gap) < 0.01) break;
    o = { ...o, x: o.x - best.nx * best.gap, y: o.y - best.ny * best.gap };
  }
  return o;
}

/* ---------- plan kontrolü ---------- */
function inOBB(q, it, shrink) {
  const cx = it.x + it.w / 2, cy = it.y + it.h / 2, t = (-it.rot * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  const x = (q.x - cx) * c - (q.y - cy) * s, y = (q.x - cx) * s + (q.y - cy) * c;
  return Math.abs(x) < it.w / 2 - shrink && Math.abs(y) < it.h / 2 - shrink;
}
const solid = (it) => { const d = MP.defOf(it.kind); return !d.flat && !d.high; };
function checks(p, rooms) {
  const out = [];
  const wmap = new Map(p.walls.map((w) => [w.id, w]));
  const stuff = p.items.filter(solid);
  p.openings.forEach((o) => {
    const w = wmap.get(o.wall);
    if (!w) return;
    const f = MP.openingFrame(w, o), def = MP.openingDef(o);
    const swing = [];
    MP.leaves(o).forEach((lf) => [0.35, 0.62, 0.9].forEach((rr) => [12, 32, 52, 72, 86].forEach((deg) => {
      const a = (deg * Math.PI) / 180;
      swing.push(f.toWorld(lf.x + lf.dir * Math.cos(a) * lf.len * rr, w.t / 2 + Math.sin(a) * lf.len * rr));
    })));
    let blocked = false;
    if (swing.length) {
      const hit = stuff.find((it) => !MP.defOf(it.kind).onwall && swing.some((q) => inOBB(q, it, 2)));
      if (hit) { blocked = true; out.push({ id: 'sw' + o.id, sel: o.id, text: `${def.name}: açılırken “${hit.name}” ile çarpışıyor.` }); }
    }
    if (o.type === 'door' && !blocked && o.style !== 'garage') {
      /* geçişin iki yanında en az 30 cm boş kalmalı */
      const zone = [-1, 1].map((s) => [[-o.w / 2 + 12, w.t / 2 + 1], [o.w / 2 - 12, w.t / 2 + 1], [o.w / 2 - 12, w.t / 2 + 30], [-o.w / 2 + 12, w.t / 2 + 30]].map(([x, y]) => f.toWorld(x, y * s)));
      const hit = stuff.find((it) => !MP.defOf(it.kind).onwall && it.z < 150 && zone.some((z) => G.convexOverlap(G.corners(it, 1), z)));
      if (hit) out.push({ id: 'bk' + o.id, sel: o.id, text: `“${hit.name}” kapının önünü kapatıyor (${def.name}).` });
    }
    if (o.type === 'window') {
      const zone = [-1, 1].map((s) => [[-o.w / 2 + 8, w.t / 2 + 1], [o.w / 2 - 8, w.t / 2 + 1], [o.w / 2 - 8, w.t / 2 + 14], [-o.w / 2 + 8, w.t / 2 + 14]].map(([x, y]) => f.toWorld(x, y * s)));
      const hit = stuff.find((it) => it.z > o.sill + 25 && zone.some((z) => G.convexOverlap(G.corners(it, 1), z)));
      if (hit) out.push({ id: 'wb' + o.id, sel: o.id, text: `“${hit.name}” bir pencerenin önünü kapatıyor.` });
    }
    const twin = p.openings.find((q) => q.id > o.id && q.wall === o.wall && Math.abs(q.pos - o.pos) < (q.w + o.w) / 2 - 1);
    if (twin) out.push({ id: 'ov' + o.id, sel: o.id, text: `${def.name} başka bir kapı ya da pencereyle üst üste.` });
  });
  p.items.forEach((it) => {
    const d = MP.defOf(it.kind);
    if (d.flat || d.high || d.onwall) return;
    const cs = G.corners(it, 2);
    if (p.walls.some((w) => G.wallLen(w) > 4 && G.convexOverlap(cs, G.wallRect(w, -1.5)))) out.push({ id: 'iw' + it.id, sel: it.id, text: `“${it.name}” duvarın içine giriyor.` });
  });
  return out;
}

/* ---------- metraj ---------- */
function takeoff(p, rooms, graph) {
  const g = graph || G.buildGraph(p.walls);
  const walls = new Map();
  g.edges.forEach((e) => { const len = dist(g.nodes[e.a], g.nodes[e.b]); walls.set(e.t, (walls.get(e.t) || 0) + len); });
  const group = (list, key, row) => {
    const m = new Map();
    list.forEach((v) => { const k = key(v); const cur = m.get(k); if (cur) cur.count++; else m.set(k, { ...row(v), count: 1 }); });
    return [...m.values()].sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  };
  return {
    rooms: rooms.map((r) => ({ name: r.name, area: r.net / 10000, perim: r.perim / 100, floor: (FLOORS.find((f) => f.id === r.floor) || {}).name })),
    total: rooms.reduce((s, r) => s + r.net, 0) / 10000,
    walls: [...walls.entries()].sort((a, b) => b[0] - a[0]).map(([t, len]) => ({ t, len: len / 100 })),
    openings: group(p.openings, (o) => [o.type, o.style, Math.round(o.w), Math.round(o.hgt)].join(), (o) => ({ name: MP.openingDef(o).name, size: `${Math.round(o.w)} × ${Math.round(o.hgt)}` })),
    items: group(p.items, (i) => [i.name, Math.round(i.w), Math.round(i.h)].join(), (i) => ({ name: i.name, size: `${Math.round(i.w)} × ${Math.round(i.h)}` })),
  };
}

MP.model = {
  uid, num, r1, DEF_LAYERS, FLOORS, blank, mkWall, rectWalls, fixOpening, mkOpening, mkItem, sortItems, cleanup, addWalls, migrate, isEmpty,
  computeRooms, guessName, dragWall, dragNode, setWallLength, bounds, emptyGroup, pickGroup, moveGroup, rotateGroup, mirrorGroup, freshIds, insertGroup, roomGroup, removeIds, replaceGroup, snapGroup, snapItem, checks, takeoff, solid,
};
})(typeof window !== 'undefined' ? window : globalThis);
