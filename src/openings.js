/* Mikro Plan · kapı ve pencere tipleri
   Yerel çerçeve: x duvar boyunca (-w/2..w/2, menteşe -x tarafında), y duvara dik (-t/2..t/2), açılış +y yönüne. */
(function (root) {
'use strict';
const MP = root.MP;
const { R, C, P, L, PG, B, O } = MP.draw;

const door = (style, name, w, tags, extra) => ({ type: 'door', style, name, w, hgt: 210, sill: 0, tags: 'kapı ' + tags, ...extra });
const win = (style, name, w, hgt, sill, tags) => ({ type: 'window', style, name, w, hgt, sill, tags: 'pencere cam ' + tags });
const OPENINGS = [
  door('single', 'Tek kanat kapı', 90, 'oda iç ahşap'),
  door('bath', 'Banyo / WC kapısı', 75, 'tuvalet dar'),
  door('entry', 'Çelik giriş kapısı', 100, 'daire dış ana giriş', { hgt: 215 }),
  door('glass', 'Camlı kapı', 90, 'cam mutfak ofis'),
  door('double', 'Çift kanat kapı', 160, 'iki kanat salon'),
  door('uneven', 'Asimetrik çift kanat', 130, 'bir buçuk kanat'),
  door('french', 'Fransız balkon kapısı', 150, 'balkon camlı çift teras', { hgt: 220 }),
  door('slidingGlass', 'Sürme balkon kapısı', 220, 'cam sürgülü teras balkon', { hgt: 220 }),
  door('sliding', 'Sürme kapı', 100, 'sürgülü raylı'),
  door('pocket', 'Gömme sürme kapı', 90, 'cep sürgülü duvar içi'),
  door('folding', 'Katlanır kapı', 100, 'akordeon körüklü'),
  door('pivot', 'Pivot kapı', 120, 'eksenli modern', { hgt: 230 }),
  door('garage', 'Garaj kapısı', 280, 'otopark seksiyonel kepenk', { hgt: 230 }),
  door('opening', 'Kapısız geçiş', 120, 'boşluk açıklık amerikan', { hgt: 230 }),
  door('arch', 'Kemerli geçiş', 120, 'kemer boşluk', { hgt: 235 }),
  win('double', 'Çift kanat pencere', 130, 130, 90, 'standart'),
  win('single', 'Tek kanat pencere', 70, 130, 90, 'dar'),
  win('triple', 'Üç kanat pencere', 190, 130, 90, 'geniş salon'),
  win('sliding', 'Sürme pencere', 160, 125, 90, 'sürgülü'),
  win('fixed', 'Sabit cam', 120, 130, 90, 'açılmaz vitrin'),
  win('picture', 'Panoramik pencere', 260, 160, 70, 'büyük manzara'),
  win('full', 'Boydan boya cam', 220, 240, 10, 'tavandan yere vitrin giydirme'),
  win('vent', 'Vasistas', 60, 50, 170, 'banyo tuvalet küçük üst'),
  win('strip', 'Bant pencere', 220, 45, 180, 'yatay yüksek'),
  win('bay', 'Cumba', 200, 140, 85, 'çıkma cumbalı'),
  win('shutter', 'Panjurlu pencere', 120, 130, 90, 'kepenk panjur'),
];
const OPENING_BY = {};
OPENINGS.forEach((d) => { OPENING_BY[d.type + ':' + d.style] = d; });
const openingDef = (o) => OPENING_BY[o.type + ':' + o.style] || OPENING_BY[o.type + ':' + (o.type === 'door' ? 'single' : 'double')];

const SWING = { single: 1, bath: 1, entry: 1, glass: 1, double: 2, uneven: 2, french: 2, pivot: 1 };
/* açılan kanatlar: menteşe x konumu, kanat boyu ve kapalıyken yönü */
function leaves(o) {
  const w = o.w, h = -w / 2;
  if (o.type !== 'door' || !SWING[o.style]) return [];
  if (o.style === 'double' || o.style === 'french') return [{ x: h, len: w / 2, dir: 1 }, { x: w / 2, len: w / 2, dir: -1 }];
  if (o.style === 'uneven') return [{ x: h, len: w * 0.68, dir: 1 }, { x: w / 2, len: w * 0.32, dir: -1 }];
  if (o.style === 'pivot') return [{ x: h + w * 0.2, len: w * 0.8, dir: 1, tail: w * 0.2 }];
  return [{ x: h, len: w, dir: 1 }];
}

/* 2D sembol. Stiller: 'jamb' duvar rengi çizgi, 'door' kapı yayı, 'leaf' kanat, 'glass' cam */
function opening2D(o, t) {
  const w = o.w, hw = w / 2, ht = t / 2, s = [];
  const jambs = () => s.push(L(-hw, -ht, -hw, ht, 'jamb'), L(hw, -ht, hw, ht, 'jamb'));
  if (o.type === 'door') {
    jambs();
    leaves(o).forEach((lf) => {
      const y0 = lf.tail ? 0 : ht, tx = lf.x + lf.dir * lf.len, lw = o.style === 'entry' ? 6 : 4;
      s.push(P(`M${lf.x} ${y0 + lf.len}A${lf.len} ${lf.len} 0 0 ${lf.dir > 0 ? 0 : 1} ${tx} ${y0}`, 'door'));
      s.push(R(lf.dir > 0 ? lf.x : lf.x - lw, y0 - (lf.tail || 0), lw, lf.len + (lf.tail || 0), 0.5, o.style === 'glass' || o.style === 'french' ? 'glassleaf' : 'leaf'));
      if (lf.tail) s.push(C(lf.x + 2, 0, 3.5, 'k'));
    });
    if (o.style === 'entry') s.push(L(-hw, -ht, hw, -ht, 'jamb'));
    if (o.style === 'sliding') s.push(R(-hw - w * 0.55, ht + 2, w, 5, 1, 'leaf'), L(-hw - w * 0.55, ht + 11, hw, ht + 11, 'door'), L(-w * 0.1, ht + 20, -w * 0.45, ht + 20, 'door'), P(`M${-w * 0.45 + 8} ${ht + 15}L${-w * 0.45} ${ht + 20}L${-w * 0.45 + 8} ${ht + 25}`, 'door'));
    if (o.style === 'pocket') s.push(R(-hw - w * 0.72, -3, w * 0.72, 6, 0.5, 'door'), R(-hw, -2.5, w * 0.38, 5, 0.5, 'leaf'), L(-hw + w * 0.38, 0, hw, 0, 'door'));
    if (o.style === 'slidingGlass') s.push(L(-hw, -ht, hw, -ht, 'jamb'), L(-hw, ht, hw, ht, 'jamb'), R(-hw, -ht * 0.55, w * 0.53, ht * 0.4, 0, 'glassleaf'), R(-w * 0.03, ht * 0.15, w * 0.53, ht * 0.4, 0, 'glassleaf'), L(-w * 0.3, ht + 10, w * 0.02, ht + 10, 'door'), P(`M${w * 0.02 - 8} ${ht + 5}L${w * 0.02} ${ht + 10}L${w * 0.02 - 8} ${ht + 15}`, 'door'));
    if (o.style === 'folding') { let d = `M${-hw} 0`; for (let i = 1; i <= 4; i++) d += `L${-hw + i * w * 0.14} ${i % 2 ? Math.min(32, w * 0.28) : 0}`; s.push(P(d, 'leafline'), L(-hw + w * 0.56, 0, hw, 0, 'door')); }
    if (o.style === 'garage') { s.push(R(-hw, -3, w, 6, 0.5, 'leaf'), R(-hw, ht, w, Math.min(140, w * 0.5), 0, 'door')); for (let i = 1; i < 6; i++) s.push(L(-hw + (i * w) / 6, -3, -hw + (i * w) / 6, 3)); }
    if (o.style === 'opening' || o.style === 'arch') s.push(L(-hw, -ht, hw, -ht, 'door'), L(-hw, ht, hw, ht, 'door'));
    if (o.style === 'arch') s.push(P(`M${-hw} 0Q0 ${t * 1.4} ${hw} 0`, 'door'));
    return s;
  }
  if (o.style === 'bay') {
    const d = 45;
    s.push(L(-hw, -ht, -hw, ht, 'jamb'), L(hw, -ht, hw, ht, 'jamb'), L(-hw, ht, hw, ht, 'jamb'),
      PG([[-hw, -ht], [-hw * 0.62, -ht - d], [hw * 0.62, -ht - d], [hw, -ht], [hw - 12, -ht], [hw * 0.58, -ht - d + 9], [-hw * 0.58, -ht - d + 9], [-hw + 12, -ht]], 'sill'),
      P(`M${-hw + 6} ${-ht}L${-hw * 0.6} ${-ht - d + 4.5}H${hw * 0.6}L${hw - 6} ${-ht}`, 'glass'));
    return s;
  }
  s.push(R(-hw, -ht, w, t, 0, 'sill'));
  jambs();
  const g = (x0, x1, y) => s.push(L(x0, y, x1, y, 'glass'));
  if (o.style === 'sliding') { g(-hw, w * 0.05, -2.8); g(-w * 0.05, hw, 2.8); }
  else if (o.style === 'full' || o.style === 'picture') { g(-hw, hw, -2.6); g(-hw, hw, 2.6); }
  else if (o.style === 'strip') { s.push(L(-hw, 0, hw, 0, 'glassdash')); }
  else g(-hw, hw, 0);
  const mull = (x) => s.push(L(x, -ht, x, ht, 'jamb'));
  if (o.style === 'double' || o.style === 'shutter') mull(0);
  if (o.style === 'triple') { mull(-w / 6); mull(w / 6); }
  if (o.style === 'picture' && w > 180) { mull(-w / 6); mull(w / 6); }
  if (o.style === 'full') for (let i = 1; i < Math.max(2, Math.round(w / 90)); i++) mull(-hw + (i * w) / Math.max(2, Math.round(w / 90)));
  if (o.style === 'single' || o.style === 'vent') s.push(P(`M${-hw} ${ht}L${hw} ${ht + Math.min(26, w * 0.35)}`, 'door'));
  if (o.style === 'shutter') s.push(R(-hw - w * 0.46, -ht - 7, w * 0.46, 5, 0.5, 'leaf'), R(hw, -ht - 7, w * 0.46, 5, 0.5, 'leaf'));
  return s;
}

/* 3D parçalar (yerel çerçeve, z yerden cm) */
function opening3D(o, t, H) {
  const w = o.w, hw = w / 2, ht = t / 2, p = [];
  const top = Math.min(H - 2, (o.type === 'door' ? 0 : o.sill) + o.hgt);
  const frame = (z0, color, y0, y1) => p.push(B(-hw, y0, -hw + 5, y1, z0, top, color), B(hw - 5, y0, hw, y1, z0, top, color), B(-hw + 5, y0, hw - 5, y1, top - 5, top, color));
  if (o.type === 'door') {
    if (o.style === 'opening') { return p; }
    if (o.style === 'arch') { for (let i = 0; i < 6; i++) { const dx = (hw * (6 - i)) / 14, z0 = top - 36 + i * 6; p.push(B(-hw, -ht, -hw + dx, ht, z0, z0 + 6, 'wall'), B(hw - dx, -ht, hw, ht, z0, z0 + 6, 'wall')); } return p; }
    const fc = o.style === 'entry' ? 'dark' : o.style === 'slidingGlass' || o.style === 'garage' ? 'steel' : 'wood2';
    frame(0, fc, -ht - 0.6, ht + 0.6);
    const lc = o.style === 'entry' ? 'wood2' : 'wood';
    leaves(o).forEach((lf) => {
      const ang = 32, rad = (ang * Math.PI) / 180, len = lf.len - 5, y0 = lf.tail ? 0 : ht - 2, x0 = lf.x + lf.dir * (lf.tail ? 0 : 5);
      const at = (u) => [x0 + lf.dir * Math.cos(rad) * u, y0 + Math.sin(rad) * u];
      const c = at((len - (lf.tail || 0)) / 2), rot = lf.dir > 0 ? ang : 180 - ang, full = len + (lf.tail || 0);
      if (o.style === 'glass' || o.style === 'french') {
        p.push(O(c[0], c[1], full, 4, 0, 14, lc, rot), O(c[0], c[1], full, 4, top - 18, top - 6, lc, rot), O(c[0], c[1], full - 10, 1.4, 14, top - 18, 'glass', rot));
        [3, len - 3].forEach((u) => { const q = at(u); p.push(O(q[0], q[1], 7, 4, 14, top - 18, lc, rot)); });
      } else p.push(O(c[0], c[1], full, o.style === 'entry' ? 6 : 4, 0.5, top - 6, lc, rot));
      const k = at(len - 9); p.push(O(k[0], k[1], 9, 10, 100, 103, 'gold', rot));
    });
    if (o.style === 'sliding') p.push(B(-hw - w * 0.55, ht + 1, -hw + w * 0.45, ht + 5, 1, top, 'wood'), B(-hw - w * 0.55, ht + 1, hw, ht + 6, top, top + 5, 'steel'), B(-hw + w * 0.3, ht + 5, -hw + w * 0.33, ht + 8, 85, 125, 'dark'));
    if (o.style === 'pocket') p.push(B(-hw, -2, -hw + w * 0.4, 2, 1, top - 5, 'wood'), B(-hw + w * 0.32, 2, -hw + w * 0.34, 4, 90, 120, 'dark'));
    if (o.style === 'slidingGlass') [[-hw + 5, 4, -ht * 0.4], [-4, hw - 5, ht * 0.2]].forEach(([x0, x1, y]) => p.push(B(x0, y - 2, x0 + 5, y + 2, 0, top - 5, 'steel'), B(x1 - 5, y - 2, x1, y + 2, 0, top - 5, 'steel'), B(x0, y - 2, x1, y + 2, 0, 7, 'steel'), B(x0 + 5, y - 0.8, x1 - 5, y + 0.8, 7, top - 5, 'glass')));
    if (o.style === 'folding') for (let i = 0; i < 4; i++) { const seg = w * 0.14, dep = Math.min(32, w * 0.28), ang = (Math.atan2(i % 2 ? -dep : dep, seg) * 180) / Math.PI; p.push(O(-hw + seg * (i + 0.5), dep / 2, Math.hypot(seg, dep), 3, 1, top - 5, 'wood', ang)); }
    if (o.style === 'garage') for (let i = 0; i < 5; i++) p.push(B(-hw + 5, -3, hw - 5, 3, (i * (top - 5)) / 5 + 0.8, ((i + 1) * (top - 5)) / 5 - 0.8, 'cream'));
    return p;
  }
  const z0 = o.sill;
  if (o.style === 'bay') {
    const d = 45, pts = [[-hw, -ht], [-hw * 0.62, -ht - d], [hw * 0.62, -ht - d], [hw, -ht]];
    for (let i = 0; i < 3; i++) {
      const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
      p.push(O(cx, cy, len, 7, z0 - 6, z0, 'cream', ang), O(cx, cy, len, 7, top - 6, top, 'white', ang), O(cx, cy, len - 5, 1.4, z0, top - 6, 'glass', ang), O(a[0], a[1], 6, 6, z0, top, 'white', ang));
    }
    p.push(B(-hw, -ht, hw, ht + 8, z0 - 4, z0, 'marble'), B(-hw * 0.62, -ht - d, hw * 0.62, -ht, z0 - 6, z0 - 1, 'cream'));
    return p;
  }
  frame(z0, 'white', -ht * 0.5, ht * 0.5);
  p.push(B(-hw + 5, -ht * 0.5, hw - 5, ht * 0.5, z0, z0 + 5, 'white'), B(-hw + 5, -0.8, hw - 5, 0.8, z0 + 5, top - 5, 'glass'));
  if (o.sill > 25) p.push(B(-hw - 3, -ht, hw + 3, ht + 6, z0 - 3, z0, 'marble'));
  const mulls = o.style === 'double' || o.style === 'shutter' || o.style === 'sliding' ? 1 : o.style === 'triple' || o.style === 'picture' ? 2 : o.style === 'full' ? Math.max(1, Math.round(w / 90) - 1) : o.style === 'strip' ? 3 : 0;
  for (let i = 1; i <= mulls; i++) { const x = -hw + (i * w) / (mulls + 1); p.push(B(x - 2.5, -ht * 0.35, x + 2.5, ht * 0.35, z0 + 5, top - 5, 'white')); }
  if (o.style === 'shutter') [-1, 1].forEach((k) => { for (let i = 0; i < 12; i++) { const a = k < 0 ? -hw - w * 0.46 : hw, zz = z0 + (i * (top - z0)) / 12; p.push(B(a, -ht - 6, a + w * 0.46, -ht - 2, zz + 1, zz + (top - z0) / 12 - 1, 'green')); } });
  return p;
}

/* yerel (x, y) → dünya koordinatı */
function openingFrame(wall, o) {
  const d = MP.geo.wallDir(wall), nrm = MP.geo.nL(d), fx = o.hinge === 'end' ? -1 : 1, fy = o.side === -1 ? -1 : 1;
  const c = MP.geo.wallPoint(wall, o.pos);
  return {
    c, d, n: nrm, fx, fy, angle: (Math.atan2(d.y, d.x) * 180) / Math.PI,
    toWorld: (x, y) => ({ x: c.x + d.x * x * fx + nrm.x * y * fy, y: c.y + d.y * x * fx + nrm.y * y * fy }),
  };
}

const searchOpenings = MP.makeSearch(OPENINGS, (e) => (e.type === 'door' ? 'kapı' : 'pencere'));
Object.assign(MP, { OPENINGS, openingDef, leaves, opening2D, opening3D, openingFrame, searchOpenings });
})(typeof window !== 'undefined' ? window : globalThis);
