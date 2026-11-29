/* ==========================================================================
   Mikro Plan — mekânsal planlama uygulaması
   Tek dosya · React (CDN) + Babel · derleme, npm veya terminal gerekmez
   Bölümler: 1 Veri · 2 İkonlar · 3 Plan sembolleri · 4 Durum yönetimi
             5 2D plan · 6 3D önizleme · 7 Paneller · 8 Uygulama
   ========================================================================== */
(function () {
'use strict';
const { useState, useEffect, useRef, useMemo, useCallback, useLayoutEffect, useId, memo } = React;
const { createRoot, flushSync } = ReactDOM;

/* ------------------------------------------------------------------ 1 · VERİ */
const STORE_KEY = 'mikroplan';
const UI_KEY = 'mikroplan.ui.v2';
const WALLS = ['N', 'E', 'S', 'W'];
const WALL_NAME = { N: 'Üst', E: 'Sağ', S: 'Alt', W: 'Sol' };
const SNAP = 5;

const uid = () => (window.crypto && crypto.randomUUID ? crypto.randomUUID() : 'id' + Math.random().toString(36).slice(2) + Date.now().toString(36));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const num = (v, d) => { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) ? n : d; };
const r1 = (n) => Math.round(n * 10) / 10;
const f1 = (n) => String(r1(n)).replace('.', ',');
const m2 = (w, h) => (w * h / 10000).toFixed(2).replace('.', ',');
const trLower = (s) => String(s).toLocaleLowerCase('tr');
const slug = (s) => trLower(s).replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'mikroplan';
const wallLen = (room, wall) => (wall === 'N' || wall === 'S' ? room.w : room.h);
const wallM = (wall, r) => ({
  N: 'matrix(1 0 0 1 0 0)',
  S: `matrix(1 0 0 -1 0 ${r.h})`,
  W: 'matrix(0 1 1 0 0 0)',
  E: `matrix(0 1 -1 0 ${r.w} 0)`,
}[wall]);

const CATS = [
  { id: 'oturma', name: 'Oturma' },
  { id: 'yatak', name: 'Yatak Odası' },
  { id: 'mutfak', name: 'Mutfak' },
  { id: 'banyo', name: 'Banyo' },
  { id: 'depo', name: 'Depolama' },
  { id: 'dekor', name: 'Dekor' },
];
const CATALOG = [
  { kind: 'sofa', name: 'Kanepe', cat: 'oturma', w: 180, h: 85, z: 85 },
  { kind: 'armchair', name: 'Tekli koltuk', cat: 'oturma', w: 85, h: 85, z: 80 },
  { kind: 'chair', name: 'Sandalye', cat: 'oturma', w: 45, h: 45, z: 90 },
  { kind: 'coffee', name: 'Sehpa', cat: 'oturma', w: 90, h: 50, z: 42 },
  { kind: 'bed', name: 'Yatak', cat: 'yatak', w: 160, h: 200, z: 55 },
  { kind: 'nightstand', name: 'Komodin', cat: 'yatak', w: 45, h: 40, z: 50 },
  { kind: 'wardrobe', name: 'Dolap', cat: 'yatak', w: 120, h: 60, z: 200 },
  { kind: 'table', name: 'Masa', cat: 'mutfak', w: 120, h: 80, z: 75 },
  { kind: 'fridge', name: 'Buzdolabı', cat: 'mutfak', w: 70, h: 70, z: 180 },
  { kind: 'stove', name: 'Ocak', cat: 'mutfak', w: 60, h: 60, z: 90 },
  { kind: 'shower', name: 'Duş', cat: 'banyo', w: 90, h: 90, z: 10 },
  { kind: 'sink', name: 'Lavabo', cat: 'banyo', w: 60, h: 50, z: 86 },
  { kind: 'toilet', name: 'WC', cat: 'banyo', w: 40, h: 70, z: 80 },
  { kind: 'bath', name: 'Küvet', cat: 'banyo', w: 170, h: 75, z: 57 },
  { kind: 'tv', name: 'TV ünitesi', cat: 'depo', w: 160, h: 40, z: 105 },
  { kind: 'shelf', name: 'Kitaplık', cat: 'depo', w: 90, h: 30, z: 180 },
  { kind: 'plant', name: 'Bitki', cat: 'dekor', w: 50, h: 50, z: 110 },
  { kind: 'rug', name: 'Halı', cat: 'dekor', w: 200, h: 140, z: 2 },
];
const BY_KIND = Object.fromEntries(CATALOG.map((c) => [c.kind, c]));
const BOX_DEF = { kind: 'box', name: 'Obje', cat: 'dekor', w: 80, h: 80, z: 80 };

const TEMPLATES = [
  { id: 'empty', name: 'Boş plan', sub: '5 × 4 m', room: { w: 500, h: 400, wall: 15, height: 280 }, bare: true },
  { id: 'studio', name: 'Stüdyo', sub: '3,5 × 3 m', room: { w: 350, h: 300, wall: 12, height: 270 } },
  { id: 'room', name: 'Oda', sub: '5 × 4 m', room: { w: 500, h: 400, wall: 15, height: 280 } },
  { id: 'hall', name: 'Salon', sub: '6 × 5 m', room: { w: 600, h: 500, wall: 20, height: 300 } },
];

const DEF_LAYERS = { walls: true, objects: true, openings: true };

function blank(room, withOpenings) {
  const p = { version: 2, name: 'Yeni Plan', unit: 'cm', room: { ...room }, items: [], doors: [], windows: [], layers: { ...DEF_LAYERS } };
  if (withOpenings) {
    p.doors.push(mkOpening('door', 'S', Math.round(room.w * 0.2)));
    p.windows.push(mkOpening('window', 'N', Math.round(room.w / 2)));
  }
  return p;
}
function mkOpening(type, wall, pos) {
  return type === 'door'
    ? { id: uid(), wall, pos, w: 90, hinge: 'start', out: false, hgt: 210 }
    : { id: uid(), wall, pos, w: 120, sill: 90, hgt: 120 };
}
function sample() {
  const room = { w: 500, h: 400, wall: 15, height: 280 };
  const mk = (kind, x, y, rot, w, h, name) => { const d = BY_KIND[kind]; return { id: uid(), name: name || d.name, kind, x, y, w: w || d.w, h: h || d.h, rot: rot || 0, z: d.z }; };
  return {
    version: 2, name: 'Örnek Oturma Odası', unit: 'cm', room,
    items: [
      mk('rug', 140, 128, 0, 220, 150),
      mk('tv', 170, 6, 0),
      mk('sofa', 160, 292, 180),
      mk('coffee', 205, 175, 0),
      mk('armchair', 18, 188, 270),
      mk('shelf', 440, 235, 90),
      mk('plant', 436, 14, 0),
    ],
    doors: [{ id: uid(), wall: 'S', pos: 95, w: 90, hinge: 'start', out: false, hgt: 210 }],
    windows: [
      { id: uid(), wall: 'E', pos: 100, w: 110, sill: 90, hgt: 120 },
      { id: uid(), wall: 'W', pos: 300, w: 100, sill: 90, hgt: 120 },
    ],
    layers: { ...DEF_LAYERS },
  };
}

function fixOpening(room, o) {
  const L = wallLen(room, o.wall);
  const w = clamp(num(o.w, 90), 40, Math.max(40, L - 20));
  return { ...o, w, pos: clamp(num(o.pos, L / 2), w / 2, L - w / 2) };
}
function withRoom(p, room) {
  return { ...p, room, doors: p.doors.map((o) => fixOpening(room, o)), windows: p.windows.map((o) => fixOpening(room, o)) };
}

/* eski (v1) ve yeni (v2) proje biçimlerini normalleştirir */
function migrate(d) {
  if (!d || typeof d !== 'object' || !d.room || !Array.isArray(d.items)) return null;
  const room = {
    w: clamp(num(d.room.w, 500), 100, 3000),
    h: clamp(num(d.room.h, 400), 100, 3000),
    wall: clamp(num(d.room.wall, 15), 5, 60),
    height: clamp(num(d.room.height, 280), 200, 600),
  };
  const items = d.items.map((o) => {
    const def = BY_KIND[o.kind] || CATALOG.find((c) => c.name === o.name) || BOX_DEF;
    return {
      id: o.id || uid(), name: String(o.name || def.name), kind: def.kind,
      x: num(o.x, 0), y: num(o.y, 0), w: clamp(num(o.w, def.w), 10, 1000), h: clamp(num(o.h, def.h), 10, 1000),
      rot: ((Math.round(num(o.rot, 0)) % 360) + 360) % 360, z: clamp(num(o.z, def.z), 1, 400),
    };
  });
  const open = (list, type) => (Array.isArray(list) ? list : []).map((o) => {
    let wall = WALLS.includes(o.wall) ? o.wall : null;
    let pos = num(o.pos, NaN);
    if (!wall) { // v1: x,y,w,h
      const y = num(o.y, 0);
      wall = y <= 0 ? 'N' : y >= room.h - 20 ? 'S' : 'N';
      pos = num(o.x, 0) + num(o.w, 90) / 2;
    }
    const base = type === 'door'
      ? { id: o.id || uid(), wall, pos, w: num(o.w, 90), hinge: o.hinge === 'end' ? 'end' : 'start', out: !!o.out, hgt: num(o.hgt, 210) }
      : { id: o.id || uid(), wall, pos, w: num(o.w, 120) < 40 ? 120 : num(o.w, 120), sill: num(o.sill, 90), hgt: num(o.hgt, 120) };
    if (type === 'window' && num(o.w, 120) === 90 && !WALLS.includes(o.wall)) base.w = 120;
    return fixOpening(room, base);
  });
  return {
    version: 2, name: String(d.name || 'Yeni Plan').slice(0, 60), unit: 'cm', room, items,
    doors: open(d.doors, 'door'), windows: open(d.windows, 'window'),
    layers: { ...DEF_LAYERS, ...(d.layers || {}) },
  };
}
function loadProject() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) { const m = migrate(JSON.parse(raw)); if (m) return m; }
  } catch (e) { /* yoksay */ }
  return sample();
}
function loadUi() {
  const d = { theme: 'auto', snap: true, grid: true, dims: true, view: '2d' };
  try { Object.assign(d, JSON.parse(localStorage.getItem(UI_KEY)) || {}); } catch (e) { /* yoksay */ }
  return d;
}

function aabb(o) {
  const t = o.rot * Math.PI / 180, c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t));
  const ex = (o.w * c + o.h * s) / 2, ey = (o.w * s + o.h * c) / 2, cx = o.x + o.w / 2, cy = o.y + o.h / 2;
  return { cx, cy, ex, ey, l: cx - ex, r: cx + ex, t: cy - ey, b: cy + ey };
}
const outOfRoom = (o, room) => { const a = aabb(o); return a.l < -0.5 || a.t < -0.5 || a.r > room.w + 0.5 || a.b > room.h + 0.5; };
const alongOf = (wall, pt) => (wall === 'N' || wall === 'S' ? pt.x : pt.y);
function nearestWall(room, pt) {
  const t = room.wall;
  const d = { N: Math.abs(pt.y + t / 2), S: Math.abs(pt.y - room.h - t / 2), W: Math.abs(pt.x + t / 2), E: Math.abs(pt.x - room.w - t / 2) };
  return WALLS.reduce((a, b) => (d[b] < d[a] ? b : a), 'N');
}

/* ------------------------------------------------------------------ 2 · İKONLAR */
const ICONS = {
  select: <path d="M5.5 3.5 18.5 9.5l-5.6 1.9-2.4 6.1z" />,
  room: <><rect x="4" y="5" width="16" height="14" rx="1.6" strokeDasharray="3 2.4" /><path d="M12 9.5v5M9.5 12h5" /></>,
  move: <path d="M12 3v18M3 12h18M12 3 9.5 5.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5" />,
  door: <><path d="M6.5 20.5V5.2c0-.9.7-1.7 1.7-1.7h7.6c1 0 1.7.8 1.7 1.7v15.3M4 20.5h16" /><circle cx="14.4" cy="12.4" r=".7" fill="currentColor" /></>,
  window: <><rect x="4.5" y="4" width="15" height="16" rx="1.8" /><path d="M12 4v16M4.5 12h15" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  undo: <path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />,
  redo: <path d="m15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4" /></>,
  moon: <path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z" />,
  download: <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />,
  upload: <path d="M12 15.5V4.5M7.5 9 12 4.5 16.5 9M5 19.5h14" />,
  fit: <path d="M4 9V5.8C4 4.8 4.8 4 5.8 4H9M15 4h3.2c1 0 1.8.8 1.8 1.8V9M20 15v3.2c0 1-.8 1.8-1.8 1.8H15M9 20H5.8C4.8 20 4 19.2 4 18.2V15" />,
  grid: <path d="M4 4h16v16H4zM4 9.33h16M4 14.67h16M9.33 4v16M14.67 4v16" />,
  magnet: <path d="M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4zM6 8h4M14 8h4" />,
  ruler: <path d="m3.5 16.5 13-13 4 4-13 13zM7.5 12.5l2 2M10 10l1.5 1.5M12.5 7.5l2 2" />,
  layers: <path d="m12 3 9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5" />,
  library: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.6" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6" /></>,
  sliders: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  trash: <path d="M4.5 7h15M9.5 7V4.5h5V7M6.8 7l.9 12a1.6 1.6 0 0 0 1.6 1.5h5.4a1.6 1.6 0 0 0 1.6-1.5l.9-12M10 11v6M14 11v6" />,
  rotate: <path d="M19.5 12A7.5 7.5 0 1 1 17.3 6.7M19.5 4v4.5H15" />,
  copy: <><rect x="8.5" y="8.5" width="11" height="11" rx="2.2" /><path d="M15.5 8.5V6.7c0-1.2-1-2.2-2.2-2.2H6.7c-1.2 0-2.2 1-2.2 2.2v6.6c0 1.2 1 2.2 2.2 2.2h1.8" /></>,
  cube: <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" />,
  plan: <path d="M4 4h16v16H4zM10 4v6H4M14 20v-7h6" />,
  split: <><rect x="4" y="4.5" width="16" height="15" rx="2" /><path d="M12 4.5v15" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  search: <><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></>,
  chevron: <path d="m6 9 6 6 6-6" />,
  file: <path d="M7 3.5h6.5L19 9v10.5a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 19.5v-14A1.5 1.5 0 0 1 7 3.5zM13 3.8V9h5.5" />,
  image: <><rect x="4" y="4.5" width="16" height="15" rx="2.2" /><circle cx="9" cy="10" r="1.5" /><path d="m4.5 17 4.5-4.5 3.5 3.5 2.5-2.5 4.5 4.5" /></>,
  vector: <><circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M7.5 16.5c4-1 5-3 6-6s1.5-3 3-3.5" /></>,
  braces: <path d="M9 4.5C7 4.5 7 6 7 7.5v2c0 1.4-1 2.5-3 2.5 2 0 3 1.100 3 2.500v2c0 1.500 0 3 2 3M15 4.5c2 0 2 1.500 2 3v2c0 1.400 1 2.500 3 2.500-2 0-3 1.100-3 2.500v2c0 1.500 0 3-2 3" />,
  flip: <path d="M12 3.5v17M8 7 3.500 12 8 17zM16 7l4.500 5L16 17z" />,
  warn: <path d="M12 4 3 19.500h18zM12 10v4.200M12 16.800h.01" />,
  info: <><circle cx="12" cy="12" r="8.500" /><path d="M12 11v5M12 8h.01" /></>,
  orbit: <><ellipse cx="12" cy="12" rx="9" ry="3.800" transform="rotate(-25 12 12)" /><circle cx="12" cy="12" r="2.200" /></>,
  top: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 9h16" /></>,
  file_new: <path d="M7 3.500h6.500L19 9v10.500a1.500 1.500 0 0 1-1.500 1.500h-10A1.500 1.500 0 0 1 6 19.500v-14A1.500 1.500 0 0 1 7 3.500zM12.500 12v5M10 14.500h5" />,
  dots: <><circle cx="5.500" cy="12" r="1.200" fill="currentColor" /><circle cx="12" cy="12" r="1.200" fill="currentColor" /><circle cx="18.500" cy="12" r="1.200" fill="currentColor" /></>,
};
function Icon({ n, size = 20, sw = 1.7 }) {
  return (
    <svg className="ic" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {ICONS[n]}
    </svg>
  );
}
function Logo({ size = 30 }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8.500" fill="var(--accent)" />
      <path d="M8 9.500h16v13H8z" fill="none" stroke="#fff" strokeWidth="1.800" strokeLinejoin="round" />
      <path d="M8 15h7v7.500M19 9.500V15h5" fill="none" stroke="#fff" strokeWidth="1.800" strokeLinejoin="round" strokeLinecap="round" opacity=".92" />
    </svg>
  );
}

