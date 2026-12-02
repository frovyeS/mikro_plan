/* Mikro Plan · 2D editör: görünüm, çizim araçları, yerleştirme ve sürükleme */
(function () {
'use strict';
const { useState, useEffect, useRef, useMemo, useCallback, useLayoutEffect, useId } = React;
const MP = window.MP, G = MP.geo, M = MP.model, UI = MP.ui;
const { Icon, PlanContent, PlanSymbol, Opening, Dim, Shapes, f1, area2, pathOf } = UI;
const { clamp, dist, add, sub, dot } = G;

const GRID_STEPS = [[10, 100], [50, 250], [100, 500], [500, 2500], [1000, 5000], [5000, 25000]];
const NICE = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000];

const Handle = ({ x, y, h, id, u, cursor, hit, r = 5.5, square }) => (
  <g transform={`translate(${x} ${y})`} data-kind="handle" data-h={h} data-id={id} style={{ cursor }}>
    <circle r={hit * u} fill="transparent" />
    {square ? <rect x={-r * u} y={-r * u} width={2 * r * u} height={2 * r * u} rx={1.5 * u} fill="var(--handle)" stroke="var(--accent)" strokeWidth={1.7 * u} /> : <circle r={r * u} fill="var(--handle)" stroke="var(--accent)" strokeWidth={1.7 * u} />}
  </g>
);
const Pill = ({ x, y, u, text, strong }) => {
  const w = (text.length * 6.5 + 14) * u;
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <rect x={-w / 2} y={-10 * u} width={w} height={20 * u} rx={10 * u} fill={strong ? 'var(--accent)' : 'var(--panel)'} stroke="var(--accent)" strokeWidth={u} />
      <text textAnchor="middle" dominantBaseline="central" fontSize={11.5 * u} fontWeight="600" fill={strong ? '#fff' : 'var(--accent)'} style={{ fontVariantNumeric: 'tabular-nums' }}>{text}</text>
    </g>
  );
};

/* kapı/pencerenin iki yanındaki net boşluk (köşeye / birleşime kadar) */
function openingGaps(model, wall, o) {
  const list = model.joined.filter((e) => e.wall === wall.id);
  const e = list.find((q) => o.pos >= q.s0 - 1 && o.pos <= q.s1 + 1) || list[0];
  if (!e) return null;
  const dirSame = G.dot(e.d, G.wallDir(wall)) > 0;
  const plus = (o.side || 1) * (dirSame ? 1 : -1) > 0;
  const ca = plus ? e.A.l : e.A.r, cb = plus ? e.B.r : e.B.l;
  const ua = dot(sub(ca, wall.a), G.wallDir(wall)), ub = dot(sub(cb, wall.a), G.wallDir(wall));
  const lo = Math.min(ua, ub), hi = Math.max(ua, ub);
  return { lo, hi, left: o.pos - o.w / 2 - lo, right: hi - o.pos - o.w / 2 };
}
function OpeningMeasures({ model, wall, o, u }) {
  const g = openingGaps(model, wall, o);
  if (!g) return null;
  const n = G.nL(G.wallDir(wall)), s = o.side || 1, nn = { x: n.x * s, y: n.y * s };
  const off = wall.t / 2 + 16 * u;
  const seg = (a, b, len, key) => (len > 2 ? <Dim key={key} a={G.wallPoint(wall, a)} b={G.wallPoint(wall, b)} n={nn} off={off} text={f1(Math.round(len))} u={u} strong /> : null);
  return <g className="opening-gaps">{seg(g.lo, o.pos - o.w / 2, g.left, 'l')}{seg(o.pos + o.w / 2, g.hi, g.right, 'r')}</g>;
}

/* eşyadan dört yöndeki en yakın duvara mesafe */
function wallDistances(model, it) {
  const a = G.aabb(it), out = [];
  const rays = [['l', { x: a.l, y: a.cy }, { x: -1, y: 0 }], ['r', { x: a.r, y: a.cy }, { x: 1, y: 0 }], ['t', { x: a.cx, y: a.t }, { x: 0, y: -1 }], ['b', { x: a.cx, y: a.b }, { x: 0, y: 1 }]];
  rays.forEach(([key, p0, d]) => {
    let best = Infinity;
    model.joined.forEach((e) => {
      for (let i = 0; i < e.poly.length; i++) {
        const q = e.poly[i], r = e.poly[(i + 1) % e.poly.length], len = dist(q, r);
        if (len < 0.1) continue;
        const h = G.lineHit(p0, d, q, G.unit(sub(r, q)));
        if (h && h.s > -0.5 && h.s < best && h.v >= -0.1 && h.v <= len + 0.1) best = h.s;
      }
    });
    if (best < 2000 && best > 1) out.push({ key, a: p0, b: add(p0, d, best), v: best });
  });
  return out;
}

