/* Mikro Plan · uygulama: durum, kayıt, komutlar ve yerleşim */
(function () {
'use strict';
const { useState, useEffect, useRef, useMemo, useCallback } = React;
const { createRoot } = ReactDOM;
const MP = window.MP, G = MP.geo, M = MP.model, UI = MP.ui;
const {
  Icon, Logo, PlanCanvas, Scene3D, LibraryPanel, Inspector, ViewPanel, Menu, MenuItem, IncomingDialog, ConfirmDialog, PromptDialog, MetrajDialog, ProjectsDialog, ShortcutsDialog,
  useStore, useMedia, exporter, area2, computeGhost,
} = UI;

/* ---------- tarayıcıda saklama ---------- */
const KEY = 'mikroplan.v3';          /* açık plan */
const OLD_KEY = 'mikroplan';         /* önceki sürümün kaydı: okunur, asla silinmez */
const UI_KEY = 'mikroplan.ui.v2';
const LIB_KEY = 'mikroplan.library.v1';
const BLOCK_KEY = 'mikroplan.blocks.v1';
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
};
const parse = (s) => { try { return JSON.parse(s); } catch (e) { return null; } };

let bootNotice = null;
function loadProject() {
  const raw = ls.get(KEY);
  if (raw) {
    const m = M.migrate(parse(raw));
    if (m) return m;
    ls.set(KEY + '.bozuk', raw);
    bootNotice = 'Kayıtlı plan okunamadı. Ham hali tarayıcıda yedek olarak saklandı.';
  }
  const old = ls.get(OLD_KEY);
  if (old) {
    const m = M.migrate(parse(old));
    if (m) { bootNotice = 'Önceki planınız yeni sürüme aktarıldı. Eski kaydınız da yerinde duruyor.'; return m; }
  }
  return M.blank('Yeni Plan');
}
const DEF_UI = { theme: 'auto', snap: true, grid: true, dims: true, view: '2d', walls3d: 'auto', fav: [], recent: [] };
function loadUi() {
  const v = { ...DEF_UI, ...(parse(ls.get(UI_KEY)) || {}) };
  if (!['2d', '3d', 'split'].includes(v.view)) v.view = '2d';
  if (!['auto', 'full', 'low'].includes(v.walls3d)) v.walls3d = 'auto';
  if (!Array.isArray(v.fav)) v.fav = [];
  if (!Array.isArray(v.recent)) v.recent = [];
  return v;
}
function loadLibrary() {
  const list = parse(ls.get(LIB_KEY));
  return (Array.isArray(list) ? list : []).map((e) => { const data = e && M.migrate(e.data); return data ? { id: String(e.id), name: String(e.name || data.name), at: Number(e.at) || Date.now(), auto: !!e.auto, data } : null; }).filter(Boolean);
}
function loadBlocks() {
  const list = parse(ls.get(BLOCK_KEY));
  return (Array.isArray(list) ? list : []).filter((b) => b && b.group && Array.isArray(b.group.walls) && Array.isArray(b.group.items))
    .map((b) => ({ id: String(b.id), name: String(b.name || 'Parça'), group: { ...M.emptyGroup(), ...b.group } }));
}
/* en fazla 12 otomatik yedek; yer kalmazsa en eski otomatik yedekler bırakılır */
function pushBackup(list, project, auto) {
  const data = JSON.parse(JSON.stringify(project));
  const same = list[0] && JSON.stringify(list[0].data) === JSON.stringify(data);
  let next = same ? [{ ...list[0], at: Date.now(), auto: list[0].auto && auto }, ...list.slice(1)] : [{ id: M.uid(), name: project.name, at: Date.now(), auto, data }, ...list];
  let autos = 0;
  next = next.filter((e) => !e.auto || ++autos <= 12);
  while (!ls.set(LIB_KEY, JSON.stringify(next))) {
    let drop = -1;
    for (let i = next.length - 1; i > 0; i--) if (next[i].auto) { drop = i; break; }
    if (drop < 0) return null;
    next = next.filter((_, i) => i !== drop);
  }
  return next;
}

const projectFromGroup = (name, group, extra) => {
  const b = M.bounds(group);
  const g = b ? M.moveGroup(group, -Math.round(b.x0), -Math.round(b.y0)) : group;
  return { ...M.insertGroup(M.blank(name), g).p, ...extra };
};
const groupOfProject = (q) => ({ walls: q.walls, openings: q.openings, items: q.items, rooms: q.rooms, texts: q.texts, measures: q.measures });

const TOOLS = [
  { id: 'select', i: 'select', l: 'Seç', k: 'V' },
  { id: 'wall', i: 'wall', l: 'Duvar', k: 'W' },
  { id: 'room', i: 'room', l: 'Oda', k: 'M' },
  { id: 'door', i: 'door', l: 'Kapı', k: 'K' },
  { id: 'window', i: 'window', l: 'Pencere', k: 'P' },
  { id: 'measure', i: 'ruler', l: 'Ölçü', k: 'O' },
  { id: 'text', i: 'text', l: 'Yazı', k: 'T' },
  { id: 'hand', i: 'move', l: 'Kaydır', k: 'H' },
];
const VIEWS = [{ v: '2d', l: '2D plan', i: 'plan' }, { v: '3d', l: '3D', i: 'cube' }, { v: 'split', l: 'Yan yana', i: 'split' }];

function App() {
  const api = useStore(loadProject);
  const p = api.p;
  const [ui, setUiS] = useState(loadUi);
  const setUi = useCallback((patch) => setUiS((u) => ({ ...u, ...(typeof patch === 'function' ? patch(u) : patch) })), []);
  const [tool, setTool] = useState({ id: 'select' });
  const [sel, setSel] = useState(null);
  const [toastS, setToastS] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [libTab, setLibTab] = useState('items');
  const [fitKey, setFitKey] = useState(0);
  const [save, setSave] = useState('saved');
  const [dialog, setDialog] = useState(null);
  const [library, setLibrary] = useState(loadLibrary);
  const [blocks, setBlocks] = useState(loadBlocks);
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const searchRef = useRef(null);
  const importRef = useRef(null);
  const toastT = useRef(0);
  const clip = useRef(null);
  const lastOpening = useRef({ door: 'single', window: 'double' });
  const mobile = useMedia('(max-width: 1023px)');
  const coarse = useMedia('(pointer: coarse)');
  const sysDark = useMedia('(prefers-color-scheme: dark)');
  const theme = ui.theme === 'auto' ? (sysDark ? 'dark' : 'light') : ui.theme;
  const view = ui.view;

  /* ---------- türetilen veriler ---------- */
  const graph = useMemo(() => G.buildGraph(p.walls), [p.walls]);
  const joined = useMemo(() => G.joinEdges(graph), [graph]);
  const rooms = useMemo(() => M.computeRooms(p, graph), [graph, p.rooms, p.items]); // eslint-disable-line
  const model = useMemo(() => ({ graph, joined, rooms }), [graph, joined, rooms]);
  const checks = useMemo(() => M.checks(p, rooms), [p.walls, p.openings, p.items, rooms]); // eslint-disable-line
  const totalNet = rooms.reduce((s, r) => s + r.net, 0);

  const selV = useMemo(() => {
    if (!sel) return null;
    if (sel.room) return rooms.some((r) => G.insideRoom(sel.room, r)) ? sel : null;
    const alive = new Set([p.walls, p.openings, p.items, p.texts, p.measures].flatMap((l) => l.map((v) => v.id)));
    const ids = (sel.ids || []).filter((id) => alive.has(id));
    if (!ids.length) return null;
    return ids.length === sel.ids.length ? sel : { ids };
  }, [sel, p, rooms]);
  const selRoom = selV && selV.room ? rooms.find((r) => G.insideRoom(selV.room, r)) : null;
  const ids = (selV && selV.ids) || [];
  const one = ids.length === 1 ? ids[0] : null;
  const oneItem = one && p.items.find((v) => v.id === one);
  const oneOpening = one && p.openings.find((v) => v.id === one);
  const oneWall = one && p.walls.find((v) => v.id === one);

  const toast = useCallback((msg, act) => {
    setToastS({ msg, act, n: Date.now() }); clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToastS(null), act ? 7000 : 3200);
  }, []);
  const undoAct = { label: 'Geri al', fn: () => api.undo() };

  /* ---------- tema, ayarlar, kayıt ---------- */
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', theme === 'dark' ? '#101012' : '#f5f5f7');
  }, [theme]);
  useEffect(() => { ls.set(UI_KEY, JSON.stringify(ui)); }, [ui]);
  const dirty = useRef(false);
  const firstSave = useRef(true);
  useEffect(() => {
    if (firstSave.current) { firstSave.current = false; if (!bootNotice) return undefined; }
    dirty.current = true; setSave('saving');
    const t = setTimeout(() => { const ok = ls.set(KEY, JSON.stringify(api.p)); dirty.current = !ok; setSave(ok ? 'saved' : 'error'); }, 300);
    return () => clearTimeout(t);
  }, [p]); // eslint-disable-line
  useEffect(() => {
    const flush = () => { if (dirty.current) dirty.current = !ls.set(KEY, JSON.stringify(api.p)); };
    const vis = () => { if (document.visibilityState === 'hidden') flush(); };
    window.addEventListener('pagehide', flush); document.addEventListener('visibilitychange', vis);
    return () => { window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', vis); };
  }, []); // eslint-disable-line
  useEffect(() => { if (bootNotice) toast(bootNotice); }, [toast]);

  /* ---------- komutlar ---------- */
  const closeSheet = () => setSheet(null);
  const show2d = () => { if (ui.view === '3d') setUi({ view: '2d' }); };
  const refit = () => setFitKey((n) => n + 1);
  const remember = (kind) => { if (kind !== 'box' && kind !== 'cyl') setUi((u) => ({ recent: [kind, ...u.recent.filter((k) => k !== kind)].slice(0, 9) })); };

  const startTool = (id) => {
    if (id === 'door' || id === 'window') { startOpening(id + ':' + lastOpening.current[id]); return; }
    if (id !== 'select' && id !== 'hand') { setSel(null); show2d(); }
    setTool({ id }); closeSheet();
  };
  const startOpening = (key) => {
    const [type, style] = key.split(':');
    const def = MP.openingDef({ type, style });
    lastOpening.current[def.type] = def.style;
    show2d(); closeSheet(); setSel(null);
    if (!api.p.walls.length) { setTool({ id: 'wall' }); toast('Kapı ve pencere duvara yerleşir. Önce duvarlarınızı çizin.'); return; }
    setTool((t) => ({ id: 'place', mode: 'opening', type: def.type, style: def.style, w: def.w, flipSide: t.mode === 'opening' && t.flipSide, flipHinge: t.mode === 'opening' && t.flipHinge }));
  };

  const commitItem = (item, keep) => {
    const it = { ...item, id: M.uid() };
    api.set((pp) => ({ ...pp, items: M.sortItems(pp.items.concat(it)) }));
    remember(it.kind);
    if (!keep) { setTool({ id: 'select' }); setSel({ ids: [it.id] }); }
  };
  const addItemDirect = (kind, extra) => {
    const room = rooms.slice().sort((a, b) => b.net - a.net)[0];
    const b = M.bounds(api.p, graph);
    const c = room ? room.label : b ? { x: b.cx, y: b.cy } : { x: 250, y: 200 };
    const d = MP.defOf(kind);
    let it = M.mkItem(kind, Math.round(c.x), Math.round(c.y), extra);
    for (let n = 0; n < 12 && api.p.items.some((o) => o.kind === it.kind && Math.abs(o.x - it.x) < 10 && Math.abs(o.y - it.y) < 10); n++) it = { ...it, x: it.x + 30, y: it.y + 30 };
    commitItem(it, false);
    toast(`${(extra && extra.name) || d.name} eklendi`, undoAct);
  };
  const pickItem = (kind, extra) => {
    closeSheet();
    if (ui.view === '3d') { addItemDirect(kind, extra); return; }
    setSel(null);
    setTool({ id: 'place', mode: 'item', kind, extra, rot: 0, label: (extra && extra.name) || MP.defOf(kind).name });
  };

  /* parçayı koymadan önce görünüm, mevcut çizimin sağında yer açacak kadar uzaklaşır */
  const placeGroup = (group, label) => {
    show2d(); closeSheet(); setSel(null); setDialog(null); setTool({ id: 'place', mode: 'group', group, label });
    const have = M.bounds(api.p, graph), gb = M.bounds(group);
    if (!have || !gb) return;
    const x1 = have.x1 + 120 + gb.w, y1 = Math.max(have.y1, have.y0 + gb.h);
    const box = { x0: have.x0, y0: have.y0, x1, y1, w: x1 - have.x0, h: y1 - have.y0, cx: (have.x0 + x1) / 2, cy: (have.y0 + y1) / 2 };
    setTimeout(() => { if (canvasRef.current) canvasRef.current.fit(box); }, 60);
  };
  const commitGroup = (group, label) => {
    const res = M.insertGroup(api.p, group);
    api.set(res.p);
    setTool({ id: 'select' }); setSel(res.ids.length ? { ids: res.ids } : null);
    toast(`${label || tool.label || 'Parça'} planınıza eklendi${res.skipped ? ', üst üste gelen yerler birleştirildi' : ''}`, undoAct);
  };
  const commitGroupAside = (group) => {
    const have = M.bounds(api.p, graph), gb = M.bounds(group);
    const moved = have && gb ? M.moveGroup(group, Math.round(have.x1 + 120 - gb.x0), Math.round(have.y0 - gb.y0)) : group;
    commitGroup(moved, tool.label);
    refit();
  };

  /* açık planı tümüyle değiştirmeden önce her zaman yedek alınır */
  const replaceProject = (next, msg) => {
    const apply = () => {
      api.set(next); setSel(null); setTool({ id: 'select' }); setDialog(null); closeSheet(); refit();
      toast(msg, undoAct);
    };
    if (M.isEmpty(api.p)) { apply(); return; }
    const saved = pushBackup(library, api.p, true);
    if (saved) { setLibrary(saved); apply(); return; }
    setDialog({ type: 'confirm', title: 'Yedek alınamadı', body: 'Tarayıcı depolaması dolu olduğu için açık planınız Projelerim’e kaydedilemedi. Önce JSON olarak indirmeniz önerilir. Yine de devam edilsin mi?', confirmLabel: 'Devam et', danger: true, onConfirm: apply });
  };

  const pickTemplate = (t) => {
    const group = UI.tplGroup(t);
    closeSheet();
    if (M.isEmpty(api.p)) {
      const name = /^Yeni Plan$/i.test(api.p.name) ? t.name : api.p.name;
      api.set({ ...projectFromGroup(name, group), height: api.p.height, wallT: api.p.wallT });
      show2d(); setSel(null); setTool({ id: 'select' }); refit();
      toast(`${t.name} şablonu eklendi`, undoAct);
      return;
    }
    setDialog({
      type: 'incoming', title: `${t.name} şablonu`, sub: t.sub, group,
      onAdd: () => placeGroup(group, t.name),
      onOpen: () => { replaceProject(projectFromGroup(t.name, group), `${t.name} ayrı plan olarak açıldı. Önceki planınız Projelerim’de.`); show2d(); },
    });
  };
  const newPlan = () => {
    if (M.isEmpty(api.p)) { toast('Plan zaten boş'); return; }
    setDialog({ type: 'confirm', title: 'Yeni boş plan', body: `“${api.p.name}” Projelerim’e kaydedilecek ve boş bir plan açılacak.`, confirmLabel: 'Yeni plan aç', onConfirm: () => replaceProject(M.blank('Yeni Plan'), 'Boş plan açıldı. Önceki planınız Projelerim’de.') });
  };
  const importFile = (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 8e6) { toast('Dosya çok büyük. Mikro Plan proje dosyası seçin.'); return; }
    f.text().then((txt) => {
      const m = M.migrate(JSON.parse(txt));
      if (!m) throw new Error('bad');
      if (M.isEmpty(api.p)) { replaceProject(m, 'Proje açıldı'); return; }
      const group = groupOfProject(m);
      setDialog({
        type: 'incoming', title: `“${m.name}” dosyası`, sub: `${m.walls.length} duvar, ${m.items.length} eşya`, group,
        onAdd: () => placeGroup(group, m.name),
        onOpen: () => replaceProject(m, `${m.name} açıldı. Önceki planınız Projelerim’de.`),
      });
    }).catch(() => toast('Bu dosya açılamadı. Mikro Plan’dan indirilmiş bir JSON dosyası seçin.'));
  };

  /* ---------- seçim üzerinde işlemler ---------- */
  const patchOpening = (id, v, key) => api.set((pp) => ({ ...pp, openings: pp.openings.map((o) => { if (o.id !== id) return o; const w = pp.walls.find((q) => q.id === o.wall); return M.fixOpening(w, { ...o, ...v }); }) }), key);
  const patchItem = (id, v, key) => api.set((pp) => ({ ...pp, items: pp.items.map((o) => (o.id === id ? { ...o, ...v } : o)) }), key);
  const remove = () => {
    if (!ids.length) return;
    const n = ids.length;
    api.set((pp) => M.removeIds(pp, ids)); setSel(null); closeSheet();
    toast(n > 1 ? `${n} parça silindi` : 'Silindi', undoAct);
  };
  const rotate = (deg = 90) => {
    if (oneItem) { patchItem(oneItem.id, { rot: (((oneItem.rot + deg) % 360) + 360) % 360 }); return; }
    if (oneOpening) { patchOpening(oneOpening.id, { side: -oneOpening.side }); return; }
    if (ids.length > 1) {
      const grp = M.pickGroup(api.p, ids), b = M.bounds(grp);
      if (b) api.set(M.replaceGroup(api.p, M.rotateGroup(grp, Math.round(b.cx), Math.round(b.cy), deg)));
    }
  };
  const flip = () => {
    if (oneItem) { patchItem(oneItem.id, { flip: !oneItem.flip || undefined }); return; }
    if (oneOpening) { patchOpening(oneOpening.id, oneOpening.type === 'door' ? { hinge: oneOpening.hinge === 'end' ? 'start' : 'end' } : { side: -oneOpening.side }); return; }
    if (ids.length > 1) {
      const grp = M.pickGroup(api.p, ids), b = M.bounds(grp);
      if (b) api.set(M.replaceGroup(api.p, M.mirrorGroup(grp, Math.round(b.cx))));
    }
  };
  const freeSpot = (wall, width, prefer, skip) => {
    const len = G.wallLen(wall);
    if (len < width) return null;
    const taken = api.p.openings.filter((o) => o.wall === wall.id && o.id !== skip);
    const ok = (pos) => pos >= width / 2 - 0.1 && pos <= len - width / 2 + 0.1 && taken.every((o) => Math.abs(o.pos - pos) >= (o.w + width) / 2 + 5);
    /* köşelerdeki duvar kalınlığı payı */
    const margin = wall.t / 2 + 5;
    const roomy = (pos) => ok(pos) && pos - width / 2 >= margin && pos + width / 2 <= len - margin;
    for (const test of [roomy, ok]) {
      for (const s of prefer) if (test(s)) return s;
      for (let d = 0; d <= len; d += 5) for (const s of [prefer[0] - d, prefer[0] + d]) if (test(s)) return Math.round(s);
    }
    return null;
  };
  const addOpeningToWall = (wallId, key) => {
    const wall = api.p.walls.find((w) => w.id === wallId); if (!wall) return;
    const [type, style] = key.split(':'), def = MP.openingDef({ type, style });
    const len = G.wallLen(wall), width = Math.min(def.w, Math.max(40, Math.floor(len - wall.t - 10)));
    const pos = freeSpot(wall, width, [len / 2, len / 4, (3 * len) / 4]);
    if (pos === null) { toast('Bu duvarda yeterli boş yer yok'); return; }
    const n = G.nL(G.wallDir(wall)), at = G.wallPoint(wall, pos);
    const inside = (s) => rooms.some((r) => G.insideRoom(G.add(at, n, s * (wall.t / 2 + 5)), r));
    const side = !inside(1) && inside(-1) ? -1 : 1;
    const o = M.fixOpening(wall, M.mkOpening(def, wall.id, pos, { w: width, side, hinge: pos <= len / 2 ? 'start' : 'end' }));
    api.set((pp) => ({ ...pp, openings: pp.openings.concat(o) }));
    setSel({ ids: [o.id] }); setTool({ id: 'select' });
    toast(`${def.name} eklendi`, undoAct);
  };
  const duplicate = () => {
    if (selRoom) { actions.copyRoom(selRoom); return; }
    if (!ids.length) return;
    if (oneItem) { const c = { ...oneItem, id: M.uid(), x: oneItem.x + 25, y: oneItem.y + 25, lock: undefined }; api.set((pp) => ({ ...pp, items: M.sortItems(pp.items.concat(c)) })); setSel({ ids: [c.id] }); toast('Çoğaltıldı', undoAct); return; }
    if (oneOpening) {
      const wall = api.p.walls.find((w) => w.id === oneOpening.wall);
      const pos = freeSpot(wall, oneOpening.w, [oneOpening.pos + oneOpening.w + 20, oneOpening.pos - oneOpening.w - 20]);
      if (pos === null) { toast('Bu duvarda bir tane daha için yer yok'); return; }
      const c = { ...oneOpening, id: M.uid(), pos };
      api.set((pp) => ({ ...pp, openings: pp.openings.concat(c) })); setSel({ ids: [c.id] }); toast('Çoğaltıldı', undoAct); return;
    }
    const grp = M.pickGroup(api.p, ids);
    if (grp.walls.length) { placeGroup(grp, 'Kopya'); return; }
    commitGroup(M.moveGroup(grp, 40, 40), 'Kopya');
  };
  const copy = () => {
    if (selRoom) { clip.current = { group: M.roomGroup(api.p, selRoom), n: 0 }; toast('Oda kopyalandı. Ctrl+V ile yapıştırın.'); return; }
    if (oneOpening) { clip.current = { opening: { ...oneOpening } }; toast('Kopyalandı'); return; }
    if (ids.length) { clip.current = { group: M.pickGroup(api.p, ids), n: 0 }; toast('Kopyalandı'); }
  };
  const paste = () => {
    const c = clip.current; if (!c) return;
    if (c.opening) {
      const wall = oneWall || api.p.walls.find((w) => w.id === ((oneOpening && oneOpening.wall) || c.opening.wall));
      if (!wall) { toast('Yapıştırmak için bir duvar seçin'); return; }
      const pos = freeSpot(wall, c.opening.w, [G.wallLen(wall) / 2]);
      if (pos === null) { toast('Bu duvarda yeterli boş yer yok'); return; }
      const o = { ...c.opening, id: M.uid(), wall: wall.id, pos };
      api.set((pp) => ({ ...pp, openings: pp.openings.concat(o) })); setSel({ ids: [o.id] }); return;
    }
    if (c.group.walls.length) { placeGroup(c.group, 'Kopya'); return; }
    c.n += 1;
    commitGroup(M.moveGroup(c.group, 30 * c.n, 30 * c.n), 'Kopya');
  };
  const selectAll = () => {
    const all = [p.walls, p.items, p.texts, p.measures].flatMap((l) => l.map((v) => v.id));
    setTool({ id: 'select' }); setSel(all.length ? { ids: all } : null);
  };
  const nudge = (dx, dy) => {
    if (oneOpening) {
      const w = p.walls.find((q) => q.id === oneOpening.wall);
      const along = G.dot({ x: dx, y: dy }, G.wallDir(w));
      if (Math.abs(along) > 0.01) patchOpening(oneOpening.id, { pos: oneOpening.pos + along }, 'nudge' + one);
      return;
    }
    if (oneWall) {
      const off = G.dot({ x: dx, y: dy }, G.nL(G.wallDir(oneWall)));
      if (Math.abs(off) > 0.01) api.set((pp) => M.dragWall(pp, oneWall.id, off), 'nudge' + one);
      return;
    }
    const free = ids.filter((id) => !p.items.some((i) => i.id === id && i.lock));
    if (free.length) api.set((pp) => M.replaceGroup(pp, M.moveGroup(M.pickGroup(pp, free), dx, dy)), 'nudge' + free.join());
  };

  const saveBlock = (group, suggested) => {
    if (!group.walls.length && !group.items.length) { toast('Şablon için duvar ya da eşya seçin'); return; }
    const b = M.bounds(group);
    const normal = JSON.parse(JSON.stringify(M.moveGroup(group, -Math.round(b.x0), -Math.round(b.y0))));
    closeSheet();
    setDialog({
      type: 'prompt', title: 'Şablonlarıma kaydet', label: 'Şablonun adı', initial: suggested || 'Parçam', confirmLabel: 'Kaydet',
      onConfirm: (name) => {
        const next = [{ id: M.uid(), name, group: normal }, ...blocks].slice(0, 40);
        setDialog(null);
        if (!ls.set(BLOCK_KEY, JSON.stringify(next))) { toast('Kaydedilemedi: tarayıcı depolaması dolu'); return; }
        setBlocks(next); setLibTab('templates');
        toast(`“${name}” Şablonlarım’a kaydedildi`);
      },
    });
  };

  const focusSearch = () => {
    const go = () => { if (searchRef.current) { searchRef.current.focus(); searchRef.current.select(); } };
    if (mobile) { setSheet('library'); setTimeout(go, 30); } else go();
  };
  const focusField = (id) => setTimeout(() => { const el = document.getElementById(id); if (el) { el.focus(); el.select(); } }, 60);

  const actions = {
    /* tuval */
    toast,
    addWall(a, b) { api.set((pp) => M.addWalls(pp, [M.mkWall(Math.round(a.x * 10) / 10, Math.round(a.y * 10) / 10, Math.round(b.x * 10) / 10, Math.round(b.y * 10) / 10, pp.wallT)]).p); },
    addRoom(x, y, w, h) {
      api.set((pp) => { const t = pp.wallT; return M.addWalls(pp, M.rectWalls(x + t / 2, y + t / 2, w - t, h - t, t)).p; });
      setTool({ id: 'select' });
      setSel({ room: { x: x + w / 2, y: y + h / 2 } });
      toast('Oda eklendi', undoAct);
    },
    commitItem,
    commitOpening(opening, keep) {
      const o = { ...opening, id: M.uid() };
      api.set((pp) => ({ ...pp, openings: pp.openings.concat(o) }));
      if (!keep) { setTool({ id: 'select' }); setSel({ ids: [o.id] }); }
    },
    commitGroup: (group) => commitGroup(group, tool.label),
    commitGroupAside,
    addMeasure(a, b) { api.set((pp) => ({ ...pp, measures: pp.measures.concat({ id: M.uid(), a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y } }) })); },
    addText(pt) {
      const t = { id: M.uid(), x: Math.round(pt.x), y: Math.round(pt.y), text: 'Not', size: 22 };
      api.set((pp) => ({ ...pp, texts: pp.texts.concat(t) }));
      setTool({ id: 'select' }); setSel({ ids: [t.id] });
      if (mobile) setSheet('inspect');
      focusField('text-value');
    },
    dropAt(str, pt) {
      const [type, a, b] = str.split(':');
      const dtool = type === 'item' && MP.BY_KIND[a] ? { id: 'place', mode: 'item', kind: a, rot: 0 } : type === 'open' ? { id: 'place', mode: 'opening', type: a, style: b } : null;
      if (!dtool) return;
      const g = computeGhost(dtool, pt, api.p, model, ui, 1);
      if (!g) return;
      if (g.mode === 'item') commitItem(g.item, false);
      else if (g.miss) toast('Kapı ve pencereyi bir duvarın üzerine bırakın');
      else if (g.clash) toast('Orada başka bir kapı ya da pencere var');
      else actions.commitOpening(g.opening, false);
    },
    editRoom(pt) { setSel({ room: pt }); if (mobile) setSheet('inspect'); focusField('room-name'); },
    showTemplates() { setLibTab('templates'); if (mobile) setSheet('library'); else if (searchRef.current) { const el = searchRef.current.closest('.side'); if (el) el.scrollTop = 0; el.classList.remove('flash'); requestAnimationFrame(() => el.classList.add('flash')); } },
    startOpening,
    setDefaultThickness(v) { api.set((pp) => ({ ...pp, wallT: v }), 'wallT'); },

    /* özellikler paneli */
    select(s) { setTool({ id: 'select' }); setSel(s); },
    focus(id) {
      setTool({ id: 'select' }); setSel({ ids: [id] }); closeSheet(); show2d();
      const it = p.items.find((v) => v.id === id), o = p.openings.find((v) => v.id === id);
      const w = o && p.walls.find((v) => v.id === o.wall);
      const at = it ? { x: it.x + it.w / 2, y: it.y + it.h / 2 } : w ? G.wallPoint(w, o.pos) : null;
      if (at && canvasRef.current) canvasRef.current.reveal(at);
    },
    setProject(patch, key) { api.set((pp) => ({ ...pp, ...patch }), key); },
    openMetraj() { closeSheet(); setDialog({ type: 'metraj' }); },
    patchItem, patchOpening, rotate, flip, duplicate, remove,
    patchNote(list, id, v, key) { api.set((pp) => ({ ...pp, [list]: pp[list].map((o) => (o.id === id ? { ...o, ...v } : o)) }), key); },
    setWallLength(id, v) { api.set((pp) => M.setWallLength(pp, id, v)); },
    setThickness(list, t, key) { const s = new Set(list); api.set((pp) => ({ ...pp, wallT: list.length > 1 ? t : pp.wallT, walls: pp.walls.map((w) => (s.has(w.id) ? { ...w, t } : w)) }), key); if (list.length > 1) toast('Tüm duvarların kalınlığı güncellendi', undoAct); },
    addOpeningToWall,
    setRoomMeta(r, patch, key) {
      api.set((pp) => {
        if (r.meta && pp.rooms.some((m) => m.id === r.meta.id)) return { ...pp, rooms: pp.rooms.map((m) => (m.id === r.meta.id ? { ...m, ...patch } : m)) };
        const existing = pp.rooms.find((m) => G.insideRoom(m, r));
        if (existing) return { ...pp, rooms: pp.rooms.map((m) => (m === existing ? { ...m, ...patch } : m)) };
        return { ...pp, rooms: pp.rooms.concat({ id: M.uid(), x: r.label.x, y: r.label.y, name: '', floor: 'auto', ...patch }) };
      }, key);
    },
    copyRoom(r) { placeGroup(M.roomGroup(api.p, r), r.name + ' kopyası'); },
    saveRoomBlock(r) { saveBlock(M.roomGroup(api.p, r), r.name); },
    saveBlock() { saveBlock(M.pickGroup(api.p, ids)); },
    clearRoom(r) { const s = r.items.map((i) => i.id); api.set((pp) => M.removeIds(pp, s)); toast(`${s.length} eşya silindi`, undoAct); },
    setLock(list, v) { const s = new Set(list); api.set((pp) => ({ ...pp, items: pp.items.map((o) => (s.has(o.id) ? { ...o, lock: v || undefined } : o)) })); },
  };

  /* kütüphane her çizimde yeniden oluşmasın diye komutlar sabit bir kabukta verilir */
  const libRef = useRef(null);
  libRef.current = {
    pickItem, startTool, pickTemplate,
    pickOpening: startOpening,
    pickBlock(b) {
      if (M.isEmpty(api.p)) { closeSheet(); api.set({ ...M.insertGroup(api.p, b.group).p }); setSel(null); refit(); toast(`${b.name} eklendi`, undoAct); } else placeGroup(b.group, b.name);
    },
    deleteBlock(b) {
      setDialog({ type: 'confirm', title: 'Şablonu sil', body: `“${b.name}” Şablonlarım’dan silinsin mi? Plandaki çiziminiz etkilenmez.`, confirmLabel: 'Sil', danger: true, onConfirm: () => { const next = blocks.filter((q) => q.id !== b.id); setBlocks(next); ls.set(BLOCK_KEY, JSON.stringify(next)); setDialog(null); } });
    },
    toggleFav(kind) { setUi((u) => ({ fav: u.fav.includes(kind) ? u.fav.filter((k) => k !== kind) : [...u.fav, kind] })); },
  };
  const libActions = useMemo(() => Object.fromEntries(['pickItem', 'startTool', 'pickTemplate', 'pickOpening', 'pickBlock', 'deleteBlock', 'toggleFav'].map((k) => [k, (...a) => libRef.current[k](...a)])), []);

  /* ---------- klavye ---------- */
  const keyRef = useRef(null);
  keyRef.current = (e) => {
    if (dialog) return;
    const tg = e.target, tag = tg && tg.tagName, mod = e.metaKey || e.ctrlKey, key = e.key, kl = (key || '').toLowerCase();
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tg && tg.isContentEditable);
    if (mod && kl === 'k') { e.preventDefault(); focusSearch(); return; }
    if (typing) return;
    if (!mod && sceneRef.current && sceneRef.current.key(e)) { e.preventDefault(); return; }
    if (mod) {
      if (kl === 'z') { e.preventDefault(); if (e.shiftKey) api.redo(); else api.undo(); }
      else if (kl === 'y') { e.preventDefault(); api.redo(); }
      else if (kl === 'd') { e.preventDefault(); duplicate(); }
      else if (kl === 'a') { e.preventDefault(); selectAll(); }
      else if (kl === 'c') { if (ids.length || selRoom) { e.preventDefault(); copy(); } }
      else if (kl === 'v') { if (clip.current) { e.preventDefault(); paste(); } }
      return;
    }
    if (canvasRef.current && canvasRef.current.key(e)) { e.preventDefault(); return; }
    if (e.altKey) return;
    if (key === '/') { e.preventDefault(); focusSearch(); return; }
    if (key === '?') { setDialog({ type: 'keys' }); return; }
    if ((key === 'Enter' || key === ' ') && (tag === 'BUTTON' || tag === 'A')) return;
    if (key === 'Delete' || key === 'Backspace') { if (ids.length) { e.preventDefault(); remove(); } return; }
    if (key === 'Escape') { if (sheet) closeSheet(); else if (tool.id !== 'select') setTool({ id: 'select' }); else setSel(null); return; }
    if (key === '0') { if (canvasRef.current) canvasRef.current.fit(); if (sceneRef.current) sceneRef.current.fit(); return; }
    if (kl === 'r' && tool.id === 'select' && ids.length) { rotate(e.shiftKey ? -90 : 90); return; }
    if (kl === 'f' && tool.id === 'select' && ids.length) { flip(); return; }
    const t = TOOLS.find((q) => q.k.toLowerCase() === kl);
    if (t) { startTool(t.id); return; }
    if (key.startsWith('Arrow') && ids.length) {
      e.preventDefault();
      const s = e.shiftKey ? 10 : 1;
      nudge(key === 'ArrowLeft' ? -s : key === 'ArrowRight' ? s : 0, key === 'ArrowUp' ? -s : key === 'ArrowDown' ? s : 0);
    }
  };
  useEffect(() => {
    const h = (e) => keyRef.current(e);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  /* ---------- parçalar ---------- */
  const activeTool = tool.id === 'place' ? (tool.mode === 'opening' ? tool.type : null) : tool.id;
  const toolButtons = TOOLS.filter((t) => !(coarse && t.id === 'hand')).map((t) => (
    <button key={t.id} className={'rail-btn' + (activeTool === t.id ? ' on' : '')} aria-pressed={activeTool === t.id} onClick={() => (activeTool === t.id && t.id !== 'select' ? startTool('select') : startTool(t.id))} title={`${t.l} (${t.k})`}>
      <Icon n={t.i} size={20} /><span>{t.l}</span>
    </button>
  ));

  const ctxButton = (icon, label, fn, danger) => <button key={label} className={'tbtn' + (danger ? ' danger' : '')} onClick={fn} title={label}><Icon n={icon} size={18} /><span>{label}</span></button>;
  let ctx = null;
  if (tool.id === 'select' && selV) {
    const list = [];
    if (mobile) list.push(ctxButton('sliders', 'Düzenle', () => setSheet('inspect')));
    if (selRoom) list.push(ctxButton('text', 'Adlandır', () => actions.editRoom(selV.room)), ctxButton('copy', 'Odayı kopyala', () => actions.copyRoom(selRoom)));
    else if (oneWall) list.push(ctxButton('door', 'Kapı ekle', () => addOpeningToWall(oneWall.id, 'door:single')), ctxButton('window', 'Pencere ekle', () => addOpeningToWall(oneWall.id, 'window:double')), ctxButton('trash', 'Sil', remove, true));
    else if (oneOpening) {
      if (oneOpening.type === 'door') list.push(ctxButton('hinge', 'Menteşe', flip));
      list.push(ctxButton('swap', 'Yön', () => rotate()), ctxButton('copy', 'Çoğalt', duplicate), ctxButton('trash', 'Sil', remove, true));
    } else {
      const notes = ids.every((id) => p.texts.some((t) => t.id === id) || p.measures.some((t) => t.id === id));
      if (!notes) list.push(ctxButton('rotate', 'Döndür', () => rotate()), ctxButton('mirror', 'Aynala', flip), ctxButton('copy', 'Çoğalt', duplicate));
      if (ids.length > 1) list.push(ctxButton('save', 'Şablon yap', () => actions.saveBlock()));
      list.push(ctxButton('trash', 'Sil', remove, true));
    }
    ctx = <div className="ctx glass seg-bar" role="toolbar" aria-label="Seçili öğe işlemleri">{list}</div>;
  }

  const library$ = <LibraryPanel tab={libTab} setTab={setLibTab} fav={ui.fav} recent={ui.recent} blocks={blocks} actions={libActions} searchRef={searchRef} coarse={coarse} />;
  const inspector = <Inspector p={p} model={model} sel={selV} checks={checks} actions={actions} />;
  const viewPanel = <ViewPanel p={p} ui={ui} setUi={setUi} setLayer={(k, v) => api.live((pp) => ({ ...pp, layers: { ...M.DEF_LAYERS, ...pp.layers, [k]: v } }))} />;
  const saveLabel = save === 'saving' ? 'Kaydediliyor' : save === 'error' ? 'Kaydedilemedi' : 'Kaydedildi';
  const empty = M.isEmpty(p);
  const need = (fn) => () => { if (M.isEmpty(api.p)) { toast('Plan boş. Önce bir şeyler çizin.'); return; } fn(); };
  const runExport = (fn, msg) => need(() => { try { fn(); if (msg) toast(msg); } catch (err) { console.error(err); toast('Dosya oluşturulamadı'); } });

  return (
    <div className="app">
      <header className="hdr">
        <div className="hdr-l">
          <Logo size={mobile ? 28 : 30} />
          <div className="brand"><b>Mikro Plan</b><span>Mekân planlayıcı</span></div>
        </div>
        <div className="hdr-c">
          <input className="proj-name" aria-label="Proje adı" value={p.name} maxLength={60} onChange={(e) => api.set((pp) => ({ ...pp, name: e.target.value }), 'name')} onBlur={() => { if (!api.p.name.trim()) api.set((pp) => ({ ...pp, name: 'Yeni Plan' }), 'name'); }} />
          <span className={'save ' + save} role="status" title={saveLabel}><Icon n={save === 'error' ? 'warn' : 'check'} size={14} sw={2} /><span className="hide-m">{saveLabel}</span></span>
        </div>
        <div className="hdr-r">
          <button className="ibtn" onClick={() => api.undo()} disabled={!api.canUndo} aria-label="Geri al" title="Geri al (Ctrl+Z)"><Icon n="undo" /></button>
          <button className="ibtn" onClick={() => api.redo()} disabled={!api.canRedo} aria-label="Yinele" title="Yinele (Ctrl+Shift+Z)"><Icon n="redo" /></button>
          <span className="vsep hide-m" />
          <button className="btn hdr-proj" onClick={() => setDialog({ type: 'projects' })} aria-label="Projelerim" title="Projelerim"><Icon n="folder" size={18} /><span className="hide-m">Projelerim</span></button>
          <Menu label="Dosya" icon="file">
            <MenuItem icon="plus" label="Yeni boş plan" sub="Açık plan yedeklenir" onClick={newPlan} />
            <MenuItem icon="upload" label="Dosya aç" sub="JSON: planıma ekle ya da ayrı aç" onClick={() => importRef.current && importRef.current.click()} />
            <div className="menu-sep" />
            <MenuItem icon="print" label="Yazdır veya PDF yap" sub="A4, ölçekli çizim" onClick={need(() => { const s = exporter.print(api.p, ui.dims); toast(`Çizim 1:${s} ölçeğinde hazırlandı`); })} />
            <MenuItem icon="image" label="PNG görsel indir" sub="Yüksek çözünürlük" onClick={need(() => exporter.png(api.p, ui.dims, (ok) => toast(ok ? 'PNG indirildi' : 'PNG oluşturulamadı')))} />
            <MenuItem icon="download" label="SVG çizim indir" sub="Vektör" onClick={runExport(() => exporter.svg(api.p, ui.dims), 'SVG indirildi')} />
            <MenuItem icon="table" label="Metraj listesi" sub="Alanlar, duvarlar, adetler" onClick={need(() => setDialog({ type: 'metraj' }))} />
            <div className="menu-sep" />
            <MenuItem icon="save" label="Projeyi indir (JSON)" sub="Başka cihazda açılabilir" onClick={runExport(() => exporter.json(api.p), 'Proje dosyası indirildi')} />
          </Menu>
          <button className="ibtn hide-m" onClick={() => setDialog({ type: 'keys' })} aria-label="Klavye kısayolları" title="Klavye kısayolları (?)"><Icon n="help" /></button>
          <button className="ibtn" onClick={() => setUi({ theme: theme === 'dark' ? 'light' : 'dark' })} aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'} title={theme === 'dark' ? 'Açık tema' : 'Koyu tema'}><Icon n={theme === 'dark' ? 'sun' : 'moon'} /></button>
          <input ref={importRef} type="file" accept=".json,application/json" hidden onChange={importFile} />
        </div>
      </header>

      <div className="body">
        {!mobile && <aside className="side left" aria-label="Kütüphane" onAnimationEnd={(e) => e.currentTarget.classList.remove('flash')}>{library$}</aside>}

        <main className={'stage view-' + view}>
          <div className={'panes ' + view}>
            {view !== '3d' && <PlanCanvas api={api} model={model} ui={ui} sel={selV} setSel={setSel} tool={tool} setTool={setTool} actions={actions} canvasRef={canvasRef} fitKey={fitKey} coarse={coarse} mobile={mobile} />}
            {view !== '2d' && <Scene3D p={p} model={model} sel={selV} setSel={(s) => { setSel(s); if (tool.id !== 'select') setTool({ id: 'select' }); }} dark={theme === 'dark'} coarse={coarse} wallMode={ui.walls3d} setWallMode={(v) => setUi({ walls3d: v })} sceneRef={sceneRef} fitKey={fitKey} compact={view === 'split' || mobile} />}
          </div>

          <div className="view-switch glass seg-bar" role="radiogroup" aria-label="Görünüm">
            {VIEWS.map((o) => (
              <button key={o.v} role="radio" aria-checked={view === o.v} className={'vbtn' + (view === o.v ? ' on' : '')} onClick={() => { setUi({ view: o.v }); if (o.v === '3d') setTool({ id: 'select' }); }} title={o.l}>
                <Icon n={o.i} size={18} /><span>{o.l}</span>
              </button>
            ))}
          </div>

          {!mobile && view !== '3d' && <div className="rail glass" role="toolbar" aria-label="Çizim araçları" aria-orientation="vertical">{toolButtons}</div>}
          {!mobile && ctx && <div className="ctx-wrap">{ctx}</div>}
          {mobile && !sheet && (ctx || view !== '3d') && (
            <div className="float-bottom">
              {ctx}
              {view !== '3d' && <div className="rail row glass" role="toolbar" aria-label="Çizim araçları">{toolButtons}</div>}
            </div>
          )}
        </main>

        {!mobile && <aside className="side right" aria-label="Özellikler">{inspector}{viewPanel}</aside>}
      </div>

      {!mobile && (
        <footer className="status">
          <span className="s-ok"><Icon n="check" size={13} sw={2.2} />Bu tarayıcıda otomatik kayıt</span>
          <span>{rooms.length} oda, {area2(totalNet)} m² net, {p.items.length} eşya</span>
          {!empty && checks.length > 0 && <button className="s-warn" onClick={() => { setSel(null); setTool({ id: 'select' }); const el = document.querySelector('.side.right'); if (el) el.scrollTop = 0; }}><Icon n="warn" size={13} />{checks.length} plan uyarısı</button>}
          <span className="grow" />
          <span className="s-note">Ön planlama aracıdır; mimari, statik ya da mevzuat onayı yerine geçmez.</span>
        </footer>
      )}

      {mobile && (
        <>
          {sheet && (
            <div className="sheet-wrap" onPointerDown={(e) => { if (e.target === e.currentTarget) closeSheet(); }}>
              <div className={'sheet ' + sheet} role="dialog" aria-label={sheet === 'library' ? 'Kütüphane' : sheet === 'inspect' ? 'Özellikler' : 'Görünüm'}>
                <div className="sheet-h"><span className="grabber" /><button className="ibtn" onClick={closeSheet} aria-label="Paneli kapat"><Icon n="x" size={18} /></button></div>
                <div className="sheet-b">{sheet === 'library' ? library$ : sheet === 'inspect' ? inspector : viewPanel}</div>
              </div>
            </div>
          )}
          <nav className="tabbar" aria-label="Paneller">
            {[{ id: 'library', i: 'library', l: 'Kütüphane' }, { id: 'inspect', i: 'sliders', l: 'Özellikler' }, { id: 'view', i: 'layers', l: 'Görünüm' }].map((t) => (
              <button key={t.id} className={'tab' + (sheet === t.id ? ' on' : '')} aria-pressed={sheet === t.id} onClick={() => setSheet(sheet === t.id ? null : t.id)}><Icon n={t.i} size={22} /><span>{t.l}</span></button>
            ))}
          </nav>
        </>
      )}

      {dialog && dialog.type === 'incoming' && <IncomingDialog title={dialog.title} sub={dialog.sub} group={dialog.group} planName={p.name} onAdd={dialog.onAdd} onOpen={dialog.onOpen} onClose={() => setDialog(null)} />}
      {dialog && dialog.type === 'confirm' && <ConfirmDialog title={dialog.title} body={dialog.body} confirmLabel={dialog.confirmLabel} danger={dialog.danger} onConfirm={dialog.onConfirm} onClose={() => setDialog(dialog.back || null)} />}
      {dialog && dialog.type === 'prompt' && <PromptDialog title={dialog.title} label={dialog.label} initial={dialog.initial} confirmLabel={dialog.confirmLabel} onConfirm={dialog.onConfirm} onClose={() => setDialog(null)} />}
      {dialog && dialog.type === 'metraj' && <MetrajDialog p={p} model={model} onClose={() => setDialog(null)} onCSV={() => { exporter.csv(api.p); toast('Metraj tablosu indirildi'); }} />}
      {dialog && dialog.type === 'keys' && <ShortcutsDialog onClose={() => setDialog(null)} />}
      {dialog && dialog.type === 'projects' && (
        <ProjectsDialog current={p} list={library} onClose={() => setDialog(null)}
          onSaveCopy={() => { if (M.isEmpty(api.p)) { toast('Boş plan saklanmaz'); return; } const next = pushBackup(library, api.p, false); if (next) { setLibrary(next); toast('Planın bir kopyası saklandı'); } else toast('Saklanamadı: tarayıcı depolaması dolu'); }}
          onOpen={(e) => replaceProject(JSON.parse(JSON.stringify(e.data)), `${e.name} açıldı`)}
          onDownload={(e) => exporter.json(e.data)}
          onDelete={(e) => setDialog({ type: 'confirm', back: { type: 'projects' }, title: 'Kaydı sil', body: `“${e.name}” kaydı kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`, confirmLabel: 'Kalıcı olarak sil', danger: true, onConfirm: () => { const next = library.filter((q) => q.id !== e.id); setLibrary(next); ls.set(LIB_KEY, JSON.stringify(next)); setDialog({ type: 'projects' }); } })} />
      )}

      <div className="toast-zone" aria-live="polite">
        {toastS && (
          <div className="toast" key={toastS.n} role="status">
            <span>{toastS.msg}</span>
            {toastS.act && <button onClick={() => { toastS.act.fn(); setToastS(null); }}>{toastS.act.label}</button>}
          </div>
        )}
      </div>
    </div>
  );
}

class Boundary extends React.Component {
  constructor(props) { super(props); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    const raw = ls.get(KEY) || ls.get(OLD_KEY);
    return (
      <div className="crash">
        <h1>Bir şeyler ters gitti</h1>
        <p>Önce sayfayı yenileyin. Sorun sürerse planınızı indirip temiz bir planla başlayabilirsiniz.</p>
        <div className="crash-act">
          <button className="btn primary" onClick={() => location.reload()}>Sayfayı yenile</button>
          {raw && <button className="btn" onClick={() => UI.downloadBlob(new Blob([raw], { type: 'application/json' }), 'mikroplan-yedek.json')}>Planımı indir</button>}
          <button className="btn danger" onClick={() => { if (raw && !ls.set(KEY + '.bozuk', raw)) return; ls.set(KEY, JSON.stringify(M.blank('Yeni Plan'))); location.reload(); }}>Temiz planla aç</button>
        </div>
      </div>
    );
  }
}
createRoot(document.getElementById('root')).render(<Boundary><App /></Boundary>);
})();