/* ------------------------------------------------------------------ 3 · PLAN SEMBOLLERİ (üstten görünüm, yerel orta nokta merkezli) */
const F2 = 'var(--obj-fill2)';
function seatSym(w, h, u, n, arm) {
  const hw = w / 2, hh = h / 2, back = h * 0.3, rr = Math.min(10, h * 0.14), cw = (w - 2 * arm) / n, g = u * 1.4;
  const cush = [];
  for (let i = 0; i < n; i++) cush.push(<rect key={i} x={-hw + arm + i * cw + g} y={-hh + back} width={cw - 2 * g} height={h - back - 2 * g} rx={Math.min(6, cw / 6)} fill="none" strokeWidth={u} />);
  return (
    <>
      <rect x={-hw} y={-hh} width={w} height={h} rx={rr} />
      <rect x={-hw} y={-hh} width={w} height={back} rx={rr} fill={F2} />
      <rect x={-hw} y={-hh + back * 0.55} width={arm} height={h - back * 0.55} rx={Math.min(7, arm / 2)} fill={F2} />
      <rect x={hw - arm} y={-hh + back * 0.55} width={arm} height={h - back * 0.55} rx={Math.min(7, arm / 2)} fill={F2} />
      {cush}
    </>
  );
}
const SYM = {
  sofa: (w, h, u) => seatSym(w, h, u, Math.max(2, Math.round((w - 20) / 62)), Math.min(w * 0.1, 16)),
  armchair: (w, h, u) => seatSym(w, h, u, 1, Math.min(w * 0.11, 12)),
  chair: (w, h, u) => (
    <>
      <rect x={-w / 2} y={-h / 2 + h * 0.2} width={w} height={h * 0.8} rx={Math.min(6, w / 5)} />
      <rect x={-w / 2 + w * 0.06} y={-h / 2} width={w * 0.88} height={h * 0.2} rx={Math.min(4, h / 8)} fill={F2} />
    </>
  ),
  coffee: (w, h, u) => (
    <>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={Math.min(8, h / 5)} />
      <rect x={-w / 2 + w * 0.07} y={-h / 2 + h * 0.12} width={w * 0.86} height={h * 0.76} rx={Math.min(5, h / 8)} fill="none" strokeWidth={u} />
    </>
  ),
  table: (w, h, u) => (
    <>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={Math.min(6, h / 8)} />
      <rect x={-w / 2 + Math.min(8, w * 0.06)} y={-h / 2 + Math.min(8, h * 0.08)} width={w - 2 * Math.min(8, w * 0.06)} height={h - 2 * Math.min(8, h * 0.08)} rx={3} fill="none" strokeWidth={u} />
    </>
  ),
  bed: (w, h, u) => {
    const pw = w * 0.4, ph = Math.min(h * 0.14, 34);
    return (
      <>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={5} />
        <rect x={-w / 2} y={-h / 2} width={w} height={h * 0.055} rx={3} fill={F2} />
        <rect x={-w / 2 + w * 0.06} y={-h / 2 + h * 0.09} width={pw} height={ph} rx={Math.min(9, ph / 2)} fill={F2} />
        <rect x={w / 2 - w * 0.06 - pw} y={-h / 2 + h * 0.09} width={pw} height={ph} rx={Math.min(9, ph / 2)} fill={F2} />
        <rect x={-w / 2 + w * 0.03} y={-h / 2 + h * 0.36} width={w * 0.94} height={h * 0.62} rx={4} fill="none" strokeWidth={u} />
        <path d={`M${-w / 2 + w * 0.03} ${-h / 2 + h * 0.42}H${w / 2 - w * 0.03}`} fill="none" strokeWidth={u} />
      </>
    );
  },
  nightstand: (w, h, u) => (
    <>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={3} />
      <path d={`M${-w / 2} ${h * 0.12}H${w / 2}`} fill="none" strokeWidth={u} />
      <circle cx={0} cy={-h * 0.18} r={Math.min(w, h) * 0.17} fill={F2} strokeWidth={u} />
    </>
  ),
  wardrobe: (w, h, u) => (
    <>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={2} />
      <path d={`M0 ${-h / 2}V${h / 2}`} fill="none" strokeWidth={u} />
      <path d={`M${-w / 2} ${-h / 2}L0 ${h / 2}L${w / 2} ${-h / 2}`} fill="none" strokeWidth={u} opacity=".45" />
      <circle cx={-w * 0.05} cy={h * 0.3} r={Math.max(1.5, h * 0.035)} fill="var(--obj-stroke)" stroke="none" />
      <circle cx={w * 0.05} cy={h * 0.3} r={Math.max(1.5, h * 0.035)} fill="var(--obj-stroke)" stroke="none" />
    </>
  ),
  fridge: (w, h, u) => (
    <>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4} />
      <rect x={-w / 2 + w * 0.06} y={-h / 2 + h * 0.06} width={w * 0.88} height={h * 0.88} rx={3} fill="none" strokeWidth={u} />
      <path d={`M${-w * 0.28} ${h * 0.34}H${w * 0.28}`} fill="none" strokeWidth={u * 2.2} />
    </>
  ),
  stove: (w, h, u) => {
    const r = Math.min(w, h) * 0.16, ox = w * 0.24, oy = h * 0.24;
    const b = [[-ox, -oy], [ox, -oy], [-ox, oy], [ox, oy]];
    return (
      <>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={3} />
        {b.map(([x, y], i) => (<g key={i}><circle cx={x} cy={y} r={r} fill="none" /><circle cx={x} cy={y} r={r * 0.45} fill="none" strokeWidth={u} /></g>))}
      </>
    );
  },
  shower: (w, h, u) => (
    <>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={3} />
      <rect x={-w / 2 + w * 0.07} y={-h / 2 + h * 0.07} width={w * 0.86} height={h * 0.86} rx={2} fill="none" strokeWidth={u} />
      <path d={`M${-w / 2 + w * 0.07} ${-h / 2 + h * 0.07}L${w / 2 - w * 0.07} ${h / 2 - h * 0.07}`} fill="none" strokeWidth={u} opacity=".55" />
      <circle cx={0} cy={0} r={Math.min(w, h) * 0.06} fill="none" strokeWidth={u} />
    </>
  ),
  sink: (w, h, u) => (
    <>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={3} />
      <rect x={-w * 0.36} y={-h * 0.2} width={w * 0.72} height={h * 0.62} rx={Math.min(w, h) * 0.22} fill={F2} strokeWidth={u * 1.1} />
      <circle cx={0} cy={h * 0.1} r={Math.min(w, h) * 0.04} fill="none" strokeWidth={u} />
      <circle cx={0} cy={-h * 0.34} r={Math.min(w, h) * 0.05} fill="var(--obj-stroke)" stroke="none" />
    </>
  ),
  toilet: (w, h, u) => (
    <>
      <rect x={-w * 0.4} y={-h / 2} width={w * 0.8} height={h * 0.26} rx={3} />
      <ellipse cx={0} cy={h * 0.14} rx={w * 0.43} ry={h * 0.36} />
      <ellipse cx={0} cy={h * 0.15} rx={w * 0.28} ry={h * 0.24} fill={F2} strokeWidth={u} />
    </>
  ),
  bath: (w, h, u) => {
    const rr = Math.min(w, h) * 0.2;
    return (
      <>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={Math.min(10, h * 0.16)} />
        <rect x={-w / 2 + h * 0.1} y={-h / 2 + h * 0.1} width={w - h * 0.2} height={h * 0.8} rx={rr} fill={F2} strokeWidth={u} />
        <circle cx={-w / 2 + h * 0.34} cy={0} r={Math.min(4, h * 0.04)} fill="none" strokeWidth={u} />
        <circle cx={w / 2 - h * 0.2} cy={0} r={Math.min(4, h * 0.05)} fill="var(--obj-stroke)" stroke="none" />
      </>
    );
  },
  tv: (w, h, u) => (
    <>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={2} />
      <rect x={-w * 0.3} y={-h * 0.14} width={w * 0.6} height={h * 0.28} rx={1.5} fill={F2} strokeWidth={u} />
      <path d={`M${-w / 2 + 1} ${h * 0.3}H${w / 2 - 1}`} fill="none" strokeWidth={u} opacity=".5" />
    </>
  ),
  shelf: (w, h, u) => {
    const n = Math.max(2, Math.round(w / 30)), ls = [];
    for (let i = 1; i < n; i++) ls.push(<path key={i} d={`M${-w / 2 + (w * i) / n} ${-h / 2}V${h / 2}`} fill="none" strokeWidth={u} />);
    return (<><rect x={-w / 2} y={-h / 2} width={w} height={h} rx={1.5} />{ls}</>);
  },
  plant: (w, h, u) => {
    const r = Math.min(w, h) / 2, ls = [];
    for (let i = 0; i < 7; i++) ls.push(<ellipse key={i} cx={r * 0.46} cy={0} rx={r * 0.5} ry={r * 0.2} transform={`rotate(${i * (360 / 7) + 12})`} fill={F2} strokeWidth={u} />);
    return (<><circle cx={0} cy={0} r={r} fill="none" strokeWidth={u} opacity=".55" />{ls}<circle cx={0} cy={0} r={r * 0.14} fill="var(--obj-stroke)" stroke="none" /></>);
  },
  rug: (w, h, u) => (
    <>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={3} fill={F2} />
      <rect x={-w / 2 + Math.min(10, w * 0.05)} y={-h / 2 + Math.min(10, h * 0.07)} width={w - 2 * Math.min(10, w * 0.05)} height={h - 2 * Math.min(10, h * 0.07)} rx={2} fill="none" strokeWidth={u} strokeDasharray={`${4 * u} ${3 * u}`} />
    </>
  ),
  box: (w, h, u) => (
    <>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={3} />
      <path d={`M${-w / 2} ${-h / 2}L${w / 2} ${h / 2}M${w / 2} ${-h / 2}L${-w / 2} ${h / 2}`} fill="none" strokeWidth={u} opacity=".4" />
    </>
  ),
};
function PlanSymbol({ kind, w, h, u }) {
  const fn = SYM[kind] || SYM.box;
  return (
    <g fill="var(--obj-fill)" stroke="var(--obj-stroke)" strokeWidth={1.3 * u} strokeLinejoin="round" strokeLinecap="round">
      {fn(w, h, u)}
    </g>
  );
}
function Thumb({ kind, w, h, size = 56 }) {
  const m = Math.max(w, h), u = m / size, pad = 3 * u;
  return (
    <svg className="thumb" width={size} height={size} viewBox={`${-w / 2 - pad} ${-h / 2 - pad} ${w + 2 * pad} ${h + 2 * pad}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <PlanSymbol kind={kind} w={w} h={h} u={u} />
    </svg>
  );
}

/* ------------------------------------------------------------------ 4 · DURUM YÖNETİMİ (geri al / yinele dahil) */
function useStore(init) {
  const S = useRef(null);
  const apiRef = useRef(null);
  const [, force] = useState(0);
  if (!S.current) S.current = { p: init(), past: [], future: [], key: null, t: 0, gesture: null };
  if (!apiRef.current) {
    const st = S.current;
    const bump = () => force((n) => n + 1);
    apiRef.current = {
      get p() { return st.p; },
      get canUndo() { return st.past.length > 0; },
      get canRedo() { return st.future.length > 0; },
      /* kayıtlı değişiklik; aynı key ile hızlı ardışık düzenlemeler tek adımda birleşir */
      set(next, key) {
        const n = typeof next === 'function' ? next(st.p) : next;
        if (n === st.p) return;
        const now = Date.now();
        if (!(key && key === st.key && now - st.t < 900)) { st.past = [...st.past.slice(-59), st.p]; st.future = []; }
        st.key = key || null; st.t = now; st.p = n; bump();
      },
      live(next) { const n = typeof next === 'function' ? next(st.p) : next; if (n !== st.p) { st.p = n; bump(); } },
      mark() { st.gesture = st.p; },
      end() {
        if (st.gesture && st.gesture !== st.p) { st.past = [...st.past.slice(-59), st.gesture]; st.future = []; st.key = null; bump(); }
        st.gesture = null;
      },
      undo() { if (!st.past.length) return; st.future = [st.p, ...st.future]; st.p = st.past[st.past.length - 1]; st.past = st.past.slice(0, -1); st.key = null; bump(); },
      redo() { if (!st.future.length) return; st.past = [...st.past, st.p]; st.p = st.future[0]; st.future = st.future.slice(1); st.key = null; bump(); },
    };
  }
  return apiRef.current;
}
function useMedia(q) {
  const [m, setM] = useState(() => (window.matchMedia ? matchMedia(q).matches : false));
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = matchMedia(q), h = () => setM(mq.matches);
    h();
    if (mq.addEventListener) mq.addEventListener('change', h); else mq.addListener(h);
    return () => { if (mq.removeEventListener) mq.removeEventListener('change', h); else mq.removeListener(h); };
  }, [q]);
  return m;
}

/* ------------------------------------------------------------------ 5 · 2D PLAN */
const HALO = { paintOrder: 'stroke', stroke: 'var(--canvas)', strokeLinejoin: 'round' };
const HALO_OBJ = { paintOrder: 'stroke', stroke: 'var(--obj-fill)', strokeLinejoin: 'round' };

const Opening = memo(function Opening({ o, type, room, u }) {
  const t = room.wall, u0 = o.pos - o.w / 2, u1 = o.pos + o.w / 2;
  const end = o.hinge === 'end';
  const hu = end ? u1 : u0, ou = end ? u0 : u1;
  return (
    <g transform={wallM(o.wall, room)} data-kind={type} data-id={o.id} className="opening">
      <rect x={u0} y={-t} width={o.w} height={t} fill="var(--floor)" />
      <path d={`M${u0} ${-t}V0M${u1} ${-t}V0`} fill="none" stroke="var(--wall)" strokeWidth={1.4 * u} />
      {type === 'door' ? (
        <g transform={o.out ? `matrix(1 0 0 -1 0 ${-t})` : undefined}>
          <path d={`M${hu} ${o.w}A${o.w} ${o.w} 0 0 ${end ? 1 : 0} ${ou} 0`} fill="none" stroke="var(--door)" strokeWidth={1.1 * u} strokeDasharray={`${3 * u} ${2.4 * u}`} />
          <rect x={hu - 2} y={0} width={4} height={o.w} fill="var(--door-leaf)" stroke="var(--door)" strokeWidth={1.1 * u} />
        </g>
      ) : (
        <>
          <path d={`M${u0} ${-t}H${u1}M${u0} 0H${u1}`} fill="none" stroke="var(--wall)" strokeWidth={1.2 * u} />
          <path d={`M${u0} ${-t / 2}H${u1}`} fill="none" stroke="var(--glass)" strokeWidth={Math.max(2.5, t * 0.22)} />
        </>
      )}
      <rect x={u0} y={-t - 3 * u} width={o.w} height={t + 6 * u} fill="transparent" />
    </g>
  );
});

const Item = memo(function Item({ o, u, k, oob, label }) {
  const showLabel = label && k * o.w > 78 && k * Math.min(o.w, o.h) > 30;
  return (
    <g transform={`translate(${o.x + o.w / 2} ${o.y + o.h / 2}) rotate(${o.rot})`} data-kind="item" data-id={o.id} className="item">
      <rect x={-o.w / 2} y={-o.h / 2} width={o.w} height={o.h} fill="transparent" />
      <PlanSymbol kind={o.kind} w={o.w} h={o.h} u={u} />
      {oob && <rect x={-o.w / 2} y={-o.h / 2} width={o.w} height={o.h} rx="3" fill="none" stroke="var(--warn)" strokeWidth={2 * u} strokeDasharray={`${5 * u} ${3 * u}`} pointerEvents="none" />}
      {showLabel && (
        <text transform={`rotate(${-o.rot})`} textAnchor="middle" dominantBaseline="central" fontSize={11 * u} fill="var(--label)" strokeWidth={3 * u} style={HALO_OBJ} pointerEvents="none">{o.name}</text>
      )}
    </g>
  );
});

function DimLine({ x1, y1, x2, y2, text, u, rot, off }) {
  const tk = 5 * u, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const horiz = y1 === y2;
  return (
    <g stroke="var(--dim)" strokeWidth={u} fill="none" pointerEvents="none">
      <path d={horiz ? `M${x1} ${y1}H${x2}M${x1} ${y1 - tk}V${y1 + tk}M${x2} ${y1 - tk}V${y1 + tk}` : `M${x1} ${y1}V${y2}M${x1 - tk} ${y1}H${x1 + tk}M${x1 - tk} ${y2}H${x1 + tk}`} />
      <text x={horiz ? mx : mx + off} y={horiz ? my - 8 * u : my} textAnchor="middle" dominantBaseline={horiz ? 'auto' : 'central'} fontSize={12 * u} fill="var(--dim-text)" stroke="var(--canvas)" strokeWidth={3 * u} style={{ ...HALO, fontVariantNumeric: 'tabular-nums' }} transform={rot ? `rotate(${rot} ${mx + off} ${my})` : undefined}>{text}</text>
    </g>
  );
}

/* Ekran + dışa aktarma için ortak, saf çizim katmanı (seçim arayüzü burada yok) */
function PlanContent({ p, k, layers, dims, labels = true }) {
  const u = 1 / k, { w, h, wall: t } = p.room;
  const L = layers || DEF_LAYERS;
  return (
    <g className="plan-content">
      <rect data-kind="floor" x={0} y={0} width={w} height={h} fill="var(--floor)" />
      {L.walls && (
        <path data-kind="room" d={`M${-t} ${-t}h${w + 2 * t}v${h + 2 * t}h${-(w + 2 * t)}zM0 0v${h}h${w}v${-h}z`} fillRule="evenodd" fill="var(--wall)" />
      )}
      {L.openings && p.doors.map((o) => <Opening key={o.id} o={o} type="door" room={p.room} u={u} />)}
      {L.openings && p.windows.map((o) => <Opening key={o.id} o={o} type="window" room={p.room} u={u} />)}
      {L.objects && p.items.map((o) => <Item key={o.id} o={o} u={u} k={k} oob={outOfRoom(o, p.room)} label={labels} />)}
      {dims && (
        <g className="dims">
          <DimLine x1={0} y1={-t - 30 * u} x2={w} y2={-t - 30 * u} text={`${f1(w)} cm`} u={u} />
          <DimLine x1={w + t + 30 * u} y1={0} x2={w + t + 30 * u} y2={h} text={`${f1(h)} cm`} u={u} rot={90} off={14 * u} />
        </g>
      )}
    </g>
  );
}

const Handle = ({ x, y, h, f, u, cursor, hit, r = 5.5 }) => (
  <g transform={`translate(${x} ${y})`} data-kind="handle" data-h={h} data-for={f} style={{ cursor }}>
    <circle r={hit * u} fill="transparent" />
    <circle r={r * u} fill="var(--handle)" stroke="var(--accent)" strokeWidth={1.6 * u} />
  </g>
);

function PlanOverlay({ p, sel, u, k, dims, draft, coarse }) {
  const hit = coarse ? 22 : 13;
  const { w, h, wall: t } = p.room;
  const out = [];
  if (draft) {
    const x = Math.min(draft.a.x, draft.b.x), y = Math.min(draft.a.y, draft.b.y), dw = Math.abs(draft.b.x - draft.a.x), dh = Math.abs(draft.b.y - draft.a.y);
    out.push(
      <g key="draft" pointerEvents="none">
        <rect x={x} y={y} width={dw} height={dh} fill="var(--accent-weak)" stroke="var(--accent)" strokeWidth={1.6 * u} strokeDasharray={`${6 * u} ${4 * u}`} />
        <text x={x + dw / 2} y={y + dh / 2} textAnchor="middle" dominantBaseline="central" fontSize={13 * u} fill="var(--accent)" strokeWidth={3 * u} style={HALO}>{f1(dw)} × {f1(dh)} cm</text>
      </g>
    );
  }
  if (sel && sel.t === 'room') {
    out.push(
      <g key="room">
        <path d={`M${-t} ${-t}h${w + 2 * t}v${h + 2 * t}h${-(w + 2 * t)}z`} fill="none" stroke="var(--accent)" strokeWidth={1.8 * u} pointerEvents="none" />
        <Handle x={w + t} y={h / 2} h="e" f="room" u={u} cursor="ew-resize" hit={hit} />
        <Handle x={w / 2} y={h + t} h="s" f="room" u={u} cursor="ns-resize" hit={hit} />
        <Handle x={w + t} y={h + t} h="se" f="room" u={u} cursor="nwse-resize" hit={hit} />
      </g>
    );
  }
  if (sel && (sel.t === 'door' || sel.t === 'window')) {
    const o = (sel.t === 'door' ? p.doors : p.windows).find((q) => q.id === sel.id);
    if (o) {
      const u0 = o.pos - o.w / 2, u1 = o.pos + o.w / 2;
      out.push(
        <g key="op" transform={wallM(o.wall, p.room)}>
          <rect x={u0 - 2 * u} y={-t - 2 * u} width={o.w + 4 * u} height={t + 4 * u} rx={2 * u} fill="var(--accent-weak)" stroke="var(--accent)" strokeWidth={1.6 * u} pointerEvents="none" />
          <Handle x={u0} y={-t / 2} h="o0" f="opening" u={u} cursor="ew-resize" hit={hit} />
          <Handle x={u1} y={-t / 2} h="o1" f="opening" u={u} cursor="ew-resize" hit={hit} />
        </g>
      );
    }
  }
  if (sel && sel.t === 'item') {
    const o = p.items.find((q) => q.id === sel.id);
    if (o) {
      const a = aabb(o), hw = o.w / 2, hh = o.h / 2, rd = 26 * u;
      const guides = [];
      if (dims) {
        const g = (key, x1, y1, x2, y2, v) => {
          if (v < 1) return;
          guides.push(
            <g key={key} stroke="var(--guide)" strokeWidth={u} fill="none" pointerEvents="none">
              <path d={`M${x1} ${y1}L${x2} ${y2}`} strokeDasharray={`${3 * u} ${3 * u}`} />
              <text x={(x1 + x2) / 2} y={(y1 + y2) / 2} textAnchor="middle" dominantBaseline="central" fontSize={10.5 * u} fill="var(--guide-text)" stroke="var(--canvas)" strokeWidth={3 * u} style={{ ...HALO, fontVariantNumeric: 'tabular-nums' }}>{Math.round(v)}</text>
            </g>
          );
        };
        g('l', 0, a.cy, a.l, a.cy, a.l); g('r', a.r, a.cy, w, a.cy, w - a.r); g('t', a.cx, 0, a.cx, a.t, a.t); g('b', a.cx, a.b, a.cx, h, h - a.b);
      }
      out.push(
        <g key="item">
          {guides}
          <g transform={`translate(${a.cx} ${a.cy}) rotate(${o.rot})`}>
            <rect x={-hw} y={-hh} width={o.w} height={o.h} rx={2 * u} fill="var(--accent-weak)" stroke="var(--accent)" strokeWidth={1.7 * u} pointerEvents="none" />
            <path d={`M0 ${-hh}V${-hh - rd}`} stroke="var(--accent)" strokeWidth={1.4 * u} pointerEvents="none" />
            <Handle x={0} y={-hh - rd} h="rot" f="item" u={u} cursor="grab" hit={hit} />
            <Handle x={-hw} y={-hh} h="nw" f="item" u={u} cursor="nwse-resize" hit={hit} r={5} />
            <Handle x={hw} y={-hh} h="ne" f="item" u={u} cursor="nesw-resize" hit={hit} r={5} />
            <Handle x={hw} y={hh} h="se" f="item" u={u} cursor="nwse-resize" hit={hit} r={5} />
            <Handle x={-hw} y={hh} h="sw" f="item" u={u} cursor="nesw-resize" hit={hit} r={5} />
          </g>
          <g transform={`translate(${a.cx} ${a.b + 20 * u})`} pointerEvents="none">
            <text textAnchor="middle" dominantBaseline="central" fontSize={11.5 * u} fill="var(--text)" stroke="var(--canvas)" strokeWidth={3.5 * u} style={{ ...HALO, fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
              {f1(o.w)} × {f1(o.h)} cm{o.rot ? ` · ${o.rot}°` : ''}
            </text>
          </g>
        </g>
      );
    }
  }
  return <g className="plan-ui">{out}</g>;
}

const NICE = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
const GRID_STEPS = [[10, 100], [50, 250], [100, 500], [500, 2500], [1000, 5000], [5000, 25000]];

function PlanCanvas({ api, ui, sel, setSel, tool, setTool, actions, canvasRef, fitKey, coarse, toast }) {
  const p = api.p;
  const wrap = useRef(null), svg = useRef(null), coordEl = useRef(null);
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [size, setSizeS] = useState({ w: 0, h: 0 });
  const sizeRef = useRef(size);
  const [view, setViewS] = useState({ x: 0, y: 0, k: 1 });
  const viewRef = useRef(view);
  const setView = (v) => { viewRef.current = v; setViewS(v); };
  const pts = useRef(new Map());
  const gest = useRef(null);
  const space = useRef(false);
  const [draft, setDraft] = useState(null);
  const didFit = useRef(false);
  const L = useRef({});
  L.current = { p, ui, tool, sel };

  const fit = useCallback((sz) => {
    const s = sz || sizeRef.current; if (!s.w || !s.h) return;
    const r = L.current.p.room, small = s.w < 620;
    const padX = small ? 32 : 120, padY = small ? 150 : 130;
    const bw = r.w + 2 * r.wall + 130, bh = r.h + 2 * r.wall + 110;
    const k = clamp(Math.min((s.w - padX) / bw, (s.h - padY) / bh), 0.05, 6);
    setView({ k, x: (s.w - r.w * k) / 2, y: (s.h - r.h * k) / 2 + (small ? -6 : 8) });
  }, []);
  const zoomAt = useCallback((f, cx, cy) => {
    const v = viewRef.current, k = clamp(v.k * f, 0.05, 8), wx = (cx - v.x) / v.k, wy = (cy - v.y) / v.k;
    setView({ k, x: cx - wx * k, y: cy - wy * k });
  }, []);

  useEffect(() => {
    canvasRef.current = {
      fit: () => fit(),
      center: () => { const v = viewRef.current, s = sizeRef.current; return { x: (s.w / 2 - v.x) / v.k, y: (s.h / 2 - v.y) / v.k }; },
    };
    return () => { canvasRef.current = null; };
  }, [fit, canvasRef]);

  useLayoutEffect(() => {
    const el = wrap.current; if (!el) return undefined;
    const apply = () => {
      const r = el.getBoundingClientRect(), nw = Math.round(r.width), nh = Math.round(r.height), old = sizeRef.current;
      if (!nw || !nh || (nw === old.w && nh === old.h)) return;
      const ns = { w: nw, h: nh };
      sizeRef.current = ns; setSizeS(ns);
      if (!didFit.current) { didFit.current = true; fit(ns); } else if (old.w) { const v = viewRef.current; setView({ ...v, x: v.x + (nw - old.w) / 2, y: v.y + (nh - old.h) / 2 }); }
    };
    apply();
    const ro = new ResizeObserver(apply); ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);
  useEffect(() => { if (didFit.current) fit(); }, [fitKey, fit]);

  /* tekerlek: yakınlaştır (passive:false gerekir) */
  useEffect(() => {
    const el = svg.current; if (!el) return undefined;
    const h = (e) => {
      e.preventDefault();
      const r = el.getBoundingClientRect(), dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomAt(Math.exp(-dy * (e.ctrlKey ? 0.012 : 0.0016)), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', h, { passive: false });
    return () => el.removeEventListener('wheel', h);
  }, [zoomAt]);
  useEffect(() => {
    const dn = (e) => { if (e.code === 'Space' && !/INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ''))) { space.current = true; } };
    const up = (e) => { if (e.code === 'Space') space.current = false; };
    window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); };
  }, []);

  const toWorld = (e) => {
    const r = svg.current.getBoundingClientRect(), v = viewRef.current;
    return { x: (e.clientX - r.left - v.x) / v.k, y: (e.clientY - r.top - v.y) / v.k };
  };
  const sp = (v) => (L.current.ui.snap ? Math.round(v / SNAP) * SNAP : Math.round(v));
  const spt = (pt) => ({ x: sp(pt.x), y: sp(pt.y) });

  const onDown = (e) => {
    if (e.pointerType === 'mouse' && e.button > 1) return;
    try { svg.current.setPointerCapture(e.pointerId); } catch (err) { /* yoksay */ }
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const v = viewRef.current;
    if (pts.current.size === 2) {
      api.end(); gest.current = null;
      const [a, b] = [...pts.current.values()];
      const r = svg.current.getBoundingClientRect(), mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
      gest.current = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, v0: v, mx, my, wx: (mx - v.x) / v.k, wy: (my - v.y) / v.k };
      return;
    }
    if (pts.current.size > 2) return;
    const cur = L.current;
    const el = e.target.closest ? e.target.closest('[data-kind]') : null;
    const kind = el && el.dataset.kind, id = el && el.dataset.id;
    const pt = toWorld(e);
    if (e.button === 1 || cur.tool === 'hand' || space.current) { gest.current = { type: 'pan', sx: e.clientX, sy: e.clientY, v0: v, moved: 0 }; return; }
    if (cur.tool === 'room') { const a = spt(pt); gest.current = { type: 'room', a }; setDraft({ a, b: a }); return; }
    if (kind === 'handle') {
      api.mark();
      const f = el.dataset.for, hh = el.dataset.h;
      gest.current = { type: 'handle', f, h: hh, off: { x: pt.x - cur.p.room.w, y: pt.y - cur.p.room.h } };
      return;
    }
    if (kind === 'item') {
      const it = cur.p.items.find((o) => o.id === id); if (!it) return;
      setSel({ t: 'item', id }); api.mark();
      gest.current = { type: 'item', id, off: { x: pt.x - it.x, y: pt.y - it.y }, moved: false };
      return;
    }
    if (kind === 'door' || kind === 'window') {
      const list = kind === 'door' ? cur.p.doors : cur.p.windows, o = list.find((q) => q.id === id); if (!o) return;
      setSel({ t: kind, id }); api.mark();
      gest.current = { type: 'opening', kind, id, off: alongOf(o.wall, pt) - o.pos };
      return;
    }
    gest.current = { type: 'pan', sx: e.clientX, sy: e.clientY, v0: v, moved: 0, tap: kind === 'room' ? 'room' : 'clear' };
  };

  const onMove = (e) => {
    if (pts.current.has(e.pointerId)) pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gest.current;
    if (coordEl.current && svg.current) { const q = toWorld(e); coordEl.current.textContent = `X ${Math.round(q.x)}  Y ${Math.round(q.y)} cm`; }
    if (!g) return;
    const cur = L.current, room = cur.p.room;
    if (g.type === 'pinch') {
      if (pts.current.size < 2) return;
      const [a, b] = [...pts.current.values()], r = svg.current.getBoundingClientRect();
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
      const k = clamp(g.v0.k * d / g.d0, 0.05, 8);
      setView({ k, x: mx - g.wx * k, y: my - g.wy * k });
      return;
    }
    if (g.type === 'pan') {
      const dx = e.clientX - g.sx, dy = e.clientY - g.sy; g.moved = Math.max(g.moved, Math.hypot(dx, dy));
      setView({ ...g.v0, x: g.v0.x + dx, y: g.v0.y + dy });
      return;
    }
    const pt = toWorld(e);
    if (g.type === 'room') { setDraft({ a: g.a, b: spt(pt) }); return; }
    if (g.type === 'item') {
      const it = cur.p.items.find((o) => o.id === g.id); if (!it) return;
      let x = pt.x - g.off.x, y = pt.y - g.off.y;
      const a = aabb({ ...it, x, y });
      const th = clamp(8 / viewRef.current.k, 4, 22);
      const snapAxis = (lo, hi, max) => {
        if (!cur.ui.snap) return 0;
        const c = [-lo, max - hi].filter((d) => Math.abs(d) < th).sort((p1, p2) => Math.abs(p1) - Math.abs(p2));
        if (c.length) return c[0];
        return Math.round(lo / SNAP) * SNAP - lo;
      };
      x += snapAxis(a.l, a.r, room.w); y += snapAxis(a.t, a.b, room.h);
      x = clamp(Math.round(x * 2) / 2, -300, room.w + 300); y = clamp(Math.round(y * 2) / 2, -300, room.h + 300);
      g.moved = true;
      api.live((pp) => ({ ...pp, items: pp.items.map((o) => (o.id === g.id ? { ...o, x, y } : o)) }));
      return;
    }
    if (g.type === 'opening') {
      const list = g.kind === 'door' ? 'doors' : 'windows';
      const o = cur.p[list].find((q) => q.id === g.id); if (!o) return;
      const wall = nearestWall(room, pt), L2 = wallLen(room, wall);
      const raw = alongOf(wall, pt) - (wall === o.wall ? g.off : 0);
      const pos = clamp(cur.ui.snap ? Math.round(raw / SNAP) * SNAP : Math.round(raw), o.w / 2, L2 - o.w / 2);
      api.live((pp) => ({ ...pp, [list]: pp[list].map((q) => (q.id === g.id ? { ...q, wall, pos } : q)) }));
      return;
    }
    if (g.type === 'handle') {
      if (g.f === 'room') {
        const nw = g.h === 's' ? room.w : clamp(sp(pt.x - g.off.x), 100, 3000);
        const nh = g.h === 'e' ? room.h : clamp(sp(pt.y - g.off.y), 100, 3000);
        api.live((pp) => withRoom(pp, { ...pp.room, w: nw, h: nh }));
        return;
      }
      const s = cur.sel;
      if (g.f === 'item' && s && s.t === 'item') {
        const it = cur.p.items.find((o) => o.id === s.id); if (!it) return;
        const cx = it.x + it.w / 2, cy = it.y + it.h / 2, th = it.rot * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
        if (g.h === 'rot') {
          let ang = Math.atan2(pt.y - cy, pt.x - cx) * 180 / Math.PI + 90;
          ang = ((Math.round(cur.ui.snap && !e.altKey ? Math.round(ang / 15) * 15 : ang) % 360) + 360) % 360;
          api.live((pp) => ({ ...pp, items: pp.items.map((o) => (o.id === it.id ? { ...o, rot: ang } : o)) }));
          return;
        }
        const sx = g.h.includes('e') ? 1 : -1, sy = g.h.includes('s') ? 1 : -1;
        const dx = pt.x - cx, dy = pt.y - cy, lx = dx * c + dy * sn, ly = -dx * sn + dy * c;
        const ox = -sx * it.w / 2, oy = -sy * it.h / 2;
        const nw = clamp(sp(Math.abs(lx - ox)), 10, 1000), nh = clamp(sp(Math.abs(ly - oy)), 10, 1000);
        const lcx = (ox + (ox + sx * nw)) / 2, lcy = (oy + (oy + sy * nh)) / 2;
        const wcx = cx + lcx * c - lcy * sn, wcy = cy + lcx * sn + lcy * c;
        api.live((pp) => ({ ...pp, items: pp.items.map((o) => (o.id === it.id ? { ...o, w: nw, h: nh, x: Math.round((wcx - nw / 2) * 2) / 2, y: Math.round((wcy - nh / 2) * 2) / 2 } : o)) }));
        return;
      }
      if (g.f === 'opening' && s && (s.t === 'door' || s.t === 'window')) {
        const list = s.t === 'door' ? 'doors' : 'windows', o = cur.p[list].find((q) => q.id === s.id); if (!o) return;
        const L2 = wallLen(room, o.wall), u0 = o.pos - o.w / 2, u1 = o.pos + o.w / 2, v = clamp(sp(alongOf(o.wall, pt)), 0, L2);
        let a = u0, b = u1;
        if (g.h === 'o0') a = Math.min(v, u1 - 40); else b = Math.max(v, u0 + 40);
        api.live((pp) => ({ ...pp, [list]: pp[list].map((q) => (q.id === o.id ? { ...q, w: b - a, pos: (a + b) / 2 } : q)) }));
      }
    }
  };

  const onUp = (e) => {
    const had = pts.current.delete(e.pointerId);
    try { svg.current.releasePointerCapture(e.pointerId); } catch (err) { /* yoksay */ }
    const g = gest.current; if (!had || !g) return;
    if (g.type === 'pinch') { if (pts.current.size < 2) gest.current = null; return; }
    gest.current = null;
    if (g.type === 'pan') { if (g.tap && g.moved < 5) setSel(g.tap === 'room' ? { t: 'room' } : null); return; }
    if (g.type === 'room') {
      const d = draft; setDraft(null);
      if (d) {
        const w = Math.abs(d.b.x - d.a.x), h = Math.abs(d.b.y - d.a.y);
        if (w >= 100 && h >= 100) { actions.setRoomSize(Math.min(3000, w), Math.min(3000, h)); setSel({ t: 'room' }); setTool('select'); } else if (w + h > 20) toast('Mekân en az 1 × 1 m olmalı');
      }
      return;
    }
    api.end();
  };

  /* kütüphaneden sürükle-bırak */
  const onDrop = (e) => {
    e.preventDefault();
    const t = e.dataTransfer.getData('text/plain'); if (!t) return;
    actions.dropAdd(t, toWorld(e));
  };

  const k = view.k, u = 1 / k;
  const layers = p.layers || DEF_LAYERS;
  const selV = useMemo(() => {
    if (!sel) return null;
    if (sel.t === 'room') return sel;
    const list = sel.t === 'item' ? p.items : sel.t === 'door' ? p.doors : p.windows;
    return list.some((o) => o.id === sel.id) ? sel : null;
  }, [sel, p]);
  const [minor, major] = (GRID_STEPS.find(([m]) => m * k >= 14) || GRID_STEPS[GRID_STEPS.length - 1]);
  const gx = -view.x / k, gy = -view.y / k, gw = size.w / k, gh = size.h / k;
  const bar = NICE.find((n) => n * k >= 80) || NICE[NICE.length - 1];

  return (
    <div className="pane plan" ref={wrap} onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
      <svg ref={svg} className={`plan-svg tool-${tool}`} width="100%" height="100%" role="img" aria-label="2D plan çizimi"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <defs>
          <pattern id={`gm${gid}`} width={minor} height={minor} patternUnits="userSpaceOnUse"><path d={`M${minor} 0H0V${minor}`} fill="none" stroke="var(--grid)" strokeWidth={u} /></pattern>
          <pattern id={`gM${gid}`} width={major} height={major} patternUnits="userSpaceOnUse"><path d={`M${major} 0H0V${major}`} fill="none" stroke="var(--grid-major)" strokeWidth={u} /></pattern>
        </defs>
        <g transform={`translate(${view.x} ${view.y}) scale(${k})`}>
          {ui.grid && <><rect x={gx} y={gy} width={gw} height={gh} fill={`url(#gm${gid})`} pointerEvents="none" /><rect x={gx} y={gy} width={gw} height={gh} fill={`url(#gM${gid})`} pointerEvents="none" /></>}
          <PlanContent p={p} k={k} layers={layers} dims={ui.dims} />
          <PlanOverlay p={p} sel={selV} u={u} k={k} dims={ui.dims} draft={draft} coarse={coarse} />
        </g>
      </svg>
      <div className="hud hud-bl">
        <div className="scalebar" style={{ width: bar * k }}><i /><span>{bar >= 100 ? `${bar / 100} m` : `${bar} cm`}</span></div>
        <span className="coord" ref={coordEl} aria-hidden="true">X 0  Y 0 cm</span>
      </div>
      <div className="hud hud-br glass" role="group" aria-label="Yakınlaştırma">
        <button className="ibtn" onClick={() => zoomAt(1 / 1.2, size.w / 2, size.h / 2)} aria-label="Uzaklaştır" data-tip="Uzaklaştır  −"><Icon n="minus" size={18} /></button>
        <button className="zoom-val" onClick={() => { const v = viewRef.current; zoomAt(1 / v.k, size.w / 2, size.h / 2); }} aria-label="Yakınlaştırma oranı, 100 yüzdeye sıfırla" data-tip="100%'e sıfırla">{Math.round(k * 100)}%</button>
        <button className="ibtn" onClick={() => zoomAt(1.2, size.w / 2, size.h / 2)} aria-label="Yakınlaştır" data-tip="Yakınlaştır  +"><Icon n="plus" size={18} /></button>
        <span className="vsep" />
        <button className="ibtn" onClick={() => fit()} aria-label="Plana sığdır" data-tip="Sığdır  0"><Icon n="fit" size={18} /></button>
      </div>
      {!p.items.length && tool === 'select' && <div className="empty-hint glass"><Icon n="library" size={16} /> Kütüphaneden bir obje seçin veya buraya sürükleyin</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ DIŞA AKTARMA (SVG / PNG) */
const LIGHT_VARS = {
  '--canvas': '#ffffff', '--floor': '#fbfbfc', '--wall': '#2b2b30', '--obj-fill': '#ffffff', '--obj-fill2': '#eceef2', '--obj-stroke': '#5d626b',
  '--accent': '#0071e3', '--accent-weak': 'rgba(0,113,227,0.12)', '--door': '#8a6a3b', '--door-leaf': '#f3e9d8', '--glass': '#6cb4f0',
  '--dim': '#8e8e93', '--dim-text': '#4a4a50', '--label': '#2c2c30', '--warn': '#ff9f0a', '--text': '#1d1d1f', '--handle': '#ffffff', '--guide': '#0071e3', '--guide-text': '#0071e3',
};
function buildExportSVG(p, k = 0.6) {
  const r = p.room, t = r.wall, m = 70;
  const x0 = -t - m, y0 = -t - m, W = r.w + 2 * t + 2 * m + 20, H = r.h + 2 * t + 2 * m + 20;
  const host = document.createElement('div');
  const root = createRoot(host);
  flushSync(() => {
    root.render(
      <svg xmlns="http://www.w3.org/2000/svg" viewBox={`${x0} ${y0} ${W} ${H}`} width={Math.round(W * k)} height={Math.round(H * k)} fontFamily="Inter, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif">
        <rect x={x0} y={y0} width={W} height={H} fill="var(--canvas)" />
        <PlanContent p={p} k={k} layers={p.layers} dims labels />
        <text x={x0 + 14 / k} y={y0 + H - 12 / k} fontSize={11 / k} fill="var(--dim-text)">{p.name} · Net alan {m2(r.w, r.h)} m² · Mikro Plan</text>
      </svg>
    );
  });
  let s = host.innerHTML;
  root.unmount();
  s = s.replace(/var\((--[a-z0-9-]+)\)/g, (a, n) => LIGHT_VARS[n] || '#000');
  return { svg: '<?xml version="1.0" encoding="UTF-8"?>\n' + s, w: Math.round(W * k), h: Math.round(H * k) };
}
function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ------------------------------------------------------------------ 6 · 3D ÖNİZLEME (bağımlılıksız SVG motoru) */
const C3 = { blue: '#8ea3c2', blue2: '#a8b9d3', sand: '#d9c9b0', wood: '#c6aa84', white: '#f3f3f5', dark: '#46484f', green: '#78ab86', water: '#bcd9ea', grey: '#c9ccd3', cream: '#ece5d8', steel: '#bcc1ca', rug: '#d6d0c4', wall: '#f4f4f6' };
const CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]];
const leg4 = (x0, y0, x1, y1, z1, c) => [[x0, y0, x0 + .1, y0 + .1, 0, z1, c], [x1 - .1, y0, x1, y0 + .1, 0, z1, c], [x0, y1 - .1, x0 + .1, y1, 0, z1, c], [x1 - .1, y1 - .1, x1, y1, 0, z1, c]];
/* [x0,y0,x1,y1] (0–1, yerel kutuya göre), [z0,z1] cm, renk — alttan üste, arkadan öne sıralı */
const PARTS = {
  sofa: [[0, 0, 1, 1, 0, 38, 'blue'], [0, 0, 1, .3, 38, 85, 'blue'], [0, .3, .09, 1, 38, 62, 'blue'], [.91, .3, 1, 1, 38, 62, 'blue'], [.09, .3, .91, 1, 38, 48, 'blue2']],
  armchair: null,
  chair: [...leg4(.04, .04, .96, .96, 42, 'wood'), [0, 0, 1, 1, 42, 48, 'sand'], [0, 0, 1, .13, 48, 92, 'wood']],
  coffee: [...leg4(.04, .06, .96, .94, 36, 'wood'), [0, 0, 1, 1, 36, 42, 'sand']],
  table: [...leg4(.02, .03, .98, .97, 72, 'wood'), [0, 0, 1, 1, 72, 77, 'sand']],
  bed: [[0, 0, 1, 1, 0, 28, 'wood'], [0, 0, 1, .055, 0, 105, 'wood'], [.02, .06, .98, .99, 28, 48, 'cream'], [.08, .09, .46, .25, 48, 58, 'white'], [.54, .09, .92, .25, 48, 58, 'white'], [.02, .38, .98, .99, 48, 54, 'blue2']],
  nightstand: [[0, 0, 1, 1, 0, 50, 'wood'], [.1, .1, .9, .9, 50, 52, 'sand']],
  wardrobe: [[0, 0, 1, 1, 0, 200, 'cream']],
  fridge: [[0, 0, 1, 1, 0, 180, 'steel']],
  stove: [[0, 0, 1, 1, 0, 88, 'grey'], [.06, .06, .94, .94, 88, 90, 'dark']],
  shower: [[0, 0, 1, 1, 0, 10, 'white']],
  sink: [[0, 0, 1, 1, 0, 80, 'wood'], [.06, .1, .94, .9, 80, 86, 'white']],
  toilet: [[.1, 0, .9, .26, 0, 80, 'white'], [.1, .26, .9, 1, 0, 40, 'white']],
  bath: [[0, 0, 1, 1, 0, 56, 'white'], [.07, .1, .93, .9, 52, 57, 'water']],
  tv: [[0, 0, 1, 1, 0, 50, 'wood'], [.14, .4, .86, .56, 50, 105, 'dark']],
  shelf: [[0, 0, 1, 1, 0, 180, 'wood']],
  plant: [[.3, .3, .7, .7, 0, 28, 'sand'], [.08, .08, .92, .92, 28, 110, 'green']],
  rug: [[0, 0, 1, 1, 0, 2, 'rug']],
};
PARTS.armchair = PARTS.sofa;

const v3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
const hex2rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const shadeHex = (h, f) => { const [r, g, b] = hex2rgb(h); const c = (x) => Math.round(clamp(x * f, 0, 255)); return `rgb(${c(r)},${c(g)},${c(b)})`; };
const LIGHT_DIR = v3.norm([-0.38, -0.5, 0.78]);

/* sahne = kutuların listesi (plan koordinatları, cm) */
function buildSolids(p) {
  const { w, h, wall: t, height: H } = p.room;
  const S = [];
  const seg = (side, a, b, z0, z1, color, extra) => {
    if (b - a < 0.5) return;
    const n = Math.max(1, Math.ceil((b - a) / 55)), step = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const s0 = a + i * step, s1 = s0 + step, mid = (s0 + s1) / 2;
      const horiz = side === 'N' || side === 'S';
      const cy = side === 'N' ? -t / 2 : side === 'S' ? h + t / 2 : mid, cx = side === 'W' ? -t / 2 : side === 'E' ? w + t / 2 : mid;
      S.push({ cx, cy, rot: 0, hw: horiz ? step / 2 : t / 2, hh: horiz ? t / 2 : step / 2, z0, z1, color, wall: side, ...extra });
    }
  };
  WALLS.forEach((side) => {
    const a0 = side === 'N' || side === 'S' ? -t : 0, a1 = side === 'N' || side === 'S' ? w + t : h;
    const ops = [...p.doors.filter((o) => o.wall === side).map((o) => ({ o, d: true })), ...p.windows.filter((o) => o.wall === side).map((o) => ({ o, d: false }))]
      .sort((x, y) => x.o.pos - y.o.pos);
    let cur = a0;
    ops.forEach(({ o, d }) => {
      const g0 = Math.max(a0, o.pos - o.w / 2), g1 = Math.min(a1, o.pos + o.w / 2);
      seg(side, cur, g0, 0, H, C3.wall);
      if (d) seg(side, g0, g1, Math.min(H - 5, o.hgt || 210), H, C3.wall);
      else {
        const sill = o.sill || 90, top = Math.min(H - 5, sill + (o.hgt || 120));
        seg(side, g0, g1, 0, sill, C3.wall); seg(side, g0, g1, top, H, C3.wall);
        const horiz = side === 'N' || side === 'S', mid = (g0 + g1) / 2, cy2 = side === 'N' ? -t / 2 : side === 'S' ? h + t / 2 : mid, cx2 = side === 'W' ? -t / 2 : side === 'E' ? w + t / 2 : mid;
        S.push({ cx: cx2, cy: cy2, rot: 0, hw: horiz ? (g1 - g0) / 2 : t * 0.12, hh: horiz ? t * 0.12 : (g1 - g0) / 2, z0: sill, z1: top, color: C3.water, alpha: 0.38, glass: true, wall: side });
      }
      cur = g1;
    });
    seg(side, cur, a1, 0, H, C3.wall);
  });
  const items = [];
  p.items.forEach((it) => {
    const def = BY_KIND[it.kind] || BOX_DEF, parts = PARTS[it.kind] || [[0, 0, 1, 1, 0, def.z, 'grey']];
    const zs = it.z / def.z, c = Math.cos(it.rot * Math.PI / 180), s = Math.sin(it.rot * Math.PI / 180), icx = it.x + it.w / 2, icy = it.y + it.h / 2;
    const group = parts.map((pt) => {
      const lx = ((pt[0] + pt[2]) / 2 - 0.5) * it.w, ly = ((pt[1] + pt[3]) / 2 - 0.5) * it.h;
      return { cx: icx + lx * c - ly * s, cy: icy + lx * s + ly * c, rot: it.rot, hw: (pt[2] - pt[0]) * it.w / 2, hh: (pt[3] - pt[1]) * it.h / 2, z0: pt[4] * zs, z1: Math.max(pt[4] * zs + 1, pt[5] * zs), color: C3[pt[6]] || C3.grey, item: it.id };
    });
    items.push({ id: it.id, group, cx: icx, cy: icy });
  });
  return { solids: S, items };
}
/* aynı eşyadaki parçalar: üstte duranlar altındakinden sonra çizilir */
function orderGroup(group, camPlan) {
  const d = (b) => (b.cx - camPlan[0]) ** 2 + (b.cy - camPlan[1]) ** 2 + (((b.z0 + b.z1) / 2) - camPlan[2]) ** 2;
  const arr = [...group].sort((a, b) => d(b) - d(a));
  const rests = (a, b) => a.z0 >= b.z1 - 0.6 && Math.abs(a.cx - b.cx) < b.hw + a.hw && Math.abs(a.cy - b.cy) < b.hh + a.hh && a !== b && Math.hypot(a.cx - b.cx, a.cy - b.cy) < Math.hypot(b.hw, b.hh) + 1;
  for (let pass = 0; pass < 6; pass++) {
    let changed = false;
    for (let i = 0; i < arr.length; i++) {
      let last = -1;
      for (let j = i + 1; j < arr.length; j++) if (rests(arr[i], arr[j])) last = j;
      if (last > i) { const [x] = arr.splice(i, 1); arr.splice(last, 0, x); changed = true; i--; }
    }
    if (!changed) break;
  }
  return arr;
}

function Scene3D({ p, sel, setSel, dark, coarse }) {
  const wrap = useRef(null);
  const [size, setSize] = useState({ w: 600, h: 400 });
  const [cam, setCam] = useState({ az: -34, el: 34, zoom: 1 });
  const camRef = useRef(cam); camRef.current = cam;
  const pts = useRef(new Map());
  const gest = useRef(null);
  useLayoutEffect(() => {
    const el = wrap.current; if (!el) return undefined;
    const apply = () => { const r = el.getBoundingClientRect(); if (r.width && r.height) setSize({ w: Math.round(r.width), h: Math.round(r.height) }); };
    apply(); const ro = new ResizeObserver(apply); ro.observe(el); return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const el = wrap.current; if (!el) return undefined;
    const h = (e) => { e.preventDefault(); const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; setCam((c) => ({ ...c, zoom: clamp(c.zoom * Math.exp(-dy * (e.ctrlKey ? 0.012 : 0.0015)), 0.5, 3.5) })); };
    el.addEventListener('wheel', h, { passive: false }); return () => el.removeEventListener('wheel', h);
  }, []);

  const model = useMemo(() => buildSolids(p), [p]);

  const scene = useMemo(() => {
    const { w: sw, h: sh } = size, rm = p.room, Hh = rm.height;
    const fov = 32 * Math.PI / 180, F = (Math.min(sw * 0.92, sh) / 2) / Math.tan(fov / 2);
    const R = Math.hypot(rm.w + 2 * rm.wall, rm.h + 2 * rm.wall, Hh * 0.7) / 2;
    const d = (R / Math.sin(fov / 2)) / cam.zoom * 1.0;
    const T = [rm.w / 2, -rm.h / 2, Hh * 0.18];
    const a = cam.az * Math.PI / 180, e = cam.el * Math.PI / 180;
    const pos = [T[0] + d * Math.sin(a) * Math.cos(e), T[1] - d * Math.cos(a) * Math.cos(e), T[2] + d * Math.sin(e)];
    const f = v3.norm(v3.sub(T, pos)), rt = v3.norm(v3.cross(f, [0, 0, 1])), up = v3.cross(rt, f);
    const proj = (x, y, z) => { const q = v3.sub([x, -y, z], pos), X = v3.dot(q, rt), Y = v3.dot(q, up), Z = v3.dot(q, f); const kk = F / Z; return [sw / 2 + X * kk, sh / 2 - Y * kk]; };
    const camPlan = [pos[0], -pos[1], pos[2]];
    const isFull = { N: camPlan[1] > 0, S: camPlan[1] < rm.h, W: camPlan[0] > 0, E: camPlan[0] < rm.w };
    const polys = [];
    let order = 0;
    const emit = (b, z0, z1, key) => {
      const t = b.rot * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
      const base = CORNERS.map(([ax, ay]) => { const lx = (ax ? 1 : -1) * b.hw, ly = (ay ? 1 : -1) * b.hh; return [b.cx + lx * c - ly * s, b.cy + lx * s + ly * c]; });
      const W3 = (i, z) => [base[i][0], -base[i][1], z];
      const center = [b.cx, -b.cy, (z0 + z1) / 2];
      const faces = [[[4, 5, 6, 7]], [[0, 1, 5, 4]], [[1, 2, 6, 5]], [[2, 3, 7, 6]], [[3, 0, 4, 7]]];
      const V = [0, 1, 2, 3].map((i) => W3(i, z0)).concat([0, 1, 2, 3].map((i) => W3(i, z1)));
      faces.forEach(([idx]) => {
        const vs = idx.map((i) => V[i]);
        let n = v3.norm(v3.cross(v3.sub(vs[1], vs[0]), v3.sub(vs[3], vs[0])));
        const fc = [(vs[0][0] + vs[2][0]) / 2, (vs[0][1] + vs[2][1]) / 2, (vs[0][2] + vs[2][2]) / 2];
        if (v3.dot(n, v3.sub(fc, center)) < 0) n = [-n[0], -n[1], -n[2]];
        if (v3.dot(n, v3.sub(pos, fc)) <= 0) return;
        const lit = 0.5 + 0.5 * Math.max(0, v3.dot(n, LIGHT_DIR));
        const pp = vs.map((q) => proj(q[0], -q[1], q[2]));
        polys.push({ k: key + '-' + (order++), pts: pp.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' '), fill: shadeHex(b.color, (dark ? 0.9 : 1) * (0.62 + 0.46 * lit)), alpha: b.alpha, item: b.item, soft: !!b.wall && n[2] < 0.9 });
      });
    };
    const wallColorFix = (b) => (dark ? { ...b, color: '#bdbdc6' } : b);
    /* zemin */
    const floor = [[0, 0], [rm.w, 0], [rm.w, rm.h], [0, rm.h]].map(([x, y]) => proj(x, y, 0));
    const gridLines = [];
    for (let x = 100; x < rm.w; x += 100) { const a1 = proj(x, 0, 0), b1 = proj(x, rm.h, 0); gridLines.push(`M${a1[0].toFixed(1)} ${a1[1].toFixed(1)}L${b1[0].toFixed(1)} ${b1[1].toFixed(1)}`); }
    for (let y = 100; y < rm.h; y += 100) { const a1 = proj(0, y, 0), b1 = proj(rm.w, y, 0); gridLines.push(`M${a1[0].toFixed(1)} ${a1[1].toFixed(1)}L${b1[0].toFixed(1)} ${b1[1].toFixed(1)}`); }
    /* çizim sırası: uzaktan yakına */
    const dist = (cx, cy, cz) => (cx - camPlan[0]) ** 2 + (cy - camPlan[1]) ** 2 + (cz - camPlan[2]) ** 2;
    const units = [];
    if (p.layers.walls !== false) {
      model.solids.forEach((b) => {
        let z0 = b.z0, z1 = b.z1;
        if (b.wall && !isFull[b.wall]) { if (z0 >= 12) return; z1 = Math.min(z1, 12); }
        units.push({ d: dist(b.cx, b.cy, (z0 + z1) / 2), run: () => emit(wallColorFix(b), z0, z1, b.wall || 'g') });
      });
    }
    if (p.layers.objects !== false) {
      model.items.forEach((g) => {
        units.push({ d: dist(g.cx, g.cy, 40), run: () => orderGroup(g.group, camPlan).forEach((b) => emit(b, b.z0, b.z1, g.id)) });
      });
    }
    units.sort((a, b) => b.d - a.d).forEach((u2) => u2.run());
    return { floor, gridLines, polys };
  }, [size, cam, model, p.room, p.layers, dark]);

  const down = (e) => {
    try { wrap.current.setPointerCapture(e.pointerId); } catch (err) { /* yoksay */ }
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const tgt = e.target.closest ? e.target.closest('[data-item]') : null;
    if (pts.current.size === 2) { const [a, b] = [...pts.current.values()]; gest.current = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: camRef.current.zoom }; return; }
    gest.current = { type: 'orbit', x: e.clientX, y: e.clientY, c0: camRef.current, moved: 0, item: tgt ? tgt.dataset.item : null };
  };
  const move = (e) => {
    if (pts.current.has(e.pointerId)) pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gest.current; if (!g) return;
    if (g.type === 'pinch') { if (pts.current.size < 2) return; const [a, b] = [...pts.current.values()]; setCam((c) => ({ ...c, zoom: clamp(g.z0 * (Math.hypot(a.x - b.x, a.y - b.y) / g.d0), 0.5, 3.5) })); return; }
    const dx = e.clientX - g.x, dy = e.clientY - g.y; g.moved = Math.max(g.moved, Math.hypot(dx, dy));
    if (g.moved > 3) setCam({ ...g.c0, az: g.c0.az - dx * 0.45, el: clamp(g.c0.el + dy * 0.35, 8, 89) });
  };
  const up = (e) => {
    pts.current.delete(e.pointerId);
    try { wrap.current.releasePointerCapture(e.pointerId); } catch (err) { /* yoksay */ }
    const g = gest.current;
    if (g && g.type === 'orbit' && g.moved < 4) setSel(g.item ? { t: 'item', id: g.item } : null);
    if (pts.current.size === 0) gest.current = null;
  };
  const presets = [{ n: 'Perspektif', az: -34, el: 34 }, { n: 'Önden', az: 0, el: 24 }, { n: 'Üstten', az: 0, el: 89 }];
  const fl = scene.floor.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
  const selId = sel && sel.t === 'item' ? sel.id : null;
  return (
    <div className="pane scene3d" ref={wrap} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDoubleClick={() => setCam({ az: -34, el: 34, zoom: 1 })}>
      <svg width="100%" height="100%" viewBox={`0 0 ${size.w} ${size.h}`} role="img" aria-label="3B yerleşim önizlemesi" className="scene-svg">
        <polygon points={fl} fill="var(--floor3d)" stroke="var(--floor3d-edge)" strokeWidth="1" />
        <path d={scene.gridLines.join('')} stroke="var(--floor3d-edge)" strokeWidth="1" fill="none" opacity=".7" />
        {scene.polys.map((q) => (
          <polygon key={q.k} points={q.pts} fill={q.fill} fillOpacity={q.alpha || 1} stroke={selId && q.item === selId ? 'var(--accent)' : q.soft ? q.fill : 'rgba(0,0,0,.2)'} strokeWidth={selId && q.item === selId ? 2 : 0.7} strokeLinejoin="round" data-item={q.item || undefined} />
        ))}
      </svg>
      <div className="hud hud-bc glass seg-bar" role="group" aria-label="Kamera">
        {presets.map((pr) => (<button key={pr.n} className="chip" onClick={() => setCam((c) => ({ ...c, az: pr.az, el: pr.el }))}>{pr.n}</button>))}
        <span className="vsep" />
        <button className="ibtn" onClick={() => setCam((c) => ({ ...c, zoom: clamp(c.zoom / 1.2, 0.5, 3.5) }))} aria-label="Uzaklaştır"><Icon n="minus" size={18} /></button>
        <button className="ibtn" onClick={() => setCam((c) => ({ ...c, zoom: clamp(c.zoom * 1.2, 0.5, 3.5) }))} aria-label="Yakınlaştır"><Icon n="plus" size={18} /></button>
      </div>
      <div className="hud hud-bl hint3d"><Icon n="orbit" size={14} /> {coarse ? 'Döndürmek için sürükle · yakınlaştırmak için iki parmak' : 'Sürükle: döndür · Tekerlek: yakınlaştır · Çift tık: sıfırla'}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ 7 · ARAYÜZ BİLEŞENLERİ */
function NumField({ label, value, onChange, min = -100000, max = 100000, step = 1, unit = 'cm', wide }) {
  const [draft, setDraft] = useState(null);
  const id = useId();
  const parse = (s) => { const v = parseFloat(String(s).replace(',', '.')); return Number.isFinite(v) ? v : null; };
  const shown = draft !== null ? draft : f1(value);
  return (
    <div className={'field' + (wide ? ' wide' : '')}>
      <label className="field-l" htmlFor={id}>{label}</label>
      <div className="field-i">
        <input id={id} inputMode="decimal" autoComplete="off" spellCheck="false" value={shown}
          onFocus={(e) => { setDraft(f1(value)); e.target.select(); }}
          onChange={(e) => { setDraft(e.target.value); const v = parse(e.target.value); if (v !== null && v >= min && v <= max) onChange(v); }}
          onBlur={() => { if (draft !== null) { const v = parse(draft); if (v !== null) onChange(clamp(v, min, max)); } setDraft(null); }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
            else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              const base = draft !== null && parse(draft) !== null ? parse(draft) : value;
              const v = clamp(r1(base + (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : 1)), min, max);
              setDraft(f1(v)); onChange(v);
            }
          }} />
        {unit && <em aria-hidden="true">{unit}</em>}
      </div>
    </div>
  );
}
function Seg({ value, onChange, options, label, icons }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.v} role="radio" aria-checked={value === o.v} className={value === o.v ? 'on' : ''} onClick={() => onChange(o.v)} title={o.t || o.l} aria-label={o.t || o.l}>
          {o.i && <Icon n={o.i} size={16} />}<span>{o.l}</span>
        </button>
      ))}
    </div>
  );
}
function Switch({ checked, onChange, label, icon, hint }) {
  return (
    <button className="row-switch" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
      <span className="rs-l">{icon && <Icon n={icon} size={18} />}<span>{label}{hint && <small>{hint}</small>}</span></span>
      <span className={'switch' + (checked ? ' on' : '')} aria-hidden="true"><i /></span>
    </button>
  );
}
function Sec({ title, right, children }) {
  return (<section className="sec"><div className="sec-h"><h3>{title}</h3>{right}</div>{children}</section>);
}
function Menu({ label, icon, children, align = 'right' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const c = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const k = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', c); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('pointerdown', c); document.removeEventListener('keydown', k); };
  }, [open]);
  return (
    <div className="menu" ref={ref}>
      <button className="btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon n={icon} size={18} /><span className="hide-m">{label}</span><Icon n="chevron" size={14} />
      </button>
      {open && <div className={'menu-pop glass ' + align} role="menu" onClick={() => setOpen(false)}>{children}</div>}
    </div>
  );
}
const MenuItem = ({ icon, label, sub, onClick, danger }) => (
  <button role="menuitem" className={'menu-item' + (danger ? ' danger' : '')} onClick={onClick}>
    <Icon n={icon} size={18} /><span>{label}{sub && <small>{sub}</small>}</span>
  </button>
);