function Overlay({ p, model, sel, u, k, dims, coarse }) {
  const hit = coarse ? 22 : 12;
  const out = [];
  if (sel && sel.room) {
    const r = model.rooms.find((q) => G.insideRoom(sel.room, q));
    if (r) {
      out.push(<path key="room" d={pathOf(r.inner) + r.holes.map((h) => pathOf(h.inner)).join('')} fillRule="evenodd" fill="var(--accent-weak)" stroke="var(--accent)" strokeWidth={1.8 * u} pointerEvents="none" />);
      r.inner.forEach((a, i) => {
        const b = r.inner[(i + 1) % r.inner.length], len = dist(a, b);
        if (len * k > 46) out.push(<Dim key={'rd' + i} a={a} b={b} n={G.nL(G.unit(sub(b, a)))} off={16 * u} text={f1(Math.round(len))} u={u} />);
      });
    }
  }
  const ids = (sel && sel.ids) || [];
  const single = ids.length === 1;
  const idset = new Set(ids);
  p.walls.filter((w) => idset.has(w.id)).forEach((w) => {
    const polys = model.joined.filter((e) => e.wall === w.id);
    out.push(<path key={'w' + w.id} d={polys.map((e) => pathOf(e.poly)).join('')} fill="var(--accent)" fillOpacity="0.7" pointerEvents="none" />);
    if (single) {
      const d = G.wallDir(w), n = G.nL(d), mid = G.wallPoint(w, G.wallLen(w) / 2);
      out.push(
        <g key="wh">
          <path d={`M${w.a.x} ${w.a.y}L${w.b.x} ${w.b.y}`} stroke="#fff" strokeWidth={1.2 * u} strokeDasharray={`${5 * u} ${4 * u}`} pointerEvents="none" />
          <Handle x={w.a.x} y={w.a.y} h="wa" id={w.id} u={u} cursor="move" hit={hit} r={6.5} />
          <Handle x={w.b.x} y={w.b.y} h="wb" id={w.id} u={u} cursor="move" hit={hit} r={6.5} />
          <g data-kind="wall" data-id={w.id} className="wall-hit" style={{ cursor: Math.abs(n.x) > Math.abs(n.y) ? 'ew-resize' : 'ns-resize' }}><Pill x={mid.x} y={mid.y} u={u} text={`${f1(Math.round(G.wallLen(w)))} cm eksen`} strong /></g>
        </g>
      );
    }
  });
  p.openings.filter((o) => idset.has(o.id)).forEach((o) => {
    const w = p.walls.find((q) => q.id === o.wall);
    if (!w) return;
    const f = MP.openingFrame(w, o);
    out.push(
      <g key={'o' + o.id}>
        <g transform={`translate(${f.c.x} ${f.c.y}) rotate(${f.angle})`}>
          <rect x={-o.w / 2 - 2 * u} y={-w.t / 2 - 3 * u} width={o.w + 4 * u} height={w.t + 6 * u} rx={2 * u} fill="var(--accent-weak)" stroke="var(--accent)" strokeWidth={1.7 * u} pointerEvents="none" />
        </g>
        {single && (() => {
          const a = G.wallPoint(w, o.pos - o.w / 2), b = G.wallPoint(w, o.pos + o.w / 2);
          return <><OpeningMeasures model={model} wall={w} o={o} u={u} /><Handle x={a.x} y={a.y} h="o0" id={o.id} u={u} cursor="ew-resize" hit={hit} /><Handle x={b.x} y={b.y} h="o1" id={o.id} u={u} cursor="ew-resize" hit={hit} /></>;
        })()}
      </g>
    );
  });
  p.items.filter((o) => idset.has(o.id)).forEach((o) => {
    const a = G.aabb(o), hw = o.w / 2, hh = o.h / 2, rd = 26 * u;
    out.push(
      <g key={'i' + o.id}>
        {single && dims && wallDistances(model, o).map((g) => (
          <g key={g.key} pointerEvents="none">
            <path d={`M${g.a.x} ${g.a.y}L${g.b.x} ${g.b.y}`} stroke="var(--guide)" strokeWidth={u} strokeDasharray={`${3 * u} ${3 * u}`} />
            <text x={(g.a.x + g.b.x) / 2} y={(g.a.y + g.b.y) / 2} textAnchor="middle" dominantBaseline="central" fontSize={10.5 * u} fill="var(--guide-text)" stroke="var(--canvas)" strokeWidth={3.5 * u} style={{ paintOrder: 'stroke', fontVariantNumeric: 'tabular-nums' }}>{Math.round(g.v)}</text>
          </g>
        ))}
        <g transform={`translate(${a.cx} ${a.cy}) rotate(${o.rot})`}>
          <rect x={-hw} y={-hh} width={o.w} height={o.h} rx={2 * u} fill="var(--accent-weak)" stroke="var(--accent)" strokeWidth={1.7 * u} strokeDasharray={o.lock ? `${4 * u} ${3 * u}` : undefined} pointerEvents="none" />
          {single && !o.lock && (
            <>
              <path d={`M0 ${-hh}V${-hh - rd}`} stroke="var(--accent)" strokeWidth={1.4 * u} pointerEvents="none" />
              <Handle x={0} y={-hh - rd} h="rot" id={o.id} u={u} cursor="grab" hit={hit} />
              <Handle x={-hw} y={-hh} h="nw" id={o.id} u={u} cursor="nwse-resize" hit={hit} r={4.5} square />
              <Handle x={hw} y={-hh} h="ne" id={o.id} u={u} cursor="nesw-resize" hit={hit} r={4.5} square />
              <Handle x={hw} y={hh} h="se" id={o.id} u={u} cursor="nwse-resize" hit={hit} r={4.5} square />
              <Handle x={-hw} y={hh} h="sw" id={o.id} u={u} cursor="nesw-resize" hit={hit} r={4.5} square />
            </>
          )}
        </g>
        {single && <Pill x={a.cx} y={a.b + 22 * u} u={u} text={`${f1(o.w)} × ${f1(o.h)} cm${o.rot ? `, ${o.rot}°` : ''}`} />}
      </g>
    );
  });
  [...p.measures.map((m) => ({ ...m, box: [m.a, m.b] })), ...p.texts.map((t) => ({ ...t, box: [{ x: t.x - (t.text.length * t.size) / 3.4, y: t.y - t.size * 0.7 }, { x: t.x + (t.text.length * t.size) / 3.4, y: t.y + t.size * 0.7 }], isText: true }))]
    .filter((m) => idset.has(m.id)).forEach((m) => {
      const [a, b] = m.box;
      out.push(m.isText ? <rect key={'t' + m.id} x={a.x} y={a.y} width={b.x - a.x} height={b.y - a.y} fill="none" stroke="var(--accent)" strokeWidth={1.5 * u} rx={3 * u} pointerEvents="none" />
        : <g key={'m' + m.id}><path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke="var(--accent)" strokeWidth={2 * u} pointerEvents="none" /><Handle x={a.x} y={a.y} h="ma" id={m.id} u={u} cursor="move" hit={hit} /><Handle x={b.x} y={b.y} h="mb" id={m.id} u={u} cursor="move" hit={hit} /></g>);
    });
  return <g className="plan-ui">{out}</g>;
}

