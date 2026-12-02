/* Mikro Plan · ikonlar, plan sembolleri ve plan çizim katmanı (ekran ve dışa aktarma ortak) */
(function () {
'use strict';
const { memo } = React;
const MP = window.MP, G = MP.geo, M = MP.model;
const UI = MP.ui || (MP.ui = {});

const f1 = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
const area2 = (cm2) => (cm2 / 10000).toFixed(2).replace('.', ',');

const ICONS = {
  select: 'M5.5 3.5 18.5 9.5l-5.6 1.9-2.4 6.1z', wall: 'M3.5 6h17v5h-17zM3.5 11v7h17v-7M9 6v5M15 6v5M12 11v7', room: 'M4 5h16v14H4zM12 9v6M9 12h6',
  move: 'M12 3v18M3 12h18M12 3 9.5 5.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5',
  door: 'M6 20V4h9v16M3.5 20h17M12 12.5v.5', window: 'M4.5 4h15v16h-15zM12 4v16M4.5 12h15', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  undo: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11', redo: 'm15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4',
  moon: 'M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z', download: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14', upload: 'M12 15.5V4.5M7.5 9 12 4.5 16.5 9M5 19.5h14',
  fit: 'M4 9V5.8C4 4.8 4.8 4 5.8 4H9M15 4h3.2c1 0 1.8.8 1.8 1.8V9M20 15v3.2c0 1-.8 1.8-1.8 1.8H15M9 20H5.8C4.8 20 4 19.2 4 18.2V15',
  grid: 'M4 4h16v16H4zM4 9.33h16M4 14.67h16M9.33 4v16M14.67 4v16', magnet: 'M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4zM6 8h4M14 8h4',
  ruler: 'm3.5 16.5 13-13 4 4-13 13zM7.5 12.5l2 2M10 10l1.5 1.5M12.5 7.5l2 2', layers: 'm12 3 9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5',
  library: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z', sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0M7 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  trash: 'M4.5 7h15M9.5 7V4.5h5V7M6.8 7l.9 12a1.6 1.6 0 0 0 1.6 1.5h5.4a1.6 1.6 0 0 0 1.6-1.5l.9-12M10 11v6M14 11v6', rotate: 'M19.5 12A7.5 7.5 0 1 1 17.3 6.7M19.5 4v4.5H15',
  copy: 'M8.5 8.5h11v11h-11zM15.5 8.5v-4h-11v11h4', cube: 'm12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9', plan: 'M4 4h16v16H4zM10 4v6H4M14 20v-7h6',
  split: 'M4 4.5h16v15H4zM12 4.5v15', check: 'm5 12.5 4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6 6 18', search: 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM16 16l4 4',
  chevron: 'm6 9 6 6 6-6', file: 'M7 3.5h6.5L19 9v10.5a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 19.5v-14A1.5 1.5 0 0 1 7 3.5zM13 3.8V9h5.5',
  folder: 'M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z', image: 'M4 4.500h16v15H4zM7.500 10a1.500 1.500 0 1 0 3 0 1.500 1.500 0 0 0-3 0M4.500 17 9 12.500l3.500 3.500 2.500-2.500 4.500 4.500',
  print: 'M7 9V4h10v5M7 17H4.500V9.500h15V17H17M7 14h10v6H7z', table: 'M4 5h16v14H4zM4 10h16M4 14.500h16M10 10v9', mirror: 'M12 3v18M9 7 4 17h5zM15 7l5 10h-5z',
  hinge: 'M7 4v16M7 6c6 0 10 4 10 10M17 12.500V16h-3.500', swap: 'M7 4v13M3.500 13.500 7 17l3.500-3.500M17 20V7M13.500 10.500 17 7l3.500 3.500', center: 'M12 3v18M3 12h5M5.500 9.500 8 12l-2.500 2.500M21 12h-5M18.500 9.500 16 12l2.500 2.500',
  warn: 'M12 4 3 19.500h18zM12 10v4.200M12 16.800v.100', info: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM12 11v5M12 8v.100', orbit: 'M12 9.800a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400zM3.900 15.800c-1-2.100 1.500-5.200 5.600-7s8.600-1.600 9.600.500-1.500 5.200-5.600 7-8.600 1.600-9.600-.500z',
  star: 'm12 3.800 2.500 5.200 5.700.800-4.100 4 1 5.700L12 16.800l-5.100 2.700 1-5.700-4.100-4 5.700-.800z', text: 'M5 6.500V4.500h14v2M12 4.500v15M9 19.500h6', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  help: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.300-1 .900-1 1.700M12 16.500v.100', save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
  walk: 'M13 3.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM9 21l2.500-6.500L9.500 12l1.500-4 3 1.500 1.500 2.500H18M11.500 14.500l3 2L15 21', camera: 'M4 8h3.500L9 5.500h6L16.500 8H20v11H4zM12 10a3.200 3.200 0 1 0 0 6.400 3.200 3.200 0 0 0 0-6.400z',
};
function Icon({ n, size = 20, sw = 1.7, fill }) {
  return (<svg className="ic" width={size} height={size} viewBox="0 0 24 24" fill={fill || 'none'} stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={ICONS[n]} /></svg>);
}
function Logo({ size = 30 }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8.5" fill="var(--accent)" />
      <path d="M8 9.5h16v13H8z" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8 15h7v7.5M19 9.5V15h5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/* eşya rengi seçenekleri (3D paletinden) */
const SWATCHES = [
  ['fabric', '#8ea3c2', 'Mavi gri'], ['sand', '#d3c1a5', 'Kum'], ['cream', '#ece5d8', 'Krem'], ['white', '#f1f1f3', 'Beyaz'], ['wood', '#c29a6b', 'Meşe'], ['wood2', '#8a6644', 'Ceviz'],
  ['dark', '#4a4c54', 'Antrasit'], ['black', '#26272b', 'Siyah'], ['green', '#7fa88a', 'Yeşil'], ['red', '#c06a62', 'Kiremit'], ['gold', '#c9a55c', 'Hardal'], ['water', '#9cc9e0', 'Açık mavi'],
];
const SWATCH_HEX = Object.fromEntries(SWATCHES.map((s) => [s[0], s[1]]));

function shapeProps(st, u, tint) {
  switch (st) {
    case 's': return tint ? { fill: tint, fillOpacity: 0.62 } : { fill: 'var(--obj-fill2)' };
    case 'n': return { fill: 'none' };
    case 't': return { fill: 'none', strokeWidth: u };
    case 'f': return { fill: 'none', strokeWidth: u, strokeOpacity: 0.4 };
    case 'k': return { fill: 'var(--obj-stroke)', stroke: 'none' };
    case 'd': return { fill: 'none', strokeWidth: u, strokeDasharray: `${4 * u} ${3 * u}` };
    case 'w': return { fill: 'var(--obj-water)' };
    case 'l': return { fill: 'var(--obj-leaf)', strokeWidth: u };
    case 'r': return { fill: 'var(--obj-red)' };
    default: return tint ? { fill: tint, fillOpacity: 0.34 } : { fill: 'var(--obj-fill)' };
  }
}
function Shapes({ list, u, tint }) {
  return list.map((q, i) => {
    if (q[0] === 'r') return <rect key={i} x={q[1]} y={q[2]} width={q[3]} height={q[4]} rx={q[5]} {...shapeProps(q[6], u, tint)} />;
    if (q[0] === 'c') return <circle key={i} cx={q[1]} cy={q[2]} r={q[3]} {...shapeProps(q[4], u, tint)} />;
    if (q[0] === 'e') return <ellipse key={i} cx={q[1]} cy={q[2]} rx={q[3]} ry={q[4]} transform={q[6] ? `rotate(${q[6]} ${q[1]} ${q[2]})` : undefined} {...shapeProps(q[5], u, tint)} />;
    const tf = q[3] || q[4] || q[5] ? `translate(${q[3] || 0} ${q[4] || 0}) rotate(${q[5] || 0})` : undefined;
    return <path key={i} d={q[1]} transform={tf} {...shapeProps(q[2], u, tint)} />;
  });
}
function PlanSymbol({ kind, w, h, z, u, color, flip }) {
  const d = MP.defOf(kind), art = MP.drawItem(kind, w, h, z || d.z);
  return (
    <g fill="var(--obj-fill)" stroke="var(--obj-stroke)" strokeWidth={1.25 * u} strokeLinejoin="round" strokeLinecap="round" transform={flip ? 'scale(-1 1)' : undefined}>
      <Shapes list={art.s} u={u} tint={color ? SWATCH_HEX[color] : null} />
    </g>
  );
}
const Thumb = memo(function Thumb({ kind, w, h, size = 56, color }) {
  const m = Math.max(w, h), u = m / size, pad = (kind === 'rug_runner' || kind === 'kilim' || kind === 'rug_big' ? 8 : 0) + 3 * u;
  return (
    <svg className="thumb" width={size} height={size} viewBox={`${-w / 2 - pad} ${-h / 2 - pad} ${w + 2 * pad} ${h + 2 * pad}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <PlanSymbol kind={kind} w={w} h={h} u={u} color={color} />
    </svg>
  );
});

function OpeningShapes({ list, u, t }) {
  const glassW = Math.max(2.2 * u, t * 0.18);
  const style = (st) => {
    switch (st) {
      case 'jamb': return { fill: 'none', stroke: 'var(--wall)', strokeWidth: 1.4 * u };
      case 'sill': return { fill: 'var(--floor)', stroke: 'var(--wall)', strokeWidth: 1.2 * u };
      case 'leaf': return { fill: 'var(--door-leaf)', stroke: 'var(--door)', strokeWidth: 1.1 * u };
      case 'leafline': return { fill: 'none', stroke: 'var(--door)', strokeWidth: 2.6 * u };
      case 'glassleaf': return { fill: 'var(--obj-water)', stroke: 'var(--door)', strokeWidth: 1.1 * u };
      case 'glass': return { fill: 'none', stroke: 'var(--glass)', strokeWidth: glassW };
      case 'glassdash': return { fill: 'none', stroke: 'var(--glass)', strokeWidth: glassW, strokeDasharray: `${6 * u} ${4 * u}` };
      case 'k': return { fill: 'var(--door)', stroke: 'none' };
      default: return { fill: 'none', stroke: 'var(--door)', strokeWidth: 1.1 * u, strokeDasharray: `${3.5 * u} ${2.6 * u}` };
    }
  };
  return list.map((q, i) => {
    if (q[0] === 'r') return <rect key={i} x={q[1]} y={q[2]} width={q[3]} height={q[4]} rx={q[5]} {...style(q[6])} />;
    if (q[0] === 'c') return <circle key={i} cx={q[1]} cy={q[2]} r={q[3]} {...style(q[4])} />;
    return <path key={i} d={q[1]} {...style(q[2])} strokeLinejoin="round" />;
  });
}
const Opening = memo(function Opening({ o, wall, u, hit }) {
  const f = MP.openingFrame(wall, o), t = wall.t, def = MP.openingDef(o);
  return (
    <g transform={`translate(${f.c.x} ${f.c.y}) rotate(${f.angle}) scale(${f.fx} ${f.fy})`} data-kind="opening" data-id={o.id} className="opening">
      <rect x={-o.w / 2} y={-t / 2 - 0.6} width={o.w} height={t + 1.2} fill="var(--floor)" />
      <OpeningShapes list={MP.opening2D(o, t)} u={u} t={t} />
      {hit && <rect x={-o.w / 2} y={-t / 2 - 5 * u} width={o.w} height={t + 10 * u} fill="transparent"><title>{def.name}</title></rect>}
    </g>
  );
});
const OpeningThumb = memo(function OpeningThumb({ def, size = 64 }) {
  const t = 16, w = def.w, o = { ...def, hinge: 'start', side: 1 };
  const swing = def.type === 'door' ? Math.min(w, 150) : def.style === 'bay' ? 40 : 30;
  const left = def.style === 'sliding' || def.style === 'pocket' ? w * 0.75 : def.style === 'shutter' ? w * 0.5 : 14;
  const right = def.style === 'shutter' ? w * 0.5 : 14;
  const top = def.style === 'bay' ? 62 : 20, bottom = swing + 14;
  const vw = w + left + right, vh = t + top + bottom, u = Math.max(vw, vh) / size;
  return (
    <svg className="thumb" width={size} height={size} viewBox={`${-w / 2 - left} ${-t / 2 - top} ${vw} ${vh}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <path d={`M${-w / 2 - left} 0H${-w / 2}M${w / 2} 0H${w / 2 + right}`} stroke="var(--wall)" strokeWidth={t} />
      <OpeningShapes list={MP.opening2D(o, t)} u={u} t={t} />
    </svg>
  );
});

/* ---------- plan katmanı ---------- */
const FLOOR_VAR = { parquet: 'var(--fl-parquet)', tile: 'var(--fl-tile)', marble: 'var(--fl-marble)', carpet: 'var(--fl-carpet)', concrete: 'var(--fl-concrete)', deck: 'var(--fl-deck)', grass: 'var(--fl-grass)' };
const HALO = { paintOrder: 'stroke', stroke: 'var(--floor)', strokeLinejoin: 'round' };
const pathOf = (pts) => 'M' + pts.map((q) => `${Math.round(q.x * 100) / 100} ${Math.round(q.y * 100) / 100}`).join('L') + 'Z';

const Item = memo(function Item({ o, u, k, label }) {
  const d = MP.defOf(o.kind);
  const showLabel = label && !d.flat && k * o.w > 92 && k * Math.min(o.w, o.h) > 44;
  const short = o.name.length * 6.2 > k * Math.max(o.w, 60) ? o.name.split(' ')[0] : o.name;
  return (
    <g transform={`translate(${o.x + o.w / 2} ${o.y + o.h / 2}) rotate(${o.rot})`} data-kind="item" data-id={o.id} className={'item' + (o.lock ? ' locked' : '')} opacity={d.high && !d.onwall ? 0.85 : 1}>
      <rect x={-o.w / 2} y={-o.h / 2} width={o.w} height={o.h} fill="transparent" />
      {d.cat === 'tesisat' && <circle r={Math.max(o.w / 2, 11 * u)} fill="transparent" />}
      <PlanSymbol kind={o.kind} w={o.w} h={o.h} z={o.z} u={u} color={o.color} flip={o.flip} />
      {showLabel && <text transform={`rotate(${-o.rot})`} textAnchor="middle" dominantBaseline="central" fontSize={10.5 * u} fill="var(--label)" strokeWidth={3 * u} style={{ paintOrder: 'stroke', stroke: 'var(--obj-fill)', strokeLinejoin: 'round' }} pointerEvents="none">{short}</text>}
    </g>
  );
});

/* ölçü çizgisi: a→b, n yönünde off kadar dışarıda */
function Dim({ a, b, n, off, text, u, strong }) {
  const d = G.unit(G.sub(b, a)), p = G.add(a, n, off), q = G.add(b, n, off), tk = 4.5 * u;
  const m = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
  let ang = (Math.atan2(d.y, d.x) * 180) / Math.PI;
  if (ang > 90.5) ang -= 180; if (ang < -89.5) ang += 180;
  const tick = (c) => `M${c.x - (d.x + n.x) * tk} ${c.y - (d.y + n.y) * tk}L${c.x + (d.x + n.x) * tk} ${c.y + (d.y + n.y) * tk}M${c.x - n.x * tk * 1.4} ${c.y - n.y * tk * 1.4}L${c.x + n.x * tk * 1.4} ${c.y + n.y * tk * 1.4}`;
  return (
    <g pointerEvents="none">
      <path d={`M${p.x} ${p.y}L${q.x} ${q.y}${tick(p)}${tick(q)}`} fill="none" stroke="var(--dim)" strokeWidth={u * (strong ? 1.2 : 0.9)} />
      <text transform={`translate(${m.x} ${m.y}) rotate(${ang})`} dy={-4 * u} textAnchor="middle" fontSize={(strong ? 12.5 : 11) * u} fontWeight={strong ? 600 : 400} fill="var(--dim-text)" strokeWidth={3.5 * u} style={{ paintOrder: 'stroke', stroke: 'var(--canvas)', strokeLinejoin: 'round', fontVariantNumeric: 'tabular-nums' }}>{text}</text>
    </g>
  );
}
function wallDims(model, u, k) {
  const out = [], { joined, rooms } = model;
  const inRoom = (q) => rooms.some((r) => G.insideRoom(q, r));
  const outer = [];
  joined.forEach((e) => {
    const n = G.nL(e.d), mid = G.add(e.pa, e.d, e.len / 2), probe = e.t / 2 + 4;
    const plus = inRoom(G.add(mid, n, probe)), minus = inRoom(G.add(mid, n, -probe));
    if (plus && minus) return;
    const inner = minus ? -1 : 1;
    const out1 = { x: -n.x * inner, y: -n.y * inner };
    /* net (iç yüz) uzunluk */
    const a = inner > 0 ? e.A.l : e.A.r, b = inner > 0 ? e.B.r : e.B.l;
    const len = Math.abs(G.dot(G.sub(b, a), e.d));
    if (len * k < 30) return;
    const base = G.add(e.pa, e.d, G.dot(G.sub(a, e.pa), e.d)), end = G.add(e.pa, e.d, G.dot(G.sub(b, e.pa), e.d));
    outer.push(e);
    out.push(<Dim key={'d' + e.i} a={base} b={end} n={out1} off={e.t / 2 + 20 * u} text={f1(Math.round(len))} u={u} />);
  });
  if (outer.length > 3) {
    const pts = [].concat(...outer.map((e) => e.poly));
    const x0 = Math.min(...pts.map((q) => q.x)), x1 = Math.max(...pts.map((q) => q.x)), y0 = Math.min(...pts.map((q) => q.y)), y1 = Math.max(...pts.map((q) => q.y));
    out.push(<Dim key="ow" a={{ x: x0, y: y0 }} b={{ x: x1, y: y0 }} n={{ x: 0, y: -1 }} off={44 * u} text={`${f1(Math.round(x1 - x0))} cm dıştan`} u={u} strong />);
    out.push(<Dim key="oh" a={{ x: x1, y: y0 }} b={{ x: x1, y: y1 }} n={{ x: 1, y: 0 }} off={44 * u} text={`${f1(Math.round(y1 - y0))} cm dıştan`} u={u} strong />);
  }
  return out;
}

function buildModel(p) {
  const graph = G.buildGraph(p.walls);
  const joined = G.joinEdges(graph);
  const rooms = M.computeRooms(p, graph);
  return { graph, joined, rooms };
}

const RoomLabel = ({ r, u, k, showArea }) => {
  const xs = r.inner.map((q) => q.x), ys = r.inner.map((q) => q.y), wpx = (Math.max(...xs) - Math.min(...xs)) * k, hpx = (Math.max(...ys) - Math.min(...ys)) * k;
  if (wpx < 46 || hpx < 30) return null;
  const fs = wpx < 110 ? 10.5 : 13;
  return (
    <g pointerEvents="none" textAnchor="middle" style={{ fontVariantNumeric: 'tabular-nums' }}>
      <text x={r.label.x} y={r.label.y - (showArea ? 3 * u : -4 * u)} fontSize={fs * u} fontWeight="650" fill="var(--room-text)" strokeWidth={4 * u} style={HALO}>{r.name.length * fs * 0.56 > wpx ? r.name.split(' ')[0] : r.name}</text>
      {showArea && <text x={r.label.x} y={r.label.y + (fs + 2) * u} fontSize={(fs - 1.5) * u} fill="var(--room-sub)" strokeWidth={4 * u} style={HALO}>{area2(r.net)} m²</text>}
    </g>
  );
};

function PlanContent({ p, model, k, layers, dims, forExport }) {
  const u = 1 / k, L = layers || M.DEF_LAYERS;
  const wmap = new Map(p.walls.map((w) => [w.id, w]));
  const flat = [], rest = [];
  if (L.objects !== false) p.items.forEach((o) => (MP.defOf(o.kind).flat ? flat : rest).push(o));
  const wallPath = model.joined.map((e) => pathOf(e.poly)).join('');
  const label = L.labels !== false;
  return (
    <g className="plan-content">
      {model.rooms.map((r) => (
        <path key={r.key} data-kind="floor" data-room={r.key} d={pathOf(r.pts) + r.holes.map((h) => pathOf(h.pts)).join('')} fillRule="evenodd" fill={r.auto && !/tile|concrete|deck/.test(r.floor) ? 'var(--floor)' : FLOOR_VAR[r.floor] || 'var(--floor)'} />
      ))}
      {flat.map((o) => <Item key={o.id} o={o} u={u} k={k} />)}
      {L.walls !== false && (
        <>
          <path d={wallPath} fill="var(--wall)" fillRule="nonzero" stroke="var(--wall)" strokeWidth={0.6 * u} strokeLinejoin="round" pointerEvents="none" />
          {!forExport && p.walls.map((w) => <path key={w.id} data-kind="wall" data-id={w.id} className="wall-hit" d={`M${w.a.x} ${w.a.y}L${w.b.x} ${w.b.y}`} stroke="transparent" strokeWidth={Math.max(w.t, 12 * u)} fill="none" />)}
        </>
      )}
      {L.openings !== false && p.openings.map((o) => { const w = wmap.get(o.wall); return w ? <Opening key={o.id} o={o} wall={w} u={u} hit={!forExport} /> : null; })}
      {rest.map((o) => <Item key={o.id} o={o} u={u} k={k} label={label && !forExport ? k > 0.9 : forExport && label && MP.defOf(o.kind).cat !== 'yemek'} />)}
      {label && model.rooms.map((r) => <RoomLabel key={r.key} r={r} u={u} k={k} showArea />)}
      {dims && L.walls !== false && <g className="dims">{wallDims(model, u, k)}</g>}
      {L.notes !== false && p.measures.map((m) => {
        const d = G.unit(G.sub(m.b, m.a));
        return (
          <g key={m.id} data-kind="measure" data-id={m.id} className="note-obj">
            <path d={`M${m.a.x} ${m.a.y}L${m.b.x} ${m.b.y}`} stroke="transparent" strokeWidth={14 * u} fill="none" />
            <Dim a={m.a} b={m.b} n={G.nL(d)} off={0} text={`${f1(G.dist(m.a, m.b))} cm`} u={u} strong />
          </g>
        );
      })}
      {L.notes !== false && p.texts.map((t) => (
        <text key={t.id} data-kind="text" data-id={t.id} className="note-obj" x={t.x} y={t.y} fontSize={t.size} fontWeight="600" textAnchor="middle" dominantBaseline="central" fill="var(--text)" strokeWidth={t.size * 0.22} style={HALO}>{t.text || ' '}</text>
      ))}
    </g>
  );
}

Object.assign(UI, { Icon, Logo, Shapes, PlanSymbol, Thumb, Opening, OpeningThumb, PlanContent, Dim, buildModel, pathOf, f1, area2, SWATCHES, FLOOR_VAR });
})();