function LibraryPanel({ actions }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const list = CATALOG.filter((c) => (cat === 'all' || c.cat === cat) && (!q || trLower(c.name).includes(trLower(q))));
  return (
    <div className="lib">
      <div className="search">
        <Icon n="search" size={16} />
        <input type="search" placeholder="Obje ara" aria-label="Obje ara" value={q} onChange={(e) => setQ(e.target.value)} />
        {q && <button className="ibtn tiny" aria-label="Aramayı temizle" onClick={() => setQ('')}><Icon n="x" size={14} /></button>}
      </div>
      <div className="chips" role="tablist" aria-label="Kategoriler">
        {[{ id: 'all', name: 'Tümü' }, ...CATS].map((c) => (
          <button key={c.id} role="tab" aria-selected={cat === c.id} className={'chip' + (cat === c.id ? ' on' : '')} onClick={() => setCat(c.id)}>{c.name}</button>
        ))}
      </div>
      <Sec title="Yapı elemanları">
        <div className="struct">
          <button className="tile wide" onClick={() => actions.addOpening('door')}><Icon n="door" size={22} /><span>Kapı<small>Duvara yerleşir</small></span></button>
          <button className="tile wide" onClick={() => actions.addOpening('window')}><Icon n="window" size={22} /><span>Pencere<small>Duvara yerleşir</small></span></button>
        </div>
      </Sec>
      <Sec title="Mobilya ve objeler" right={<span className="count">{list.length}</span>}>
        {list.length ? (
          <div className="tiles">
            {list.map((c) => (
              <button key={c.kind} className="tile" draggable onDragStart={(e) => { e.dataTransfer.setData('text/plain', 'item:' + c.kind); e.dataTransfer.effectAllowed = 'copy'; }} onClick={() => actions.addItem(c.kind)} aria-label={`${c.name}, ${c.w} × ${c.h} santimetre. Plana ekle`}>
                <Thumb kind={c.kind} w={c.w} h={c.h} size={52} />
                <span className="tn">{c.name}</span>
                <small>{c.w} × {c.h}</small>
              </button>
            ))}
          </div>
        ) : <p className="empty">“{q}” için sonuç bulunamadı.</p>}
      </Sec>
      <p className="note"><Icon n="info" size={14} /> Dokunarak ekleyin, masaüstünde plana sürükleyip bırakabilirsiniz.</p>
    </div>
  );
}