/* yerleştirme önizlemesi (hayalet) */
function computeGhost(tool, pt, p, model, ui, k) {
  if (!pt) return null;
  const tol = clamp(14 / k, 6, 28);
  if (tool.mode === 'item') {
    const d = MP.defOf(tool.kind);
    const gx = ui.snap ? Math.round(pt.x / 5) * 5 : pt.x, gy = ui.snap ? Math.round(pt.y / 5) * 5 : pt.y;
    let it = M.mkItem(d.kind, gx, gy, { rot: tool.rot || 0, ...(tool.extra || {}) });
    if (ui.snap) it = M.snapItem(it, p.walls, tol, !tool.lockRot);
    return { mode: 'item', item: it };
  }
  if (tool.mode === 'opening') {
    const def = MP.openingDef({ type: tool.type, style: tool.style });
    const near = G.nearestWall(p.walls, pt);
    if (!near || near.d > Math.max(50, 36 / k)) return { mode: 'opening', miss: pt, def };
    const w = near.wall, len = G.wallLen(w), n = G.nL(G.wallDir(w));
    let side = dot(sub(pt, near.q), n) >= 0 ? 1 : -1;
    if (def.type === 'window') {
      const probe = (s) => model.rooms.some((r) => G.insideRoom(add(near.q, n, s * (w.t / 2 + 5)), r));
      const a = probe(1), b = probe(-1);
      if (a !== b) side = a ? 1 : -1;
    }
    if (tool.flipSide) side = -side;
    const width = Math.min(tool.w || def.w, Math.max(30, len));
    const raw = ui.snap ? Math.round(near.q.u / 5) * 5 : near.q.u;
    let o = M.mkOpening(def, w.id, raw, { w: width, side });
    o = M.fixOpening(w, o);
    let hinge = o.pos <= len / 2 ? 'start' : 'end';
    if (tool.flipHinge) hinge = hinge === 'start' ? 'end' : 'start';
    o.hinge = hinge;
    const clash = p.openings.some((q) => q.wall === w.id && Math.abs(q.pos - o.pos) < (q.w + o.w) / 2 - 1);
    return { mode: 'opening', wall: w, opening: o, clash, def };
  }
  if (tool.mode === 'group') {
    const b = M.bounds(tool.group);
    let dx = pt.x - b.cx, dy = pt.y - b.cy;
    if (ui.snap) {
      dx = Math.round(dx / 5) * 5; dy = Math.round(dy / 5) * 5;
      const s = M.snapGroup(tool.group, p.walls, dx, dy, clamp(22 / k, 10, 50)); dx = s.dx; dy = s.dy;
    }
    return { mode: 'group', group: M.moveGroup(tool.group, dx, dy) };
  }
  return null;
}

function GroupGhost({ group, u }) {
  const joined = G.joinEdges(G.buildGraph(group.walls));
  const wm = new Map(group.walls.map((w) => [w.id, w]));
  return (
    <g>
      <path d={joined.map((e) => pathOf(e.poly)).join('')} fill="var(--wall)" />
      {group.openings.map((o) => (wm.get(o.wall) ? <Opening key={o.id} o={o} wall={wm.get(o.wall)} u={u} /> : null))}
      {group.items.map((o) => <g key={o.id} transform={`translate(${o.x + o.w / 2} ${o.y + o.h / 2}) rotate(${o.rot})`}><PlanSymbol kind={o.kind} w={o.w} h={o.h} z={o.z} u={u} color={o.color} flip={o.flip} /></g>)}
      {(() => { const b = M.bounds(group); return b ? <rect x={b.x0} y={b.y0} width={b.w} height={b.h} fill="var(--accent-weak)" stroke="var(--accent)" strokeWidth={1.8 * u} strokeDasharray={`${7 * u} ${4 * u}`} /> : null; })()}
    </g>
  );
}
function Ghost({ ghost, model, u }) {
  if (!ghost) return null;
  if (ghost.mode === 'item') {
    const o = ghost.item;
    return (
      <g pointerEvents="none" opacity=".85">
        {wallDistances(model, o).map((g) => <g key={g.key}><path d={`M${g.a.x} ${g.a.y}L${g.b.x} ${g.b.y}`} stroke="var(--guide)" strokeWidth={u} strokeDasharray={`${3 * u} ${3 * u}`} /><text x={(g.a.x + g.b.x) / 2} y={(g.a.y + g.b.y) / 2} textAnchor="middle" dominantBaseline="central" fontSize={10.5 * u} fill="var(--guide-text)" stroke="var(--canvas)" strokeWidth={3.5 * u} style={{ paintOrder: 'stroke' }}>{Math.round(g.v)}</text></g>)}
        <g transform={`translate(${o.x + o.w / 2} ${o.y + o.h / 2}) rotate(${o.rot})`}>
          <PlanSymbol kind={o.kind} w={o.w} h={o.h} z={o.z} u={u} />
          <rect x={-o.w / 2} y={-o.h / 2} width={o.w} height={o.h} fill="var(--accent-weak)" stroke="var(--accent)" strokeWidth={1.6 * u} />
        </g>
      </g>
    );
  }
  if (ghost.mode === 'opening') {
    if (ghost.miss) return <g pointerEvents="none"><Pill x={ghost.miss.x} y={ghost.miss.y - 20 * u} u={u} text="Bir duvarın üzerine gelin" /></g>;
    const { wall, opening } = ghost;
    return (
      <g pointerEvents="none">
        <Opening o={opening} wall={wall} u={u} />
        <OpeningMeasures model={model} wall={wall} o={opening} u={u} />
        {ghost.clash && <Pill x={G.wallPoint(wall, opening.pos).x} y={G.wallPoint(wall, opening.pos).y} u={u} text="Burada başka kapı/pencere var" strong />}
      </g>
    );
  }
  return <g pointerEvents="none" opacity=".82"><GroupGhost group={ghost.group} u={u} /></g>;
}

function WallDraft({ draft, t, u }) {
  if (!draft || !draft.cur) return null;
  const cur = draft.cur;
  const parts = [];
  (cur.guides || []).forEach((g, i) => parts.push(<path key={'g' + i} d={`M${g.a.x} ${g.a.y}L${g.b.x} ${g.b.y}`} stroke="var(--guide)" strokeWidth={u} strokeDasharray={`${5 * u} ${4 * u}`} />));
  if (draft.last) {
    const a = draft.last;
    let b = cur;
    if (draft.typed) {
      const len = parseFloat(draft.typed.replace(',', '.')) || 0, d = dist(a, cur) > 0.5 ? G.unit(sub(cur, a)) : { x: 1, y: 0 };
      b = add(a, d, len);
    }
    const len = dist(a, b);
    if (len > 1) {
      const e = G.joinEdges(G.buildGraph([{ id: 'x', a, b, t }]))[0];
      if (e) parts.push(<path key="wp" d={pathOf(e.poly)} fill="var(--accent)" fillOpacity=".55" stroke="var(--accent)" strokeWidth={u} />);
      const ang = Math.round(((Math.atan2(-(b.y - a.y), b.x - a.x) * 180) / Math.PI + 360) % 360);
      parts.push(<Pill key="len" x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 22 * u} u={u} text={draft.typed ? `${draft.typed} cm, Enter ile çiz` : `${Math.round(len)} cm, ${ang % 180 === 0 ? 0 : ang}°`} strong />);
    }
    parts.push(<circle key="s" cx={a.x} cy={a.y} r={5 * u} fill="var(--accent)" />);
  }
  parts.push(<circle key="c" cx={cur.x} cy={cur.y} r={(cur.type === 'node' ? 9 : 5) * u} fill={cur.type === 'node' || cur.type === 'wall' ? 'var(--accent-weak)' : 'var(--handle)'} stroke="var(--accent)" strokeWidth={2 * u} />);
  return <g pointerEvents="none">{parts}</g>;
}