function InspectorPanel({ api, sel, actions }) {
  const p = api.p, r = p.room;
  const it = sel && sel.t === 'item' ? p.items.find((o) => o.id === sel.id) : null;
  const op = sel && (sel.t === 'door' || sel.t === 'window') ? (sel.t === 'door' ? p.doors : p.windows).find((o) => o.id === sel.id) : null;
  if (it) {
    const def = BY_KIND[it.kind] || BOX_DEF, cat = CATS.find((c) => c.id === def.cat);
    const cx = it.x + it.w / 2, cy = it.y + it.h / 2, k = (f) => it.id + f;
    return (
      <div className="insp">
        <div className="obj-head">
          <div className="obj-thumb"><Thumb kind={it.kind} w={it.w} h={it.h} size={44} /></div>
          <div className="obj-t">
            <input className="obj-name" aria-label="Obje adı" value={it.name} maxLength={40} onChange={(e) => actions.patchSel({ name: e.target.value }, k('n'))} />
            <small>{cat ? cat.name : 'Obje'}</small>
          </div>
        </div>
        <Sec title="Konum">
          <div className="grid2">
            <NumField label="X (merkez)" value={cx} onChange={(v) => actions.patchSel({ x: v - it.w / 2 }, k('x'))} />
            <NumField label="Y (merkez)" value={cy} onChange={(v) => actions.patchSel({ y: v - it.h / 2 }, k('y'))} />
          </div>
        </Sec>
        <Sec title="Boyut">
          <div className="grid2">
            <NumField label="Genişlik" value={it.w} min={10} max={1000} onChange={(v) => actions.patchSel({ w: v, x: it.x + (it.w - v) / 2 }, k('w'))} />
            <NumField label="Derinlik" value={it.h} min={10} max={1000} onChange={(v) => actions.patchSel({ h: v, y: it.y + (it.h - v) / 2 }, k('h'))} />
            <NumField label="Yükseklik" value={it.z} min={1} max={400} onChange={(v) => actions.patchSel({ z: v }, k('z'))} />
            <NumField label="Açı" unit="°" value={it.rot} min={0} max={359} onChange={(v) => actions.patchSel({ rot: Math.round(v) % 360 }, k('r'))} />
          </div>
        </Sec>
        <div className="actions">
          <button className="btn" onClick={() => actions.rotate(90)}><Icon n="rotate" size={18} />90° döndür</button>
          <button className="btn" onClick={actions.duplicate}><Icon n="copy" size={18} />Çoğalt</button>
          <button className="btn danger" onClick={actions.remove}><Icon n="trash" size={18} />Sil</button>
        </div>
      </div>
    );
  }
  if (op) {
    const isDoor = sel.t === 'door', horiz = op.wall === 'N' || op.wall === 'S', L = wallLen(r, op.wall), k = (f) => op.id + f;
    return (
      <div className="insp">
        <div className="obj-head">
          <div className="obj-thumb ico"><Icon n={isDoor ? 'door' : 'window'} size={26} /></div>
          <div className="obj-t"><b className="obj-title">{isDoor ? 'Kapı' : 'Pencere'}</b><small>{WALL_NAME[op.wall]} duvar · {f1(op.w)} cm</small></div>
        </div>
        <Sec title="Duvar">
          <Seg label="Duvar seçimi" value={op.wall} onChange={(v) => actions.patchSel({ wall: v }, k('wall'))} options={WALLS.map((w) => ({ v: w, l: WALL_NAME[w] }))} />
        </Sec>
        <Sec title="Ölçü ve konum">
          <div className="grid2">
            <NumField label="Genişlik" value={op.w} min={40} max={Math.max(40, L - 20)} onChange={(v) => actions.patchSel({ w: v }, k('w'))} />
            <NumField label="Konum" value={op.pos} min={20} max={L} onChange={(v) => actions.patchSel({ pos: v }, k('p'))} />
            {!isDoor && <NumField label="Denizlik" value={op.sill} min={0} max={200} onChange={(v) => actions.patchSel({ sill: v }, k('s'))} />}
            <NumField label={isDoor ? 'Yükseklik' : 'Pencere yük.'} value={op.hgt} min={50} max={300} onChange={(v) => actions.patchSel({ hgt: v }, k('g'))} />
          </div>
        </Sec>
        {isDoor && (
          <Sec title="Açılış">
            <div className="stack">
              <Seg label="Menteşe tarafı" value={op.hinge} onChange={(v) => actions.patchSel({ hinge: v })} options={[{ v: 'start', l: horiz ? 'Sol menteşe' : 'Üst menteşe' }, { v: 'end', l: horiz ? 'Sağ menteşe' : 'Alt menteşe' }]} />
              <Seg label="Açılma yönü" value={op.out ? 'out' : 'in'} onChange={(v) => actions.patchSel({ out: v === 'out' })} options={[{ v: 'in', l: 'İçeri açılır' }, { v: 'out', l: 'Dışarı açılır' }]} />
            </div>
          </Sec>
        )}
        <div className="actions">
          <button className="btn" onClick={actions.duplicate}><Icon n="copy" size={18} />Çoğalt</button>
          <button className="btn danger" onClick={actions.remove}><Icon n="trash" size={18} />Sil</button>
        </div>
      </div>
    );
  }
  const perim = (2 * (r.w + r.h)) / 100, oob = p.items.filter((o) => outOfRoom(o, r)).length;
  return (
    <div className="insp">
      <div className="obj-head">
        <div className="obj-thumb ico"><Icon n="plan" size={26} /></div>
        <div className="obj-t"><b className="obj-title">Mekân</b><small>{f1(r.w)} × {f1(r.h)} cm</small></div>
      </div>
      <div className="stats">
        <div><span>Net alan</span><b>{m2(r.w, r.h)} m²</b></div>
        <div><span>Çevre</span><b>{perim.toFixed(1).replace('.', ',')} m</b></div>
        <div><span>Objeler</span><b>{p.items.length}</b></div>
        <div><span>Kapı / pencere</span><b>{p.doors.length} / {p.windows.length}</b></div>
      </div>
      <Sec title="Ölçüler">
        <div className="grid2">
          <NumField label="Genişlik" value={r.w} min={100} max={3000} onChange={(v) => actions.patchRoom({ w: v }, 'rw')} />
          <NumField label="Derinlik" value={r.h} min={100} max={3000} onChange={(v) => actions.patchRoom({ h: v }, 'rh')} />
          <NumField label="Duvar kalınlığı" value={r.wall} min={5} max={60} onChange={(v) => actions.patchRoom({ wall: v }, 'rt')} />
          <NumField label="Tavan yüksekliği" value={r.height} min={200} max={600} onChange={(v) => actions.patchRoom({ height: v }, 'rz')} />
        </div>
      </Sec>
      {oob > 0 && <div className="callout warn"><Icon n="warn" size={16} /><span>{oob} obje mekân sınırlarının dışında.</span></div>}
      <p className="note"><Icon n="info" size={14} /> Mekânı yeniden boyutlandırmak için plan üzerinde bir duvara tıklayın ve tutamaçları sürükleyin.</p>
    </div>
  );
}

function ViewPanel({ api, ui, setUi, actions }) {
  const p = api.p, L = p.layers || DEF_LAYERS;
  const setLayer = (k, v) => api.live((pp) => ({ ...pp, layers: { ...DEF_LAYERS, ...pp.layers, [k]: v } }));
  return (
    <div className="viewp">
      <Sec title="Katmanlar">
        <div className="rows">
          <Switch icon="plan" label="Duvarlar" checked={L.walls !== false} onChange={(v) => setLayer('walls', v)} />
          <Switch icon="library" label="Objeler" checked={L.objects !== false} onChange={(v) => setLayer('objects', v)} />
          <Switch icon="door" label="Kapı ve pencereler" checked={L.openings !== false} onChange={(v) => setLayer('openings', v)} />
          <Switch icon="ruler" label="Ölçüler" checked={ui.dims} onChange={(v) => setUi({ dims: v })} />
        </div>
      </Sec>
      <Sec title="Çizim yardımcıları">
        <div className="rows">
          <Switch icon="grid" label="Izgara" checked={ui.grid} onChange={(v) => setUi({ grid: v })} />
          <Switch icon="magnet" label="Akıllı yakalama" hint="5 cm adım ve duvar kenarları" checked={ui.snap} onChange={(v) => setUi({ snap: v })} />
        </div>
      </Sec>
      <Sec title="Şablonlar">
        <div className="tpls">
          {TEMPLATES.map((t) => (
            <button key={t.id} className="tpl" onClick={() => actions.applyTemplate(t)} aria-label={`${t.name} şablonu, ${t.sub}`}>
              <svg viewBox="0 0 64 48" width="64" height="48" aria-hidden="true">
                {(() => { const s = Math.min(48 / t.room.w, 34 / t.room.h), rw = t.room.w * s, rh = t.room.h * s; return <rect x={32 - rw / 2} y={24 - rh / 2} width={rw} height={rh} rx="1.5" fill="var(--floor)" stroke="var(--wall)" strokeWidth="2.6" />; })()}
              </svg>
              <span>{t.name}<small>{t.sub}</small></span>
            </button>
          ))}
        </div>
      </Sec>
    </div>
  );
}