function PlanCanvas({ api, model, ui, sel, setSel, tool, setTool, actions, canvasRef, fitKey, coarse, mobile }) {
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
  const didFit = useRef(false);
  const [draft, setDraftS] = useState(null);
  const draftRef = useRef(null);
  const setDraft = (d) => { draftRef.current = d; setDraftS(d); };
  const [rect, setRect] = useState(null);
  const [hover, setHover] = useState(null);
  const L = useRef({});
  L.current = { p, ui, tool, sel, model, mobile };

  const fit = useCallback((sz, box) => {
    const s = sz || sizeRef.current; if (!s.w || !s.h) return;
    const cur = L.current, b = box || M.bounds(cur.p, cur.model.graph) || { cx: 250, cy: 200, w: 600, h: 450 };
    /* araç çubuğu, görünüm düğmeleri ve ölçü çizgileri için kenarlarda yer bırak */
    const ins = cur.mobile ? { l: 48, r: 48, t: 100, b: 140 } : s.w < 620 ? { l: 118, r: 50, t: 110, b: 90 } : { l: 150, r: 80, t: 110, b: 90 };
    const aw = Math.max(s.w - ins.l - ins.r, 80), ah = Math.max(s.h - ins.t - ins.b, 80);
    const k = clamp(Math.min(aw / Math.max(b.w, 200), ah / Math.max(b.h, 150)), 0.04, 3);
    setView({ k, x: ins.l + aw / 2 - b.cx * k, y: ins.t + ah / 2 - b.cy * k });
  }, []);
  const zoomAt = useCallback((f, cx, cy) => {
    const v = viewRef.current, k = clamp(v.k * f, 0.04, 8), wx = (cx - v.x) / v.k, wy = (cy - v.y) / v.k;
    setView({ k, x: cx - wx * k, y: cy - wy * k });
  }, []);

  /* araç değişince yarım kalan çizimi bırak */
  useEffect(() => { setDraft(null); setRect(null); if (tool.id !== 'place') setHover(null); gest.current = null; }, [tool.id]); // eslint-disable-line

  useLayoutEffect(() => {
    const el = wrap.current; if (!el) return undefined;
    const apply = () => {
      const r = el.getBoundingClientRect(), nw = Math.round(r.width), nh = Math.round(r.height), old = sizeRef.current;
      if (!nw || !nh || (nw === old.w && nh === old.h)) return;
      const ns = { w: nw, h: nh };
      sizeRef.current = ns; setSizeS(ns);
      if (!didFit.current) { didFit.current = true; fit(ns); } else if (old.w) {
        /* alan belirgin değişti (yan yana görünüm, panel açıldı): yeniden sığdır; küçük değişimde ortayı koru */
        if (Math.abs(nw - old.w) / old.w > 0.15) fit(ns);
        else { const v = viewRef.current; setView({ ...v, x: v.x + (nw - old.w) / 2, y: v.y + (nh - old.h) / 2 }); }
      }
    };
    apply();
    const ro = new ResizeObserver(apply); ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);
  useEffect(() => { if (didFit.current) fit(); }, [fitKey, fit]);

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
    const dn = (e) => { if (e.code === 'Space' && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName || '')) { e.preventDefault(); space.current = true; } };
    const up = (e) => { if (e.code === 'Space') space.current = false; };
    window.addEventListener('keydown', dn); window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); };
  }, []);

  const toWorld = (e) => {
    const r = svg.current.getBoundingClientRect(), v = viewRef.current;
    return { x: (e.clientX - r.left - v.x) / v.k, y: (e.clientY - r.top - v.y) / v.k };
  };
  const sp = (v, step = 5) => (L.current.ui.snap ? Math.round(v / step) * step : Math.round(v));
  const snapDraw = (pt, from, e, walls) => G.snapPoint(pt, walls || L.current.p.walls, { enabled: L.current.ui.snap && !(e && e.altKey), tol: clamp(12 / viewRef.current.k, 6, 30), grid: 5, from, ortho: !!(e && e.shiftKey) });
  const measureTargets = () => {
    const out = [];
    L.current.model.joined.forEach((e) => { out.push({ a: e.A.l, b: e.B.r, t: 0 }, { a: e.A.r, b: e.B.l, t: 0 }); });
    L.current.p.items.forEach((it) => { const c = G.corners(it); for (let i = 0; i < 4; i++) out.push({ a: c[i], b: c[(i + 1) % 4], t: 0 }); });
    return out;
  };

  /* ---------- duvar zinciri ---------- */
  const commitWall = (end) => {
    const d = draftRef.current;
    if (!d || !d.last) return;
    if (dist(d.last, end) < 5) { setDraft(null); return; }
    actions.addWall(d.last, end);
    if (end.type === 'node' || end.type === 'wall') setDraft(null);
    else setDraft({ last: { x: end.x, y: end.y }, cur: end, typed: '', n: (d.n || 0) + 1 });
  };
  const finishDraft = () => setDraft(null);

  /* ---------- yerleştirme ---------- */
  const ghost = useMemo(() => (tool.id === 'place' ? computeGhost(tool, hover, p, model, ui, view.k) : null), [tool, hover, p, model, ui, view.k]);
  const commitPlace = (g, keep) => {
    if (!g) return;
    if (g.mode === 'item') actions.commitItem(g.item, keep);
    else if (g.mode === 'opening') { if (!g.miss && !g.clash) actions.commitOpening(g.opening, keep); }
    else if (g.mode === 'group') actions.commitGroup(g.group);
  };

  useEffect(() => {
    canvasRef.current = {
      fit: (box) => fit(null, box),
      /* nokta görünür alanın dışındaysa oraya kaydır */
      reveal: (q) => { const v = viewRef.current, s = sizeRef.current, x = q.x * v.k + v.x, y = q.y * v.k + v.y; if (x < 90 || y < 90 || x > s.w - 90 || y > s.h - 120) setView({ ...v, x: s.w / 2 - q.x * v.k, y: s.h / 2 - q.y * v.k }); },
      center: () => { const v = viewRef.current, s = sizeRef.current; return { x: (s.w / 2 - v.x) / v.k, y: (s.h / 2 - v.y) / v.k }; },
      key: (e) => {
        const cur = L.current, key = e.key, kl = key.toLowerCase();
        if (cur.tool.id === 'wall') {
          const d = draftRef.current;
          if (d && d.last) {
            if (/^[0-9]$/.test(key) || ((key === ',' || key === '.') && d.typed && !/[.,]/.test(d.typed))) { if ((d.typed || '').length < 6) setDraft({ ...d, typed: (d.typed || '') + key }); return true; }
            if (key === 'Backspace') { setDraft({ ...d, typed: (d.typed || '').slice(0, -1) }); return true; }
            if (key === 'Enter') {
              const len = parseFloat((d.typed || '').replace(',', '.'));
              if (len >= 5) {
                const dir = d.cur && dist(d.last, d.cur) > 0.5 ? G.unit(sub(d.cur, d.last)) : { x: 1, y: 0 };
                const end = add(d.last, dir, Math.min(len, 5000));
                actions.addWall(d.last, end);
                setDraft({ last: end, cur: { ...end, type: 'free', guides: [] }, typed: '', n: (d.n || 0) + 1 });
              } else finishDraft();
              return true;
            }
            if (key === 'Escape') { if (d.typed) setDraft({ ...d, typed: '' }); else finishDraft(); return true; }
          }
        }
        if (cur.tool.id === 'place') {
          if (kl === 'r') { setTool({ ...cur.tool, ...(cur.tool.mode === 'group' ? (() => { const b = M.bounds(cur.tool.group); return { group: M.rotateGroup(cur.tool.group, b.cx, b.cy, 90) }; })() : cur.tool.mode === 'item' ? { rot: ((cur.tool.rot || 0) + 90) % 360, lockRot: true } : { flipSide: !cur.tool.flipSide }) }); return true; }
          if (kl === 'x') { setTool({ ...cur.tool, ...(cur.tool.mode === 'group' ? (() => { const b = M.bounds(cur.tool.group); return { group: M.mirrorGroup(cur.tool.group, b.cx) }; })() : cur.tool.mode === 'opening' ? { flipSide: !cur.tool.flipSide } : {}) }); return true; }
          if (kl === 'f' && cur.tool.mode === 'opening') { setTool({ ...cur.tool, flipHinge: !cur.tool.flipHinge }); return true; }
        }
        if ((cur.tool.id === 'measure' || cur.tool.id === 'room') && key === 'Escape' && draftRef.current) { setDraft(null); return true; }
        return false;
      },
    };
    return () => { canvasRef.current = null; };
  });

  const onDown = (e) => {
    if (e.pointerType === 'mouse' && e.button > 1) return;
    if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
    try { svg.current.setPointerCapture(e.pointerId); } catch (err) { /* yoksay */ }
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const v = viewRef.current;
    if (pts.current.size === 2) {
      api.end(); setRect(null);
      const [a, b] = [...pts.current.values()];
      const r = svg.current.getBoundingClientRect(), mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
      gest.current = { type: 'pinch', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, v0: v, wx: (mx - v.x) / v.k, wy: (my - v.y) / v.k };
      return;
    }
    if (pts.current.size > 2) return;
    const cur = L.current;
    const el = e.target.closest ? e.target.closest('[data-kind]') : null;
    const kind = el && el.dataset.kind, id = el && el.dataset.id;
    const pt = toWorld(e);
    const base = { sx: e.clientX, sy: e.clientY, pt, moved: false };
    if (e.button === 1 || cur.tool.id === 'hand' || space.current) { gest.current = { ...base, type: 'pan', v0: v }; return; }
    if (cur.tool.id === 'place') { setHover(pt); gest.current = { ...base, type: 'place' }; return; }
    if (cur.tool.id === 'wall') {
      const d = draftRef.current;
      if (!d || !d.last) { const s = snapDraw(pt, null, e); setDraft({ last: { x: s.x, y: s.y }, cur: s, typed: '', n: 0 }); gest.current = { ...base, type: 'walldraw', fresh: true }; } else gest.current = { ...base, type: 'walldraw', fresh: false };
      return;
    }
    if (cur.tool.id === 'room') { const a = snapDraw(pt, null, e); gest.current = { ...base, type: 'room', a }; setRect({ a, b: a, kind: 'room' }); return; }
    if (cur.tool.id === 'measure') {
      const d = draftRef.current;
      const s = snapDraw(pt, d ? d.last : null, e, measureTargets());
      if (!d) { setDraft({ last: s, cur: s, measure: true }); gest.current = { ...base, type: 'measure', fresh: true }; } else gest.current = { ...base, type: 'measure', fresh: false };
      return;
    }
    if (cur.tool.id === 'text') { gest.current = { ...base, type: 'text' }; return; }
    if (kind === 'handle') {
      api.mark();
      gest.current = { ...base, type: 'handle', h: el.dataset.h, id, base: cur.p };
      return;
    }
    if (kind && kind !== 'floor') {
      const ids = (cur.sel && cur.sel.ids) || [];
      if (e.shiftKey || e.ctrlKey || e.metaKey) {
        const next = ids.includes(id) ? ids.filter((x) => x !== id) : ids.concat(id);
        setSel(next.length ? { ids: next } : null);
        gest.current = null; return;
      }
      api.mark();
      if (ids.length > 1 && ids.includes(id)) { gest.current = { ...base, type: 'group', ids, base: cur.p, tapId: id }; return; }
      setSel({ ids: [id] });
      gest.current = { ...base, type: kind, id, base: cur.p };
      return;
    }
    if (e.shiftKey) { gest.current = { ...base, type: 'marquee' }; setRect({ a: pt, b: pt, kind: 'marquee' }); return; }
    gest.current = { ...base, type: 'pan', v0: v, tap: true, onFloor: kind === 'floor' || cur.model.rooms.some((r) => G.insideRoom(pt, r)) };
  };

  const onMove = (e) => {
    if (pts.current.has(e.pointerId)) pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gest.current, cur = L.current;
    const pt = toWorld(e);
    if (coordEl.current) coordEl.current.textContent = `X ${Math.round(pt.x)}  Y ${Math.round(pt.y)} cm`;
    if (cur.tool.id === 'place' && (!g || g.type === 'place')) { setHover(pt); return; }
    if (cur.tool.id === 'wall' && (!g || g.type === 'walldraw')) {
      const d = draftRef.current;
      const s = snapDraw(pt, d && d.last, e);
      setDraft(d ? { ...d, cur: s } : { last: null, cur: s });
      if (g && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) > 8) g.moved = true;
      return;
    }
    if (cur.tool.id === 'measure' && (!g || g.type === 'measure')) {
      const d = draftRef.current;
      if (d) setDraft({ ...d, cur: snapDraw(pt, d.last, e, measureTargets()) });
      if (g && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) > 8) g.moved = true;
      return;
    }
    if (!g) return;
    if (g.type === 'pinch') {
      if (pts.current.size < 2) return;
      const [a, b] = [...pts.current.values()], r = svg.current.getBoundingClientRect();
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
      const k = clamp((g.v0.k * d) / g.d0, 0.04, 8);
      setView({ k, x: mx - g.wx * k, y: my - g.wy * k });
      return;
    }
    if (!g.moved && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < (coarse ? 6 : 3)) return;
    g.moved = true;
    if (g.type === 'pan') { setView({ ...g.v0, x: g.v0.x + e.clientX - g.sx, y: g.v0.y + e.clientY - g.sy }); return; }
    if (g.type === 'room') { setRect({ a: g.a, b: snapDraw(pt, null, e), kind: 'room' }); return; }
    if (g.type === 'marquee') { setRect({ a: g.pt, b: pt, kind: 'marquee' }); return; }
    const k = viewRef.current.k, tol = clamp(12 / k, 5, 26);
    const dx = pt.x - g.pt.x, dy = pt.y - g.pt.y;
    const base = g.base;
    if (!base) return;
    if (g.type === 'item') {
      const it = base.items.find((o) => o.id === g.id); if (!it || it.lock) return;
      let next = { ...it, x: sp(it.x + dx), y: sp(it.y + dy) };
      if (cur.ui.snap && !e.altKey) next = M.snapItem(next, base.walls, tol, true);
      api.live({ ...base, items: base.items.map((o) => (o.id === it.id ? next : o)) });
      return;
    }
    if (g.type === 'opening') {
      const o = base.openings.find((q) => q.id === g.id); if (!o) return;
      const home = base.walls.find((w) => w.id === o.wall);
      const near = G.nearestWall(base.walls, pt); if (!near) return;
      const w = near.wall;
      let pos, side = o.side;
      if (w.id === home.id) pos = o.pos + dot({ x: dx, y: dy }, G.wallDir(w));
      else { pos = near.q.u; side = dot(sub(pt, near.q), G.nL(G.wallDir(w))) >= 0 ? 1 : -1; }
      const next = M.fixOpening(w, { ...o, wall: w.id, pos: sp(pos), side });
      api.live({ ...base, openings: base.openings.map((q) => (q.id === o.id ? next : q)) });
      return;
    }
    if (g.type === 'wall') {
      const w = base.walls.find((q) => q.id === g.id); if (!w) return;
      api.live(M.dragWall(base, w.id, sp(dot({ x: dx, y: dy }, G.nL(G.wallDir(w))))));
      return;
    }
    if (g.type === 'measure') {
      api.live({ ...base, measures: base.measures.map((m) => (m.id === g.id ? { ...m, a: { x: sp(m.a.x + dx), y: sp(m.a.y + dy) }, b: { x: sp(m.b.x + dx), y: sp(m.b.y + dy) } } : m)) });
      return;
    }
    if (g.type === 'text') { api.live({ ...base, texts: base.texts.map((m) => (m.id === g.id ? { ...m, x: sp(m.x + dx), y: sp(m.y + dy) } : m)) }); return; }
    if (g.type === 'group') {
      const ids = g.ids.filter((id) => !base.items.some((i) => i.id === id && i.lock));
      const grp = M.pickGroup(base, ids);
      let mx = sp(dx), my = sp(dy);
      if (cur.ui.snap && grp.walls.length) { const s = M.snapGroup(grp, base.walls.filter((w) => !ids.includes(w.id)), mx, my, tol); mx = s.dx; my = s.dy; }
      api.live(M.replaceGroup(base, M.moveGroup(grp, mx, my)));
      return;
    }
    if (g.type === 'handle') {
      const h = g.h;
      if (h === 'wa' || h === 'wb') {
        const w = base.walls.find((q) => q.id === g.id); if (!w) return;
        const node = h === 'wa' ? w.a : w.b, other = h === 'wa' ? w.b : w.a;
        const free = base.walls.filter((q) => !(dist(q.a, node) < 3 || dist(q.b, node) < 3));
        const s = snapDraw(pt, other, e, free);
        if (dist(s, other) < 10) return;
        api.live(M.dragNode(base, node, { x: s.x, y: s.y }));
        return;
      }
      if (h === 'ma' || h === 'mb') {
        const s = snapDraw(pt, null, e, measureTargets());
        api.live({ ...base, measures: base.measures.map((m) => (m.id === g.id ? { ...m, [h === 'ma' ? 'a' : 'b']: { x: s.x, y: s.y } } : m)) });
        return;
      }
      if (h === 'o0' || h === 'o1') {
        const o = base.openings.find((q) => q.id === g.id), w = o && base.walls.find((q) => q.id === o.wall); if (!w) return;
        const len = G.wallLen(w), v = clamp(sp(dot(sub(pt, w.a), G.wallDir(w))), 0, len);
        let a = o.pos - o.w / 2, b = o.pos + o.w / 2;
        if (h === 'o0') a = Math.min(v, b - 30); else b = Math.max(v, a + 30);
        api.live({ ...base, openings: base.openings.map((q) => (q.id === o.id ? { ...q, w: b - a, pos: (a + b) / 2 } : q)) });
        return;
      }
      const it = base.items.find((o) => o.id === g.id); if (!it) return;
      const cx = it.x + it.w / 2, cy = it.y + it.h / 2, th = (it.rot * Math.PI) / 180, c = Math.cos(th), sn = Math.sin(th);
      if (h === 'rot') {
        let ang = (Math.atan2(pt.y - cy, pt.x - cx) * 180) / Math.PI + 90;
        ang = ((Math.round(cur.ui.snap && !e.altKey ? Math.round(ang / 15) * 15 : ang) % 360) + 360) % 360;
        api.live({ ...base, items: base.items.map((o) => (o.id === it.id ? { ...o, rot: ang } : o)) });
        return;
      }
      const sx = h.includes('e') ? 1 : -1, sy = h.includes('s') ? 1 : -1;
      const ddx = pt.x - cx, ddy = pt.y - cy, lx = ddx * c + ddy * sn, ly = -ddx * sn + ddy * c;
      const ox = (-sx * it.w) / 2, oy = (-sy * it.h) / 2;
      let nw = clamp(sp(sx * (lx - ox)), 10, 2000), nh = clamp(sp(sy * (ly - oy)), 10, 2000);
      if (e.shiftKey) { const f = Math.max(nw / it.w, nh / it.h); nw = Math.round(it.w * f); nh = Math.round(it.h * f); }
      const lcx = ox + (sx * nw) / 2, lcy = oy + (sy * nh) / 2;
      const wx = cx + lcx * c - lcy * sn, wy = cy + lcx * sn + lcy * c;
      api.live({ ...base, items: base.items.map((o) => (o.id === it.id ? { ...o, w: nw, h: nh, x: Math.round((wx - nw / 2) * 2) / 2, y: Math.round((wy - nh / 2) * 2) / 2 } : o)) });
    }
  };

  const onUp = (e) => {
    const had = pts.current.delete(e.pointerId);
    try { svg.current.releasePointerCapture(e.pointerId); } catch (err) { /* yoksay */ }
    const g = gest.current; if (!had || !g) return;
    if (g.type === 'pinch') { if (pts.current.size < 2) gest.current = null; return; }
    gest.current = null;
    const cancelled = e.type === 'pointercancel';
    const cur = L.current;
    if (g.type === 'place') {
      if (!cancelled) { const pt = toWorld(e); commitPlace(computeGhost(cur.tool, pt, cur.p, cur.model, cur.ui, viewRef.current.k), e.shiftKey); }
      if (e.pointerType !== 'mouse') setHover(null);
      return;
    }
    if (g.type === 'walldraw') {
      if (cancelled || (g.fresh && !g.moved)) return;
      const d = draftRef.current;
      if (d && d.last) commitWall(snapDraw(toWorld(e), d.last, e));
      return;
    }
    if (g.type === 'measure' && draftRef.current) {
      if (cancelled || (g.fresh && !g.moved)) return;
      const d = draftRef.current, end = snapDraw(toWorld(e), d.last, e, measureTargets());
      if (dist(d.last, end) >= 3) actions.addMeasure(d.last, end);
      setDraft(null);
      return;
    }
    if (g.type === 'text' && !g.base) { if (!cancelled && !g.moved) actions.addText(g.pt); return; }
    if (g.type === 'room') {
      setRect(null);
      if (cancelled) return;
      const b = snapDraw(toWorld(e), null, e);
      const w = Math.abs(b.x - g.a.x), h = Math.abs(b.y - g.a.y);
      if (w >= 60 && h >= 60) actions.addRoom(Math.min(g.a.x, b.x), Math.min(g.a.y, b.y), w, h);
      else if (w + h > 20) actions.toast('Oda en az 60 × 60 cm olmalı');
      return;
    }
    if (g.type === 'marquee') {
      setRect(null);
      const b = toWorld(e), x0 = Math.min(g.pt.x, b.x), x1 = Math.max(g.pt.x, b.x), y0 = Math.min(g.pt.y, b.y), y1 = Math.max(g.pt.y, b.y);
      const inside = (q) => q.x >= x0 && q.x <= x1 && q.y >= y0 && q.y <= y1;
      const found = [...cur.p.walls.filter((w) => inside(w.a) && inside(w.b)), ...cur.p.items.filter((i) => inside({ x: i.x + i.w / 2, y: i.y + i.h / 2 })), ...cur.p.texts.filter(inside), ...cur.p.measures.filter((m) => inside(m.a) && inside(m.b))].map((v) => v.id);
      const prev = (cur.sel && cur.sel.ids) || [];
      const all = [...new Set(prev.concat(found))];
      setSel(all.length ? { ids: all } : null);
      return;
    }
    if (g.type === 'pan') { if (g.tap && !g.moved && !cancelled) setSel(g.onFloor ? { room: g.pt } : null); return; }
    if (g.type === 'group' && !g.moved) setSel({ ids: [g.tapId] });
    api.end();
  };

  const onDrop = (e) => {
    e.preventDefault();
    const t = e.dataTransfer.getData('text/plain'); if (!t) return;
    actions.dropAt(t, toWorld(e));
  };
  const onDouble = (e) => {
    if (tool.id === 'wall') { finishDraft(); return; }
    if (tool.id !== 'select') return;
    const el = e.target.closest ? e.target.closest('[data-kind]') : null;
    if (!el || el.dataset.kind === 'floor') { const pt = toWorld(e); if (model.rooms.some((r) => G.insideRoom(pt, r))) actions.editRoom(pt); }
  };

  const k = view.k, u = 1 / k;
  const [minor, major] = GRID_STEPS.find(([m]) => m * k >= 14) || GRID_STEPS[GRID_STEPS.length - 1];
  const gx = -view.x / k, gy = -view.y / k, gw = size.w / k, gh = size.h / k;
  const bar = NICE.find((nn) => nn * k >= 70) || NICE[NICE.length - 1];
  const empty = M.isEmpty(p);

  const toolBtn = (label, onClick, icon) => <button className="chip" onClick={onClick}>{icon && <Icon n={icon} size={14} />}{label}</button>;
  let hint = null;
  if (tool.id === 'wall') hint = (<><span>{draft && draft.last ? (coarse ? 'Sonraki köşeye dokunun' : 'Sonraki köşeye tıklayın. Uzunluk için sayı yazıp Enter, serbest açı için Alt.') : (coarse ? 'Duvarın başlayacağı yere dokunun' : 'Duvarın başlayacağı noktaya tıklayın. Shift duvarı düz tutar.')}</span><label className="hint-field">Kalınlık<select value={p.wallT} onChange={(e) => actions.setDefaultThickness(+e.target.value)}>{[...new Set([8, 10, 15, 20, 25, 30, p.wallT])].sort((a, b) => a - b).map((v) => <option key={v} value={v}>{v} cm</option>)}</select></label>{toolBtn(draft && draft.last ? 'Bitir' : 'Kapat', () => (draft && draft.last ? finishDraft() : setTool({ id: 'select' })), 'check')}</>);
  else if (tool.id === 'room') hint = (<><span>Odanın bir köşesinden karşı köşesine sürükleyin. Mevcut çiziminiz korunur.</span>{toolBtn('Kapat', () => setTool({ id: 'select' }), 'x')}</>);
  else if (tool.id === 'measure') hint = (<><span>{draft ? 'İkinci noktayı seçin' : 'Ölçmek istediğiniz ilk noktayı seçin'}</span>{toolBtn('Kapat', () => setTool({ id: 'select' }), 'x')}</>);
  else if (tool.id === 'text') hint = (<><span>Yazının duracağı yere tıklayın</span>{toolBtn('Kapat', () => setTool({ id: 'select' }), 'x')}</>);
  else if (tool.id === 'place' && tool.mode === 'opening') {
    const list = MP.OPENINGS.filter((o) => o.type === tool.type);
    hint = (<><label className="hint-field">{tool.type === 'door' ? 'Kapı' : 'Pencere'}<select value={tool.style} onChange={(e) => actions.startOpening(tool.type + ':' + e.target.value)}>{list.map((o) => <option key={o.style} value={o.style}>{o.name}, {o.w} cm</option>)}</select></label><span>{walls0(p) ? 'Önce bir duvar çizin' : coarse ? 'Duvarın üzerine dokunun' : 'Duvara tıklayın. İmleçle açılış yönünü seçin.'}</span>{tool.type === 'door' && toolBtn('Menteşe (F)', () => setTool({ ...tool, flipHinge: !tool.flipHinge }), 'hinge')}{toolBtn('Yön (X)', () => setTool({ ...tool, flipSide: !tool.flipSide }), 'swap')}{toolBtn('Bitir', () => setTool({ id: 'select' }), 'check')}</>);
  } else if (tool.id === 'place') {
    hint = (<><span><b>{tool.label}</b> {coarse ? 'için planda bir yere dokunun' : 'için plana tıklayın. Shift ile art arda ekleyin.'}</span>
      {toolBtn('Döndür (R)', () => canvasRef.current && canvasRef.current.key({ key: 'r' }), 'rotate')}
      {tool.mode === 'group' && toolBtn('Aynala (X)', () => canvasRef.current && canvasRef.current.key({ key: 'x' }), 'mirror')}
      {tool.mode === 'group' && toolBtn('Boş yere koy', () => actions.commitGroupAside(tool.group), 'plus')}
      {toolBtn('Vazgeç', () => setTool({ id: 'select' }), 'x')}</>);
  }

  return (
    <div className="pane plan" ref={wrap} onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
      <svg ref={svg} className={`plan-svg tool-${tool.id}`} width="100%" height="100%" role="application" aria-label="2D plan çizimi"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onDoubleClick={onDouble}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse' && !gest.current) { setHover(null); const d = draftRef.current; if (d && !d.last) setDraft(null); } }}>
        <defs>
          <pattern id={`gm${gid}`} width={minor} height={minor} patternUnits="userSpaceOnUse"><path d={`M${minor} 0H0V${minor}`} fill="none" stroke="var(--grid)" strokeWidth={u} /></pattern>
          <pattern id={`gM${gid}`} width={major} height={major} patternUnits="userSpaceOnUse"><path d={`M${major} 0H0V${major}`} fill="none" stroke="var(--grid-major)" strokeWidth={u} /></pattern>
        </defs>
        <g transform={`translate(${view.x} ${view.y}) scale(${k})`}>
          {ui.grid && <><rect x={gx} y={gy} width={gw} height={gh} fill={`url(#gm${gid})`} pointerEvents="none" /><rect x={gx} y={gy} width={gw} height={gh} fill={`url(#gM${gid})`} pointerEvents="none" /></>}
          <PlanContent p={p} model={model} k={k} layers={p.layers} dims={ui.dims} />
          {tool.id === 'select' && <Overlay p={p} model={model} sel={sel} u={u} k={k} dims={ui.dims} coarse={coarse} />}
          {ghost && <Ghost ghost={ghost} model={model} u={u} />}
          {tool.id === 'wall' && <WallDraft draft={draft} t={p.wallT} u={u} />}
          {tool.id === 'measure' && draft && draft.cur && (
            <g pointerEvents="none">
              {dist(draft.last, draft.cur) > 1 && <Dim a={draft.last} b={draft.cur} n={G.nL(G.unit(sub(draft.cur, draft.last)))} off={0} text={`${f1(dist(draft.last, draft.cur))} cm`} u={u} strong />}
              <circle cx={draft.cur.x} cy={draft.cur.y} r={5 * u} fill="var(--accent-weak)" stroke="var(--accent)" strokeWidth={2 * u} />
            </g>
          )}
          {rect && (() => {
            const x = Math.min(rect.a.x, rect.b.x), y = Math.min(rect.a.y, rect.b.y), w = Math.abs(rect.b.x - rect.a.x), h = Math.abs(rect.b.y - rect.a.y);
            return (
              <g pointerEvents="none">
                <rect x={x} y={y} width={w} height={h} fill="var(--accent-weak)" stroke="var(--accent)" strokeWidth={(rect.kind === 'room' ? p.wallT * k : 1.4) * u} strokeOpacity={rect.kind === 'room' ? 0.55 : 1} strokeDasharray={rect.kind === 'room' ? undefined : `${5 * u} ${4 * u}`} />
                {rect.kind === 'room' && w > p.wallT && h > p.wallT && <Pill x={x + w / 2} y={y + h / 2} u={u} text={`iç ${f1(Math.round(w - p.wallT))} × ${f1(Math.round(h - p.wallT))} cm, ${area2((w - p.wallT) * (h - p.wallT))} m²`} strong />}
              </g>
            );
          })()}
        </g>
      </svg>
      <div className="hud hud-bl">
        <div className="scalebar" style={{ width: bar * k }}><i /><span>{bar >= 100 ? `${bar / 100} m` : `${bar} cm`}</span></div>
        <span className="coord" ref={coordEl} aria-hidden="true">X 0  Y 0 cm</span>
      </div>
      <div className="hud hud-br glass" role="group" aria-label="Yakınlaştırma">
        <button className="ibtn" onClick={() => zoomAt(1 / 1.25, size.w / 2, size.h / 2)} aria-label="Uzaklaştır" data-tip="Uzaklaştır"><Icon n="minus" size={18} /></button>
        <button className="zoom-val" onClick={() => zoomAt(1 / viewRef.current.k, size.w / 2, size.h / 2)} aria-label="Yakınlaştırmayı yüzde yüz yap" data-tip="%100">%{Math.round(k * 100)}</button>
        <button className="ibtn" onClick={() => zoomAt(1.25, size.w / 2, size.h / 2)} aria-label="Yakınlaştır" data-tip="Yakınlaştır"><Icon n="plus" size={18} /></button>
        <span className="vsep" />
        <button className="ibtn" onClick={() => fit()} aria-label="Plana sığdır" data-tip="Sığdır (0)"><Icon n="fit" size={18} /></button>
      </div>
      {hint && <div className="hintbar glass" role="status">{hint}</div>}
      {empty && tool.id === 'select' && (
        <div className="empty-card glass">
          <b>Planınız boş</b>
          <p>Duvarları tek tek çizebilir, dikdörtgen oda sürükleyebilir ya da hazır bir şablonla başlayabilirsiniz.</p>
          <div><button className="btn primary" onClick={() => setTool({ id: 'wall' })}><Icon n="wall" size={18} />Duvar çiz</button><button className="btn" onClick={() => setTool({ id: 'room' })}><Icon n="room" size={18} />Oda çiz</button><button className="btn" onClick={actions.showTemplates}><Icon n="plan" size={18} />Şablonlar</button></div>
        </div>
      )}
    </div>
  );
}
const walls0 = (p) => !p.walls.length;

Object.assign(UI, { PlanCanvas, GroupGhost, openingGaps, computeGhost });
})();