/* ------------------------------------------------------------------ 8 · UYGULAMA */
function App() {
  const api = useStore(loadProject);
  const p = api.p;
  const [ui, setUiS] = useState(loadUi);
  const setUi = useCallback((patch) => setUiS((u) => ({ ...u, ...patch })), []);
  const [tool, setTool] = useState('select');
  const [sel, setSel] = useState(null);
  const [toastS, setToastS] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [fitKey, setFitKey] = useState(0);
  const [save, setSave] = useState('saved');
  const canvasRef = useRef(null);
  const importRef = useRef(null);
  const toastT = useRef(0);
  const mobile = useMedia('(max-width: 1023px)');
  const coarse = useMedia('(pointer: coarse)');
  const sysDark = useMedia('(prefers-color-scheme: dark)');
  const theme = ui.theme === 'auto' ? (sysDark ? 'dark' : 'light') : ui.theme;
  const view = ui.view;

  const toast = useCallback((msg, act) => {
    setToastS({ msg, act }); clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToastS(null), act ? 5200 : 2400);
  }, []);

  /* tema + kalıcı arayüz ayarları */
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', theme === 'dark' ? '#101012' : '#f5f5f7');
  }, [theme]);
  useEffect(() => { try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch (e) { /* yoksay */ } }, [ui]);
  /* otomatik kayıt */
  useEffect(() => {
    setSave('saving');
    const t = setTimeout(() => { try { localStorage.setItem(STORE_KEY, JSON.stringify(api.p)); setSave('saved'); } catch (e) { setSave('error'); } }, 350);
    return () => clearTimeout(t);
  }, [p]); // eslint-disable-line

  const selV = useMemo(() => {
    if (!sel) return null;
    if (sel.t === 'room') return sel;
    const list = sel.t === 'item' ? p.items : sel.t === 'door' ? p.doors : p.windows;
    return list.some((o) => o.id === sel.id) ? sel : null;
  }, [sel, p]);

  const sp = (v) => (ui.snap ? Math.round(v / SNAP) * SNAP : Math.round(v));
  const actions = {
    addItem(kind, at) {
      const def = BY_KIND[kind]; if (!def) return;
      const room = api.p.room;
      let c = at;
      if (!c) { const ctr = canvasRef.current ? canvasRef.current.center() : null; c = ctr && ctr.x > 0 && ctr.x < room.w && ctr.y > 0 && ctr.y < room.h ? ctr : { x: room.w / 2, y: room.h / 2 }; }
      let x = Math.round((c.x - def.w / 2) / SNAP) * SNAP, y = Math.round((c.y - def.h / 2) / SNAP) * SNAP, n = 0;
      while (n < 14 && api.p.items.some((o) => o.kind === kind && Math.abs(o.x - x) < 6 && Math.abs(o.y - y) < 6)) { x += 20; y += 20; n++; }
      const it = { id: uid(), name: def.name, kind, x, y, w: def.w, h: def.h, rot: 0, z: def.z };
      api.set((pp) => ({ ...pp, items: kind === 'rug' ? [it, ...pp.items] : [...pp.items, it] }));
      setSel({ t: 'item', id: it.id }); setTool('select');
      toast(`${def.name} eklendi`);
    },
    addOpening(type, at) {
      const room = api.p.room, list = type === 'door' ? 'doors' : 'windows';
      const wall = at ? nearestWall(room, at) : type === 'door' ? 'S' : 'N', L2 = wallLen(room, wall), base = mkOpening(type, wall, 0);
      const ex = [...api.p.doors, ...api.p.windows].filter((o) => o.wall === wall);
      const spots = at ? [alongOf(wall, at)] : [0.5, 0.25, 0.75, 0.15, 0.85].map((f) => f * L2);
      const pos = spots.find((s) => ex.every((o) => Math.abs(o.pos - s) >= (o.w + base.w) / 2 + 10));
      const o = fixOpening(room, { ...base, pos: Math.round(pos === undefined ? spots[0] : pos) });
      api.set((pp) => ({ ...pp, [list]: [...pp[list], o] }));
      setSel({ t: type, id: o.id }); setTool('select');
      toast(type === 'door' ? 'Kapı eklendi' : 'Pencere eklendi');
    },
    dropAdd(t, pt) {
      if (t.startsWith('item:')) actions.addItem(t.slice(5), pt);
      else if (t === 'door' || t === 'window') actions.addOpening(t, pt);
    },
    patchSel(patch, key) {
      const s = selV; if (!s) return;
      if (s.t === 'item') api.set((pp) => ({ ...pp, items: pp.items.map((o) => (o.id === s.id ? { ...o, ...patch } : o)) }), key);
      else if (s.t === 'door' || s.t === 'window') {
        const list = s.t === 'door' ? 'doors' : 'windows';
        api.set((pp) => ({ ...pp, [list]: pp[list].map((o) => (o.id === s.id ? fixOpening(pp.room, { ...o, ...patch }) : o)) }), key);
      }
    },
    patchRoom(patch, key) { api.set((pp) => withRoom(pp, { ...pp.room, ...patch }), key); },
    setRoomSize(w, h) { api.set((pp) => withRoom(pp, { ...pp.room, w: sp(w), h: sp(h) })); setFitKey((n) => n + 1); toast('Mekân ölçüsü güncellendi'); },
    rotate(d) {
      const s = selV; if (!s || s.t !== 'item') return;
      api.set((pp) => ({ ...pp, items: pp.items.map((o) => (o.id === s.id ? { ...o, rot: (((o.rot + d) % 360) + 360) % 360 } : o)) }));
    },
    duplicate() {
      const s = selV; if (!s || s.t === 'room') return;
      if (s.t === 'item') {
        const o = api.p.items.find((q) => q.id === s.id); if (!o) return;
        const c = { ...o, id: uid(), x: o.x + 20, y: o.y + 20 };
        api.set((pp) => ({ ...pp, items: [...pp.items, c] })); setSel({ t: 'item', id: c.id });
      } else {
        const list = s.t === 'door' ? 'doors' : 'windows', o = api.p[list].find((q) => q.id === s.id); if (!o) return;
        const c = fixOpening(api.p.room, { ...o, id: uid(), pos: o.pos + o.w + 20 });
        api.set((pp) => ({ ...pp, [list]: [...pp[list], c] })); setSel({ t: s.t, id: c.id });
      }
      toast('Çoğaltıldı');
    },
    remove() {
      const s = selV; if (!s || s.t === 'room') return;
      if (s.t === 'item') api.set((pp) => ({ ...pp, items: pp.items.filter((o) => o.id !== s.id) }));
      else { const list = s.t === 'door' ? 'doors' : 'windows'; api.set((pp) => ({ ...pp, [list]: pp[list].filter((o) => o.id !== s.id) })); }
      setSel(null);
      toast('Silindi', { label: 'Geri al', fn: () => api.undo() });
    },
    applyTemplate(t) {
      const np = blank(t.room, !t.bare); np.name = api.p.name;
      api.set(np); setSel(null); setFitKey((n) => n + 1); setSheet(null);
      toast(`${t.name} şablonu uygulandı`, { label: 'Geri al', fn: () => api.undo() });
    },
    newPlan() { actions.applyTemplate(TEMPLATES[0]); },
    exportJSON() { downloadBlob(new Blob([JSON.stringify(api.p, null, 2)], { type: 'application/json' }), slug(api.p.name) + '.json'); toast('JSON dosyası indirildi'); },
    exportSVG() { const { svg } = buildExportSVG(api.p); downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), slug(api.p.name) + '.svg'); toast('SVG plan indirildi'); },
    exportPNG() {
      const { svg, w, h } = buildExportSVG(api.p, 0.9), img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => { if (b) { downloadBlob(b, slug(api.p.name) + '.png'); toast('PNG görsel indirildi'); } else toast('PNG oluşturulamadı'); }, 'image/png');
      };
      img.onerror = () => toast('PNG oluşturulamadı');
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    },
    importFile(e) {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      f.text().then((t) => {
        const m = migrate(JSON.parse(t));
        if (!m) throw new Error('bad');
        api.set(m); setSel(null); setFitKey((n) => n + 1); toast('Proje içe aktarıldı', { label: 'Geri al', fn: () => api.undo() });
      }).catch(() => toast('Geçersiz proje dosyası')).finally(() => { e.target.value = ''; });
    },
  };

  /* klavye kısayolları */
  const Lr = useRef({});
  Lr.current = { actions, selV, tool, api, p };
  useEffect(() => {
    const h = (e) => {
      const tg = e.target, tag = tg && tg.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tg && tg.isContentEditable)) return;
      const S = Lr.current, mod = e.metaKey || e.ctrlKey, key = e.key, kl = key.toLowerCase();
      if (mod && kl === 'z') { e.preventDefault(); if (e.shiftKey) S.api.redo(); else S.api.undo(); return; }
      if (mod && kl === 'y') { e.preventDefault(); S.api.redo(); return; }
      if (mod && kl === 'd') { e.preventDefault(); S.actions.duplicate(); return; }
      if (mod || e.altKey) return;
      if (key === 'Delete' || key === 'Backspace') { if (S.selV && S.selV.t !== 'room') { e.preventDefault(); S.actions.remove(); } return; }
      if (key === 'Escape') { setSel(null); setTool('select'); setSheet(null); return; }
      if (kl === 'v') setTool('select'); else if (kl === 'm') setTool('room'); else if (kl === 'h') setTool('hand');
      else if (kl === 'k') S.actions.addOpening('door'); else if (kl === 'p') S.actions.addOpening('window');
      else if (kl === 'r') S.actions.rotate(e.shiftKey ? -90 : 90);
      else if (key === '0') canvasRef.current && canvasRef.current.fit();
      else if (key.startsWith('Arrow') && S.selV && S.selV.t === 'item') {
        e.preventDefault();
        const st = e.shiftKey ? 10 : 1, dx = key === 'ArrowLeft' ? -st : key === 'ArrowRight' ? st : 0, dy = key === 'ArrowUp' ? -st : key === 'ArrowDown' ? st : 0;
        S.api.set((pp) => ({ ...pp, items: pp.items.map((o) => (o.id === S.selV.id ? { ...o, x: o.x + dx, y: o.y + dy } : o)) }), 'nudge' + S.selV.id);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const oobCount = p.items.filter((o) => outOfRoom(o, p.room)).length;
  const tools = [
    { id: 'select', i: 'select', l: 'Seç', k: 'V' },
    { id: 'room', i: 'room', l: 'Mekân çiz', k: 'M' },
    { id: 'hand', i: 'move', l: 'Kaydır', k: 'H' },
  ];
  const views = [{ v: '2d', l: '2D Plan', i: 'plan' }, { v: '3d', l: '3D', i: 'cube' }, { v: 'split', l: 'Bölünmüş', i: 'split' }];
  const saveLabel = save === 'saving' ? 'Kaydediliyor…' : save === 'error' ? 'Kaydedilemedi' : 'Kaydedildi';

  return (
    <div className="app" data-theme={theme}>
      <header className="hdr">
        <div className="hdr-l">
          <Logo size={mobile ? 28 : 30} />
          <div className="brand"><b>Mikro Plan</b><span>Mekânsal tasarım</span></div>
        </div>
        <div className="hdr-c">
          <input className="proj-name" aria-label="Proje adı" value={p.name} maxLength={60} onChange={(e) => api.set((pp) => ({ ...pp, name: e.target.value }), 'name')} />
          <span className={'save ' + save} role="status" aria-live="polite" title={saveLabel}>
            <Icon n={save === 'error' ? 'warn' : 'check'} size={14} sw={2} /><span className="hide-m">{saveLabel}</span>
          </span>
        </div>
        <div className="hdr-r">
          <button className="ibtn" onClick={() => api.undo()} disabled={!api.canUndo} aria-label="Geri al" data-tip="Geri al  Ctrl+Z"><Icon n="undo" /></button>
          <button className="ibtn" onClick={() => api.redo()} disabled={!api.canRedo} aria-label="Yinele" data-tip="Yinele  Shift+Ctrl+Z"><Icon n="redo" /></button>
          <span className="vsep hide-m" />
          <Menu label="Dosya" icon="file">
            <MenuItem icon="file_new" label="Yeni boş plan" onClick={actions.newPlan} />
            <MenuItem icon="upload" label="İçe aktar" sub="JSON proje dosyası" onClick={() => importRef.current && importRef.current.click()} />
            <div className="menu-sep" />
            <MenuItem icon="braces" label="JSON olarak indir" sub="Düzenlenebilir proje" onClick={actions.exportJSON} />
            <MenuItem icon="vector" label="SVG olarak indir" sub="Vektör plan çizimi" onClick={actions.exportSVG} />
            <MenuItem icon="image" label="PNG olarak indir" sub="Yüksek çözünürlüklü görsel" onClick={actions.exportPNG} />
          </Menu>
          <button className="ibtn" onClick={() => setUi({ theme: theme === 'dark' ? 'light' : 'dark' })} aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'} data-tip={theme === 'dark' ? 'Açık tema' : 'Koyu tema'}><Icon n={theme === 'dark' ? 'sun' : 'moon'} /></button>
          <input ref={importRef} type="file" accept=".json,application/json" hidden onChange={actions.importFile} />
        </div>
      </header>

      <div className="body">
        {!mobile && <aside className="side left" aria-label="Kütüphane"><LibraryPanel actions={actions} /></aside>}

        <main className="stage">
          <div className="float-top">
            <div className="glass seg-bar view-switch" role="radiogroup" aria-label="Görünüm">
              {views.map((o) => (
                <button key={o.v} role="radio" aria-checked={view === o.v} className={'vbtn' + (view === o.v ? ' on' : '')} onClick={() => setUi({ view: o.v })} aria-label={o.l} data-tip={o.l}>
                  <Icon n={o.i} size={18} /><span className="hide-m">{o.l}</span>
                </button>
              ))}
            </div>
            {view !== '3d' && !mobile && (
              <div className="glass seg-bar tools" role="toolbar" aria-label="Çizim araçları">
                {tools.map((t) => (
                  <button key={t.id} className={'tbtn' + (tool === t.id ? ' on' : '')} aria-pressed={tool === t.id} onClick={() => setTool(t.id)} data-tip={`${t.l}  ${t.k}`}><Icon n={t.i} size={18} /><span>{t.l}</span></button>
                ))}
                <span className="vsep" />
                <button className="tbtn" onClick={() => actions.addOpening('door')} data-tip="Kapı ekle  K"><Icon n="door" size={18} /><span>Kapı</span></button>
                <button className="tbtn" onClick={() => actions.addOpening('window')} data-tip="Pencere ekle  P"><Icon n="window" size={18} /><span>Pencere</span></button>
              </div>
            )}
          </div>

          <div className={'panes ' + view}>
            {view !== '3d' && <PlanCanvas api={api} ui={ui} sel={selV} setSel={setSel} tool={tool} setTool={setTool} actions={actions} canvasRef={canvasRef} fitKey={fitKey} coarse={coarse} toast={toast} />}
            {view !== '2d' && <Scene3D p={p} sel={selV} setSel={setSel} dark={theme === 'dark'} coarse={coarse} />}
          </div>

          {mobile && view !== '3d' && (
            <div className="float-bottom">
              {selV && selV.t !== 'room' && !sheet && (
                <div className="glass seg-bar ctx" role="toolbar" aria-label="Seçili öğe işlemleri">
                  {selV.t === 'item' && <button className="tbtn" onClick={() => actions.rotate(90)} aria-label="90 derece döndür"><Icon n="rotate" size={20} /></button>}
                  <button className="tbtn" onClick={actions.duplicate} aria-label="Çoğalt"><Icon n="copy" size={20} /></button>
                  <button className="tbtn" onClick={() => setSheet('inspect')} aria-label="Özellikleri düzenle"><Icon n="sliders" size={20} /><span>Düzenle</span></button>
                  <button className="tbtn danger" onClick={actions.remove} aria-label="Sil"><Icon n="trash" size={20} /></button>
                </div>
              )}
              <div className="glass seg-bar tools" role="toolbar" aria-label="Çizim araçları">
                {tools.map((t) => (
                  <button key={t.id} className={'tbtn' + (tool === t.id ? ' on' : '')} aria-pressed={tool === t.id} onClick={() => setTool(t.id)} aria-label={t.l}><Icon n={t.i} size={20} /></button>
                ))}
                <span className="vsep" />
                <button className="tbtn" onClick={() => actions.addOpening('door')} aria-label="Kapı ekle"><Icon n="door" size={20} /></button>
                <button className="tbtn" onClick={() => actions.addOpening('window')} aria-label="Pencere ekle"><Icon n="window" size={20} /></button>
              </div>
            </div>
          )}
        </main>

        {!mobile && (
          <aside className="side right" aria-label="Özellikler">
            <InspectorPanel api={api} sel={selV} actions={actions} />
            <ViewPanel api={api} ui={ui} setUi={setUi} actions={actions} />
          </aside>
        )}
      </div>

      {!mobile && (
        <footer className="status">
          <span className="s-ok"><Icon n="check" size={13} sw={2.2} /> Tarayıcıda yerel kayıt</span>
          <span>{p.items.length} obje · {m2(p.room.w, p.room.h)} m²</span>
          {oobCount > 0 && <span className="s-warn"><Icon n="warn" size={13} /> {oobCount} obje mekân dışında</span>}
          <span className="grow" />
          <span>Ön planlama aracıdır; mimari, statik veya mevzuat doğrulaması yapmaz.</span>
        </footer>
      )}

      {mobile && (
        <>
          {sheet && (
            <div className="sheet-wrap" onPointerDown={(e) => { if (e.target === e.currentTarget) setSheet(null); }}>
              <div className="sheet glass" role="dialog" aria-label={sheet === 'library' ? 'Kütüphane' : sheet === 'inspect' ? 'Özellikler' : 'Görünüm'}>
                <div className="sheet-h"><span className="grabber" /><button className="ibtn" onClick={() => setSheet(null)} aria-label="Paneli kapat"><Icon n="x" size={18} /></button></div>
                <div className="sheet-b">
                  {sheet === 'library' && <LibraryPanel actions={{ ...actions, addItem: (k, a) => { actions.addItem(k, a); setSheet(null); }, addOpening: (t, a) => { actions.addOpening(t, a); setSheet(null); } }} />}
                  {sheet === 'inspect' && <InspectorPanel api={api} sel={selV} actions={actions} />}
                  {sheet === 'view' && <ViewPanel api={api} ui={ui} setUi={setUi} actions={actions} />}
                </div>
              </div>
            </div>
          )}
          <nav className="tabbar glass" aria-label="Paneller">
            {[{ id: 'library', i: 'library', l: 'Kütüphane' }, { id: 'inspect', i: 'sliders', l: 'Özellikler' }, { id: 'view', i: 'layers', l: 'Görünüm' }].map((t) => (
              <button key={t.id} className={'tab' + (sheet === t.id ? ' on' : '')} aria-pressed={sheet === t.id} onClick={() => setSheet(sheet === t.id ? null : t.id)}><Icon n={t.i} size={22} /><span>{t.l}</span></button>
            ))}
          </nav>
        </>
      )}

      <div className="toast-zone" aria-live="polite">
        {toastS && (
          <div className="toast glass" role="status">
            <span>{toastS.msg}</span>
            {toastS.act && <button onClick={() => { toastS.act.fn(); setToastS(null); }}>{toastS.act.label}</button>}
          </div>
        )}
      </div>
    </div>
  );
}

class Boundary extends React.Component {
  constructor(props) { super(props); this.state = { err: false }; }
  static getDerivedStateFromError() { return { err: true }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="crash">
        <h1>Bir şeyler ters gitti</h1>
        <p>Kayıtlı proje verisi okunamamış olabilir. Sayfayı yenileyebilir ya da kayıtlı veriyi sıfırlayabilirsiniz.</p>
        <button className="btn" onClick={() => { try { localStorage.removeItem(STORE_KEY); } catch (e) { /* yoksay */ } location.reload(); }}>Kayıtlı veriyi sıfırla</button>
      </div>
    );
  }
}
createRoot(document.getElementById('root')).render(<Boundary><App /></Boundary>);
})();
