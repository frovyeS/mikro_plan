/* Mikro Plan · eşya aileleri (2): dekor, ofis, bahçe, spor, araç, yapı, tesisat */
(function (root) {
'use strict';
const MP = root.MP;
const { R, CR, C, E, P, L, PG, B, Y, K, O, legs, rp, rotRect, chairAt } = MP.draw;
const F = MP.families;
const join = (...parts) => ({ s: [].concat(...parts.map((a) => a.s)), p: [].concat(...parts.map((a) => a.p)) });
const move = (a, dx, dy) => ({
  s: a.s.map((q) => {
    if (q[0] === 'r') return ['r', q[1] + dx, q[2] + dy, q[3], q[4], q[5], q[6]];
    if (q[0] === 'c') return ['c', q[1] + dx, q[2] + dy, q[3], q[4]];
    if (q[0] === 'e') return ['e', q[1] + dx, q[2] + dy, q[3], q[4], q[5], q[6]];
    return ['p', q[1], q[2], (q[3] || 0) + dx, (q[4] || 0) + dy];
  }),
  p: a.p.map((q) => {
    if (q[0] === 'b') return ['b', q[1] + dx, q[2] + dy, q[3] + dx, q[4] + dy, q[5], q[6], q[7]];
    return [q[0], q[1] + dx, q[2] + dy, ...q.slice(3)];
  }),
});
MP.moveShape = move;

/* ---------- dekor ---------- */
F.plant = (w, h, z, o = {}) => {
  const r = Math.min(w, h) / 2, s = [], p = [];
  if (o.style === 'cactus') {
    s.push(C(0, 0, r * 0.8, 's'), C(0, 0, r * 0.36, 'l'), C(-r * 0.46, 0, r * 0.2, 'l'), C(r * 0.46, -r * 0.1, r * 0.2, 'l'));
    p.push(K(0, 0, r * 0.55, r * 0.75, 0, z * 0.22, 'terracotta'), Y(0, 0, r * 0.28, z * 0.22, z, 'leaf'), Y(-r * 0.52, 0, r * 0.16, z * 0.45, z * 0.75, 'leaf'), Y(r * 0.52, 0, r * 0.16, z * 0.55, z * 0.85, 'leaf'), B(-r * 0.52, -3, 0, 3, z * 0.45, z * 0.52, 'leaf'), B(0, -3, r * 0.52, 3, z * 0.55, z * 0.62, 'leaf'));
    return { s, p };
  }
  const k = o.style === 'palm' ? 9 : 7, len = o.style === 'palm' ? 0.62 : 0.5;
  s.push(C(0, 0, r, 'd'));
  for (let i = 0; i < k; i++) { const a = i * (360 / k) + 12, q = rp(0, 0, r * 0.46, 0, a); s.push(E(q[0], q[1], r * len, r * (o.style === 'palm' ? 0.12 : 0.21), 'l', a)); }
  s.push(C(0, 0, r * 0.14, 'k'));
  p.push(K(0, 0, r * 0.38, r * 0.5, 0, Math.min(40, z * 0.28), 'terracotta'));
  const h0 = Math.min(40, z * 0.28);
  if (o.style === 'palm') { p.push(Y(0, 0, 3, h0, z * 0.78, 'wood2')); for (let i = 0; i < 7; i++) { const a = i * 51.4, q = rp(0, 0, r * 0.5, 0, a); p.push(O(q[0], q[1], r, r * 0.24, z * 0.76 + (i % 3) * 5, z * 0.76 + (i % 3) * 5 + 3, 'leaf', a)); } p.push(K(0, 0, r * 0.28, 2, z * 0.8, z, 'leaf2')); }
  else if (o.style === 'flower') { p.push(K(0, 0, r * 0.35, r * 0.8, h0, z * 0.75, 'leaf')); for (let i = 0; i < 6; i++) { const q = rp(0, 0, r * 0.48, 0, i * 60); p.push(Y(q[0], q[1], r * 0.17, z * 0.75, z * (0.86 + (i % 2) * 0.1), i % 2 ? 'red' : 'gold')); } }
  else p.push(Y(0, 0, 2.5, h0, z * 0.5, 'wood2'), K(0, 0, r * 0.45, r, z * 0.4, z * 0.7, 'leaf'), K(0, 0, r * 0.9, r * 0.2, z * 0.7, z, 'leaf2'));
  return { s, p };
};
F.tree = (w, h, z, o = {}) => {
  const r = Math.min(w, h) / 2, s = [], p = [Y(0, 0, r * 0.1, 0, z * 0.42, 'wood2')];
  if (o.pine) {
    let d = '';
    for (let i = 0; i <= 24; i++) { const q = rp(0, 0, i % 2 ? r * 0.72 : r, 0, i * 15); d += (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }
    s.push(P(d + 'Z', 'l'), C(0, 0, r * 0.14, 'k'));
    p.push(K(0, 0, r, r * 0.3, z * 0.22, z * 0.58, 'leaf'), K(0, 0, r * 0.72, r * 0.2, z * 0.48, z * 0.8, 'leaf2'), K(0, 0, r * 0.48, 1, z * 0.72, z, 'leaf'));
  } else {
    s.push(C(0, 0, r * 0.74, 'l'));
    for (let i = 0; i < 8; i++) { const q = rp(0, 0, r * 0.66, 0, i * 45); s.push(C(q[0], q[1], r * 0.34, 'l')); }
    s.push(C(0, 0, r * 0.1, 'k'));
    p.push(K(0, 0, r * 0.45, r, z * 0.38, z * 0.66, 'leaf'), K(0, 0, r, r * 0.35, z * 0.66, z, 'leaf2'));
  }
  return { s, p };
};
F.rug = (w, h, z, o = {}) => {
  const hw = w / 2, hh = h / 2, ix = Math.min(11, w * 0.06), iy = Math.min(11, h * 0.08);
  if (o.shape === 'round') return { s: [E(0, 0, hw, hh, 's'), E(0, 0, hw - ix, hh - iy, 'd'), E(0, 0, hw * 0.4, hh * 0.4, 'n')], p: [Y(0, 0, hw, 0, 1.2, 'M', hh), Y(0, 0, hw * 0.6, 1.2, 1.5, 'N', hh * 0.6)] };
  const s = [R(-hw, -hh, w, h, 3, 's'), R(-hw + ix, -hh + iy, w - 2 * ix, h - 2 * iy, 2, 'd')];
  if (o.pattern) { s.push(PG([[0, -hh + iy * 2], [hw - ix * 2, 0], [0, hh - iy * 2], [-hw + ix * 2, 0]], 'n'), PG([[0, -hh * 0.35], [hw * 0.35, 0], [0, hh * 0.35], [-hw * 0.35, 0]], 'n')); }
  if (o.fringe) for (let i = 0; i <= 14; i++) { const y = -hh + (i * h) / 14; s.push(L(-hw - 6, y, -hw, y), L(hw, y, hw + 6, y)); }
  return { s, p: [B(-hw, -hh, hw, hh, 0, 1, 'M'), B(-hw + ix, -hh + iy, hw - ix, hh - iy, 1, 1.4, 'N')] };
};
F.thinwall = (w, h, z, o = {}) => {
  const hw = w / 2, hh = h / 2, z0 = o.elev === undefined ? 110 : o.elev;
  const s = [R(-hw, -hh, w, h, 1, o.st || 's')], p = [B(-hw, -hh, hw, hh - 1, z0, z, o.frame || 'wood2'), B(-hw + 3, hh - 1, hw - 3, hh, z0 + 3, z - 3, o.face || 'cream')];
  if (o.kind === 'mirror') s.push(L(-hw * 0.5, hh, -hw * 0.3, -hh), L(hw * 0.1, hh, hw * 0.3, -hh));
  if (o.kind === 'art') s.push(L(-hw + 3, 0, hw - 3, 0, 'f'));
  if (o.kind === 'board') s.push(L(-hw + 2, hh - 1.5, hw - 2, hh - 1.5, 'n'));
  return { s, p };
};
F.clock = (w, h) => ({ s: [R(-w / 2, -h / 2, w, h, h / 2, 's'), C(0, 0, h / 2, 'b')], p: [B(-w / 2, -h / 2, w / 2, h / 2 - 1, 160, 160 + w, 'dark'), B(-w * 0.4, h / 2 - 1, w * 0.4, h / 2, 160 + w * 0.1, 160 + w * 0.9, 'white'), B(-1, h / 2, 1, h / 2 + 0.5, 160 + w * 0.5, 160 + w * 0.82, 'black')] });
F.curtain = (w, h, z) => {
  const k = Math.max(4, Math.round(w / 18)); let d = `M${-w / 2} 0`;
  for (let i = 0; i < k; i++) d += `q${w / k / 2} ${i % 2 ? h * 0.9 : -h * 0.9} ${w / k} 0`;
  const p = [B(-w / 2, -2, w / 2, 2, z - 3, z, 'dark')];
  for (let i = 0; i < k; i++) p.push(B(-w / 2 + (i * w) / k, i % 2 ? -1 : -h / 2, -w / 2 + ((i + 1) * w) / k, i % 2 ? h / 2 : 1, 2, z - 3, i % 2 ? 'M' : 'N'));
  return { s: [R(-w / 2, -h / 2, w, h, 2, 'd'), P(d, 'n')], p };
};
F.divider = (w, h, z) => ({ s: [PG([[-w / 2, h / 2], [-w / 6, -h / 2], [w / 6, h / 2], [w / 2, -h / 2], [w / 2, -h / 2 + 4], [w / 6, h / 2 + 4], [-w / 6, -h / 2 + 4], [-w / 2, h / 2 + 4]], 's')], p: [0, 1, 2].map((i) => O(-w / 3 + (i * w) / 3, 2, Math.hypot(w / 3, h), 3, 4, z, 'wood', (i % 2 ? 1 : -1) * Math.atan2(h, w / 3) * 180 / Math.PI)) });
F.aquarium = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 2), R(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 2, 'w'), E(-w * 0.15, 0, 6, 3, 'n'), E(w * 0.2, -h * 0.08, 5, 2.5, 'n')], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, 70, 'wood2'), B(-w / 2 + 2, -h / 2 + 2, w / 2 - 2, h / 2 - 2, 70, z - 4, 'glass'), B(-w / 2, -h / 2, w / 2, h / 2, z - 4, z, 'dark')] });
F.vase = (w, h, z) => ({ s: [C(0, 0, Math.min(w, h) / 2), C(0, 0, Math.min(w, h) * 0.24, 's')], p: [K(0, 0, w * 0.25, w * 0.5, 0, z * 0.5, 'terracotta'), K(0, 0, w * 0.5, w * 0.2, z * 0.5, z, 'terracotta')] });
F.fireplace = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 2, 's'), PG([[-w * 0.3, h / 2], [-w * 0.2, -h * 0.2], [w * 0.2, -h * 0.2], [w * 0.3, h / 2]]), P(`M0 ${h * 0.32}q${-w * 0.1} ${-h * 0.14} 0 ${-h * 0.4}q${w * 0.02} ${h * 0.16} ${w * 0.07} ${h * 0.18}q${w * 0.03} ${h * 0.18} ${-w * 0.07} ${h * 0.22}`, 'n')], p: [B(-w / 2, -h / 2, -w * 0.3, h / 2, 0, z - 8, 'marble'), B(w * 0.3, -h / 2, w / 2, h / 2, 0, z - 8, 'marble'), B(-w * 0.3, -h / 2, w * 0.3, -h * 0.3, 0, z - 8, 'black'), B(-w * 0.3, -h * 0.3, w * 0.3, h / 2, 0, 12, 'marble'), B(-w * 0.3, -h * 0.3, w * 0.3, h / 2, z - 42, z - 8, 'marble'), K(0, 0, 11, 1, 12, 44, 'fire'), B(-w / 2 - 4, -h / 2, w / 2 + 4, h / 2 + 4, z - 8, z, 'wood2')] });
F.piano = (w, h, z, o = {}) => {
  const keys = (y0, y1, x0, x1) => { const s = [R(x0, y0, x1 - x0, y1 - y0, 1)]; for (let i = 1; i < 18; i++) s.push(L(x0 + (i * (x1 - x0)) / 18, y0, x0 + (i * (x1 - x0)) / 18, y1)); return s; };
  if (o.grand) return { s: [P(`M${-w / 2} ${h / 2 - 18}V${-h * 0.28}C${-w / 2} ${-h * 0.58} ${w * 0.05} ${-h * 0.56} ${w * 0.08} ${-h * 0.2}C${w * 0.1} ${h * 0.02} ${w / 2} 0 ${w / 2} ${h * 0.22}V${h / 2 - 18}Z`, 's'), ...keys(h / 2 - 18, h / 2, -w / 2, w / 2)], p: [...legs(-w / 2 + 6, -h * 0.2, w / 2 - 6, h / 2 - 22, 0, 70, 'black', 8), B(-w / 2, -h * 0.1, w / 2, h / 2 - 18, 70, z, 'black'), B(-w / 2, -h * 0.45, w * 0.08, -h * 0.1, 70, z, 'black'), B(-w / 2, h / 2 - 18, w / 2, h / 2, 70, 76, 'white')] };
  return { s: [R(-w / 2, -h / 2, w, h * 0.62, 2, 's'), ...keys(h * 0.12, h / 2, -w / 2 + 4, w / 2 - 4)], p: [B(-w / 2, -h / 2, w / 2, h * 0.12, 0, z, 'black'), B(-w / 2, h * 0.12, w / 2, h / 2, 68, 74, 'black'), B(-w / 2 + 5, h * 0.2, w / 2 - 5, h / 2 - 2, 74, 75, 'white'), B(-w / 2, h / 2 - 6, -w / 2 + 6, h / 2, 0, 68, 'black'), B(w / 2 - 6, h / 2 - 6, w / 2, h / 2, 0, 68, 'black')] };
};
F.guitar = (w, h, z) => ({ s: [E(0, h * 0.22, w / 2, h * 0.26, 's'), E(0, -h * 0.04, w * 0.36, h * 0.17, 's'), C(0, h * 0.14, w * 0.13, 'b'), R(-w * 0.07, -h / 2, w * 0.14, h * 0.36, 1)], p: [Y(0, 0, w * 0.5, 0, 3, 'dark', h * 0.2), Y(0, 0, w * 0.45, 12, z * 0.38, 'wood', 7), Y(0, 0, w * 0.32, z * 0.38, z * 0.55, 'wood', 6), B(-3, -3, 3, 3, z * 0.55, z, 'wood2')] });

/* ---------- aydınlatma ---------- */
F.lamp = (w, h, z, o = {}) => {
  const r = Math.min(w, h) / 2;
  if (o.style === 'table') return { s: [C(0, 0, r, 'b'), C(0, 0, r * 0.4, 's'), L(-r, 0, r, 0), L(0, -r, 0, r)], p: [Y(0, 0, r * 0.5, 0, 3, 'gold'), Y(0, 0, 1.5, 3, z * 0.55, 'gold'), K(0, 0, r, r * 0.6, z * 0.55, z, 'cream')] };
  if (o.style === 'arc') return { s: [C(0, h / 2 - w * 0.3, w * 0.3, 's'), P(`M0 ${h / 2 - w * 0.3}Q${w * 0.3} ${-h * 0.1} 0 ${-h / 2 + w * 0.4}`, 'n'), C(0, -h / 2 + w / 2, w / 2, 'd')], p: [Y(0, h / 2 - w * 0.3, w * 0.3, 0, 5, 'marble'), Y(0, h / 2 - w * 0.3, 1.8, 5, z, 'steel'), B(-1.5, -h / 2 + w / 2, 1.5, h / 2 - w * 0.3, z - 3, z, 'steel'), K(0, -h / 2 + w / 2, w * 0.46, w * 0.18, z - 28, z - 6, 'dark')] };
  return { s: [C(0, 0, r, 'b'), L(-r * 0.7, -r * 0.7, r * 0.7, r * 0.7), L(-r * 0.7, r * 0.7, r * 0.7, -r * 0.7), C(0, 0, r * 0.28, 's')], p: [Y(0, 0, r * 0.6, 0, 3, 'dark'), Y(0, 0, 1.6, 3, z - 30, 'dark'), K(0, 0, r, r * 0.65, z - 34, z, 'cream')] };
};
F.ceillamp = (w, h, z, o = {}) => {
  const r = Math.min(w, h) / 2, s = [C(0, 0, r, 'd')], p = [], H = o.drop || 240;
  if (o.style === 'chandelier') { for (let i = 0; i < 6; i++) { const q = rp(0, 0, r * 0.72, 0, i * 60); s.push(L(0, 0, q[0], q[1], 'd'), C(q[0], q[1], r * 0.18, 'd')); p.push(O(q[0] / 2, q[1] / 2, r * 0.72, 2, H + 8, H + 10, 'gold', i * 60), K(q[0], q[1], r * 0.18, r * 0.09, H + 10, H + 22, 'light')); } p.push(Y(0, 0, 1.5, H + 8, z, 'gold')); }
  else if (o.style === 'pendant') { s.push(C(0, 0, r * 0.35, 'd'), L(-r, 0, r, 0, 'd'), L(0, -r, 0, r, 'd')); p.push(Y(0, 0, 0.8, H + 22, z, 'dark'), K(0, 0, r, r * 0.25, H, H + 22, 'dark'), Y(0, 0, r * 0.5, H - 1, H, 'light')); }
  else if (o.style === 'spot') { const k = Math.max(2, Math.round(w / 35)); s.length = 0; s.push(R(-w / 2, -h / 2, w, h, h / 2, 'd')); p.push(B(-w / 2, -2, w / 2, 2, z - 4, z, 'dark')); for (let i = 0; i < k; i++) { const x = -w / 2 + ((i + 0.5) * w) / k; s.push(C(x, 0, h * 0.34, 'd')); p.push(K(x, 0, 5, 3, z - 14, z - 4, 'light')); } }
  else if (o.style === 'fan') { for (let i = 0; i < 4; i++) { const q = rp(0, 0, r * 0.58, 0, i * 90 + 20); s.push(E(q[0], q[1], r * 0.4, r * 0.13, 'd', i * 90 + 20)); p.push(O(q[0], q[1], r * 0.8, r * 0.22, H, H + 2, 'wood', i * 90 + 20)); } s.push(C(0, 0, r * 0.18, 'd')); p.push(Y(0, 0, r * 0.18, H - 4, H + 8, 'steel'), Y(0, 0, 2, H + 8, z, 'steel')); }
  else { s.push(C(0, 0, r * 0.6, 'd'), L(-r, 0, r, 0, 'd'), L(0, -r, 0, r, 'd')); p.push(K(0, 0, r * 0.8, r, z - 12, z, 'light')); }
  return { s, p };
};
F.walllamp = (w, h) => ({ s: [P(`M${-w / 2} ${-h / 2}A${w / 2} ${h} 0 0 0 ${w / 2} ${-h / 2}Z`, 'b'), L(0, h / 2, 0, h / 2 + 7), L(-w * 0.4, h * 0.2, -w * 0.55, h * 0.6), L(w * 0.4, h * 0.2, w * 0.55, h * 0.6)], p: [B(-w / 2, -h / 2, w / 2, -h / 2 + 3, 170, 190, 'gold'), K(0, 0, w * 0.2, w * 0.4, 175, 195, 'light')] });

/* ---------- elektronik / ısıtma ---------- */
F.tvwall = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 1, 'k'), L(-w * 0.2, h / 2 + 3, w * 0.2, h / 2 + 3, 'f')], p: [B(-w / 2, -h / 2, w / 2, h / 2 - 1, z - w * 0.57, z, 'dark'), B(-w / 2 + 1.5, h / 2 - 1, w / 2 - 1.5, h / 2, z - w * 0.57 + 1.5, z - 1.5, 'screen')] });
F.tvunit = (w, h, z) => {
  const a = F.cabinet(w, h, 50, { doors: 0, drawers: 1, cols: Math.max(2, Math.round(w / 60)), legs: true });
  const tw = Math.min(w * 0.72, 150);
  a.s = [R(-w / 2, -h / 2, w, h, 2), R(-tw / 2, -h * 0.16, tw, h * 0.2, 1.5, 'k'), L(-w / 2 + 1, h * 0.3, w / 2 - 1, h * 0.3, 'f')];
  a.p.push(B(-18, -h * 0.2, 18, h * 0.12, 50, 52, 'dark'), B(-3, -h * 0.12, 3, -h * 0.04, 52, 60, 'dark'), B(-tw / 2, -h * 0.12, tw / 2, -h * 0.03, 58, z, 'dark'), B(-tw / 2 + 1.5, -h * 0.03, tw / 2 - 1.5, -h * 0.03 + 0.8, 59.5, z - 1.5, 'screen'));
  return a;
};
F.monitor = (w, h, z) => ({ s: [R(-w / 2, -h * 0.2, w, h * 0.22, 1, 'k'), R(-w * 0.18, 0, w * 0.36, h / 2, 3, 's')], p: [B(-w * 0.18, -4, w * 0.18, h / 2, 76, 77.5, 'dark'), B(-3, -2, 3, 2, 77, 90, 'dark'), B(-w / 2, -3, w / 2, 0, 88, z, 'dark'), B(-w / 2 + 1, 0, w / 2 - 1, 0.6, 89, z - 1, 'screen')] });
F.laptop = (w, h) => ({ s: [R(-w / 2, -h / 2, w, h, 2), R(-w / 2 + 3, -h / 2 + 2, w - 6, h * 0.12, 1, 'k'), R(-w / 2 + 4, -h * 0.2, w - 8, h * 0.4, 1, 's'), R(-w * 0.16, h * 0.26, w * 0.32, h * 0.18, 1, 'n')], p: [B(-w / 2, -h / 2 + 3, w / 2, h / 2, 76, 78, 'steel'), B(-w / 2, -h / 2, w / 2, -h / 2 + 2, 76, 100, 'dark'), B(-w / 2 + 2, -h / 2 + 2, w / 2 - 2, -h / 2 + 2.6, 78, 98, 'screen')] });
F.pctower = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 2, 's'), C(0, h / 2 - 6, 2.5, 'k'), L(-w / 2 + 3, -h / 2 + 8, w / 2 - 3, -h / 2 + 8)], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, z, 'dark'), B(-2, h / 2, 2, h / 2 + 0.6, z - 10, z - 6, 'water')] });
F.speaker = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 3, 's'), C(0, 0, Math.min(w, h) * 0.32, 'b'), C(0, 0, Math.min(w, h) * 0.12, 'k')], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, z, 'dark'), B(-w * 0.34, h / 2, w * 0.34, h / 2 + 1, z * 0.55, z * 0.85, 'black'), B(-w * 0.24, h / 2, w * 0.24, h / 2 + 1, z * 0.15, z * 0.4, 'black')] });
F.device = (w, h, z, o = {}) => ({ s: [R(-w / 2, -h / 2, w, h, 4, o.elev ? 'd' : 'b'), R(-w * 0.34, -h * 0.28, w * 0.68, h * 0.34, 2, o.elev ? 'd' : 's'), C(w * 0.28, h * 0.28, 2.2, 'k')], p: [B(-w / 2, -h / 2, w / 2, h / 2, o.elev || 0, z, o.c || 'dark')] });
F.ac = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 5, 'd'), L(-w / 2 + 5, h * 0.18, w / 2 - 5, h * 0.18, 'd'), P(`M${-w * 0.25} ${h / 2 + 4}q6 8 0 16M0 ${h / 2 + 4}q6 8 0 16M${w * 0.25} ${h / 2 + 4}q6 8 0 16`, 'f')], p: [B(-w / 2, -h / 2, w / 2, h / 2, z - 30, z, 'white'), B(-w * 0.44, h / 2, w * 0.44, h / 2 + 0.8, z - 27, z - 23, 'dark')] });
F.acfloor = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 5), ...[-0.3, -0.1, 0.1, 0.3].map((x) => L(x * w, 0, x * w, h / 2 - 3))], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, z, 'white'), B(-w * 0.4, h / 2, w * 0.4, h / 2 + 0.8, z * 0.62, z * 0.9, 'dark')] });
F.acout = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 2), E(-w * 0.12, h * 0.16, w * 0.27, h * 0.24, 'n'), L(-w * 0.39, h * 0.16, w * 0.15, h * 0.16), L(w * 0.28, -h / 2, w * 0.28, h / 2)], p: [B(-w / 2, -h / 2, w / 2, h / 2, 5, z, 'cream'), B(-w * 0.38, h / 2, w * 0.14, h / 2 + 0.8, z * 0.2, z * 0.86, 'dark'), ...legs(-w * 0.4, -h * 0.4, w * 0.4, h * 0.4, 0, 5, 'dark', 4)] });
F.radiator = (w, h, z) => { const k = Math.max(4, Math.round(w / 8)), s = [R(-w / 2, -h / 2, w, h, 2)], p = []; for (let i = 0; i < k; i++) { const x = -w / 2 + (i * w) / k; if (i) s.push(L(x, -h / 2, x, h / 2)); p.push(B(x + 1, -h / 2, x + w / k - 1, h / 2, 12, z, 'white')); } p.push(B(-w / 2, -h / 4, w / 2, h / 4, 16, 20, 'steel'), B(-w / 2, -h / 4, w / 2, h / 4, z - 8, z - 4, 'steel')); return { s, p }; };
F.stoveheat = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 8, 's'), C(0, 0, Math.min(w, h) * 0.2, 'b'), R(-w * 0.28, h * 0.22, w * 0.56, h * 0.2, 2, 'n')], p: [...legs(-w / 2, -h / 2, w / 2, h / 2, 0, 12, 'black', 5), B(-w / 2, -h / 2, w / 2, h / 2, 12, z * 0.66, 'dark'), B(-w * 0.3, h / 2, w * 0.3, h / 2 + 0.8, 24, 44, 'fire'), Y(0, -h * 0.15, 7, z * 0.66, z + 90, 'black')] });
F.fan = (w, h, z) => { const r = Math.min(w, h) / 2, s = [C(0, 0, r, 'b')]; for (let i = 0; i < 3; i++) { const q = rp(0, 0, r * 0.45, 0, i * 120); s.push(E(q[0], q[1], r * 0.42, r * 0.2, 's', i * 120 + 25)); } s.push(C(0, 0, r * 0.14, 'k')); return { s, p: [Y(0, 0, r * 0.65, 0, 4, 'dark'), Y(0, 0, 2, 4, z - r, 'steel'), B(-r, 0, r, 6, z - 2 * r, z, 'glass'), Y(0, 3, r * 0.2, z - r - 6, z - r + 6, 'dark', 5)] }; };

/* ---------- ofis ---------- */
F.desk = (w, h, z, o = {}) => {
  const chair = o.chair !== false, d = chair ? Math.min(h * 0.58, 80) : h, y0 = -h / 2;
  const s = [R(-w / 2, y0, w, d, 3)], p = [B(-w / 2, y0, w / 2, y0 + d, 71, 75, o.top || 'wood'), B(-w / 2, y0, -w / 2 + 3, y0 + d, 0, 71, 'wood2'), B(w / 2 - 3, y0, w / 2, y0 + d, 0, 71, 'wood2'), B(-w / 2 + 3, y0 + 4, w / 2 - 3, y0 + 6, 35, 71, 'wood2')];
  if (o.drawers) { s.push(L(w / 2 - 40, y0, w / 2 - 40, y0 + d, 'f')); p.push(B(w / 2 - 40, y0 + 7, w / 2 - 3, y0 + d, 12, 71, 'cream'), B(w / 2 - 28, y0 + d, w / 2 - 15, y0 + d + 1, 55, 57, 'dark')); }
  if (o.monitor !== false) {
    const k = o.dual ? 2 : 1;
    for (let i = 0; i < k; i++) { const x = k === 2 ? (i ? 28 : -28) : -w * 0.04; s.push(R(x - 24, y0 + d * 0.18, 48, 5, 1, 'k'), R(x - 17, y0 + d * 0.52, 34, 13, 2, 's')); p.push(B(x - 24, y0 + d * 0.18, x + 24, y0 + d * 0.18 + 3, 86, 114, 'dark'), B(x - 23, y0 + d * 0.18 + 3, x + 23, y0 + d * 0.18 + 3.5, 87, 113, 'screen'), B(x - 2, y0 + d * 0.18, x + 2, y0 + d * 0.18 + 3, 75, 87, 'dark'), B(x - 17, y0 + d * 0.52, x + 17, y0 + d * 0.52 + 13, 75, 76.5, 'dark')); }
  }
  const a = { s, p };
  if (!chair) return a;
  const cd = Math.min(60, h - d + 16);
  return join(a, move(F.officechair(cd, cd, 95, {}), -w * 0.04, h / 2 - cd / 2));
};
F.ldesk = (w, h, z) => {
  const hw = w / 2, hh = h / 2, d = Math.min(70, w * 0.45, h * 0.45);
  const a = { s: [PG([[-hw, -hh], [hw, -hh], [hw, -hh + d], [-hw + d, -hh + d], [-hw + d, hh], [-hw, hh]]), R(-hw + d + 10, -hh + 12, 50, 5, 1, 'k'), R(-hw + d + 18, -hh + 34, 34, 13, 2, 's')], p: [B(-hw, -hh, hw, -hh + d, 71, 75, 'wood'), B(-hw, -hh + d, -hw + d, hh, 71, 75, 'wood'), B(hw - 3, -hh, hw, -hh + d, 0, 71, 'wood2'), B(-hw, hh - 3, -hw + d, hh, 0, 71, 'wood2'), B(-hw, -hh, -hw + 3, -hh + 3, 0, 71, 'wood2'), B(-hw + d + 10, -hh + 12, -hw + d + 60, -hh + 15, 86, 114, 'dark'), B(-hw + d + 33, -hh + 12, -hw + d + 37, -hh + 15, 75, 86, 'dark')] };
  return join(a, move(F.officechair(56, 56, 95, {}), -hw + d + 36, -hh + d + 24));
};
F.workstation = (w, h) => {
  const parts = [], uw = w / 2, uh = h / 2;
  [[-1, -1, 180], [1, -1, 180], [-1, 1, 0], [1, 1, 0]].forEach(([i, j, a]) => {
    let d = F.desk(uw - 4, uh - 2, 75, {});
    if (a === 180) d = { s: d.s.map((q) => (q[0] === 'r' ? ['r', -q[1] - q[3], -q[2] - q[4], q[3], q[4], q[5], q[6]] : q[0] === 'c' ? ['c', -q[1], -q[2], q[3], q[4]] : ['p', q[1], q[2], -(q[3] || 0), -(q[4] || 0), 180])), p: d.p.map((q) => (q[0] === 'b' ? ['b', -q[3], -q[4], -q[1], -q[2], q[5], q[6], q[7]] : q[0] === 'o' ? ['o', -q[1], -q[2], q[3], q[4], q[5], q[6], q[7], (q[8] || 0) + 180] : [q[0], -q[1], -q[2], ...q.slice(3)])) };
    parts.push(move(d, (i * uw) / 2, (j * uh) / 2));
  });
  const a = join(...parts);
  a.s.push(R(-w / 2, -2, w, 4, 1, 's'), R(-2, -h * 0.33, 4, h * 0.66, 1, 's'));
  a.p.push(B(-w / 2, -2, w / 2, 2, 75, 118, 'fabric2'));
  return a;
};
F.reception = (w, h, z) => {
  const hw = w / 2, hh = h / 2;
  const a = { s: [P(`M${-hw} ${-hh}H${-hw + 45}Q${-hw + 45} ${hh - 50} 0 ${hh - 50}Q${hw - 45} ${hh - 50} ${hw - 45} ${-hh}H${hw}Q${hw} ${hh} 0 ${hh}Q${-hw} ${hh} ${-hw} ${-hh}Z`, 'b'), P(`M${-hw + 14} ${-hh}Q${-hw + 14} ${hh - 16} 0 ${hh - 16}Q${hw - 14} ${hh - 16} ${hw - 14} ${-hh}`, 'f')], p: [B(-hw, -hh, -hw + 45, hh - 45, 0, z, 'M'), B(hw - 45, -hh, hw, hh - 45, 0, z, 'M'), B(-hw + 30, hh - 52, hw - 30, hh - 4, 0, z, 'M'), B(-hw, -hh, -hw + 48, hh - 44, z, z + 4, 'marble'), B(hw - 48, -hh, hw, hh - 44, z, z + 4, 'marble'), B(-hw + 28, hh - 54, hw - 28, hh, z, z + 4, 'marble')] };
  return join(a, move(F.officechair(52, 52, 95, {}), 0, -hh + 40));
};
F.copier = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 4), R(-w * 0.36, -h * 0.36, w * 0.72, h * 0.5, 3, 's'), R(-w * 0.3, h * 0.24, w * 0.6, h * 0.14, 1, 'n')], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, z - 12, 'cream'), B(-w / 2, -h / 2, w / 2, h * 0.2, z - 12, z, 'dark'), B(-w * 0.3, h / 2, w * 0.3, h / 2 + 8, z * 0.55, z * 0.58, 'steel')] });

/* ---------- kafe / mağaza ---------- */
F.booth = (w, h, z) => {
  const bd = Math.min(55, h * 0.28);
  const bench = (y, flip) => { const a = F.sofa(w, bd, 100, { noArm: true, seats: 2 }); if (!flip) return move(a, 0, y); return move({ s: a.s.map((q) => (q[0] === 'r' ? ['r', q[1], -q[2] - q[4], q[3], q[4], q[5], q[6]] : q)), p: a.p.map((q) => (q[0] === 'b' ? ['b', q[1], -q[4], q[3], -q[2], q[5], q[6], q[7]] : q)) }, 0, y); };
  const t = F.table(w - 14, h - 2 * bd - 12, 75, {});
  return join(bench(-h / 2 + bd / 2), bench(h / 2 - bd / 2, true), t);
};
F.barcounter = (w, h, z) => {
  const body = F.cabinet(w, h - 40, z, { top: 'wood2', c: 'M' });
  const a = { s: [R(-w / 2, -h / 2, w, h - 40, 2), R(-w / 2 + 6, -h / 2 + 6, w - 12, h - 52, 2, 'n')], p: move(body, 0, -20).p };
  const k = Math.max(2, Math.floor(w / 60));
  for (let i = 0; i < k; i++) { const x = -w / 2 + ((i + 0.5) * w) / k; a.s.push(C(x, h / 2 - 18, 17), C(x, h / 2 - 18, 11, 's')); a.p.push(Y(x, h / 2 - 18, 3, 0, 74, 'steel'), Y(x, h / 2 - 18, 17, 74, 80, 'fabric')); }
  return a;
};
F.cashdesk = (w, h, z) => {
  const a = F.cabinet(w, h, z, { top: 'wood', doors: 2 });
  a.s = [R(-w / 2, -h / 2, w, h, 3), R(-w * 0.3, -h * 0.24, 36, h * 0.48, 2, 's'), R(w * 0.1, -h * 0.16, 28, h * 0.32, 1, 'k')];
  a.p.push(B(-w * 0.3, -h * 0.24, -w * 0.3 + 36, h * 0.2, z, z + 12, 'dark'), B(w * 0.1, -4, w * 0.1 + 28, 0, z, z + 28, 'dark'));
  return a;
};
F.vitrine = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 3), R(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 2, 'w'), L(0, -h / 2 + 4, 0, h / 2 - 4)], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, 18, 'dark'), B(-w / 2, -h / 2, w / 2, -h / 2 + 3, 18, z - 8, 'white'), B(-w / 2 + 3, -h / 2 + 3, w / 2 - 3, h / 2 - 3, 18, z - 8, 'glass'), ...[0.3, 0.52, 0.72].map((f) => B(-w / 2 + 5, -h / 2 + 5, w / 2 - 5, h / 2 - 5, z * f, z * f + 2, 'steel')), B(-w / 2, -h / 2, w / 2, h / 2, z - 8, z, 'dark')] });
F.gondola = (w, h, z) => { const a = F.shelf(w, h / 2, z, { c: 'steel' }), s = [R(-w / 2, -h / 2, w, h, 2), L(-w / 2, 0, w / 2, 0, 'n')], k = Math.max(2, Math.round(w / 50)); for (let i = 1; i < k; i++) s.push(L(-w / 2 + (i * w) / k, -h / 2, -w / 2 + (i * w) / k, h / 2)); const back = a.p.map((q) => (q[0] === 'b' ? ['b', q[1], -q[4] - h / 4, q[3], -q[2] - h / 4, q[5], q[6], q[7]] : q)); return { s, p: [...move(a, 0, h / 4).p, ...back] }; };
F.clothrack = (w, h, z) => { const s = [R(-w / 2, -h / 2, w, h, 3, 'd'), L(-w / 2, 0, w / 2, 0, 'n')], p = [B(-w / 2, -2, -w / 2 + 3, 2, 0, z, 'steel'), B(w / 2 - 3, -2, w / 2, 2, 0, z, 'steel'), B(-w / 2, -1.5, w / 2, 1.5, z - 3, z, 'steel')], k = Math.max(4, Math.floor(w / 12)), pal = ['fabric', 'sand', 'red', 'cream', 'green', 'dark']; for (let i = 0; i < k; i++) { const x = -w / 2 + 6 + (i * (w - 12)) / (k - 1); s.push(L(x - 2, -h * 0.42, x + 2, h * 0.42)); p.push(B(x - 2, -h * 0.4, x + 2, h * 0.4, z - 85 - (i % 3) * 8, z - 8, pal[i % pal.length])); } return { s, p }; };
F.mannequin = (w, h, z) => ({ s: [E(0, 0, w / 2, h * 0.3), C(0, 0, h * 0.3, 's')], p: [Y(0, 0, w * 0.35, 0, 3, 'dark'), Y(0, 0, 2, 3, z * 0.48, 'steel'), K(0, 0, w * 0.3, w * 0.48, z * 0.48, z * 0.82, 'cream'), Y(0, 0, 8, z * 0.86, z, 'cream')] });
F.vending = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 4), R(-w / 2 + 5, h / 2 - 10, w * 0.65, 6, 1, 'w'), C(w * 0.3, h / 2 - 7, 3, 'k'), L(-w / 2 + 5, -h / 2 + 5, w / 2 - 5, h * 0.18, 'f')], p: [B(-w / 2, -h / 2, w / 2, h / 2 - 1, 0, z, 'M'), B(-w / 2 + 6, h / 2 - 1, w * 0.18, h / 2, z * 0.35, z - 12, 'screen'), B(w * 0.26, h / 2 - 1, w / 2 - 6, h / 2, z * 0.55, z * 0.75, 'dark')] });

/* ---------- çocuk ---------- */
F.toybox = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 6), PG([[-w * 0.25, h * 0.15], [-w * 0.12, -h * 0.2], [0, h * 0.15]], 's'), C(w * 0.2, 0, Math.min(w, h) * 0.18, 's')], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, z - 6, 'M'), B(-w / 2 - 1, -h / 2 - 1, w / 2 + 1, h / 2 + 1, z - 6, z, 'sand')] });
F.playmat = (w, h) => { const s = [R(-w / 2, -h / 2, w, h, 8, 's')]; for (let i = 1; i < 4; i++) s.push(L(-w / 2 + (i * w) / 4, -h / 2, -w / 2 + (i * w) / 4, h / 2, 'd'), L(-w / 2, -h / 2 + (i * h) / 4, w / 2, -h / 2 + (i * h) / 4, 'd')); const p = [], pal = ['fabric', 'sand', 'green', 'red']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) p.push(B(-w / 2 + (i * w) / 4, -h / 2 + (j * h) / 4, -w / 2 + ((i + 1) * w) / 4, -h / 2 + ((j + 1) * h) / 4, 0, 1.5, pal[(i + j) % 4])); return { s, p }; };
F.highchair = (w, h, z) => { const a = chairAt(0, -h * 0.08, 0, w * 0.74, h * 0.7); return { s: [...a.s, R(-w / 2, h * 0.18, w, h * 0.3, 8)], p: [...legs(-w / 2, -h / 2, w / 2, h / 2, 0, 55, 'wood', 4), B(-w * 0.3, -h * 0.35, w * 0.3, h * 0.2, 55, 60, 'M'), B(-w * 0.3, -h * 0.38, w * 0.3, -h * 0.3, 60, z, 'M'), B(-w / 2, h * 0.18, w / 2, h * 0.48, 72, 76, 'white')] }; };
F.changing = (w, h, z) => { const a = F.cabinet(w, h, z - 8, { drawers: 3 }); a.s = [R(-w / 2, -h / 2, w, h, 3), R(-w * 0.4, -h * 0.34, w * 0.8, h * 0.68, 12, 's'), C(-w * 0.2, 0, h * 0.16, 'n')]; a.p.push(B(-w / 2 + 3, -h / 2 + 3, w / 2 - 3, h / 2 - 3, z - 8, z, 'sand')); return a; };
F.tent = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 3, 's'), L(-w / 2, -h / 2, w / 2, h / 2), L(w / 2, -h / 2, -w / 2, h / 2)], p: [K(0, 0, Math.min(w, h) / 2, 3, 0, z, 'M')] });
F.stroller = (w, h) => ({ s: [R(-w * 0.34, -h * 0.28, w * 0.68, h * 0.56, w * 0.3), P(`M${-w * 0.34} 0A${w * 0.34} ${h * 0.28} 0 0 1 ${w * 0.34} 0Z`, 's'), L(-w * 0.34, h * 0.36, w * 0.34, h * 0.36, 'n'), L(-w * 0.34, h * 0.36, -w * 0.28, h * 0.2), L(w * 0.34, h * 0.36, w * 0.28, h * 0.2), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => R(i * w * 0.44 - 4, j * h * 0.32 - 8, 8, 16, 3, 'k'))], p: [...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => B(i * w * 0.44 - 3, j * h * 0.32 - 8, i * w * 0.44 + 3, j * h * 0.32 + 8, 0, 18, 'black')), B(-w * 0.3, -h * 0.28, w * 0.3, h * 0.28, 42, 62, 'M'), B(-w * 0.3, -h * 0.28, w * 0.3, 0, 62, 88, 'dark'), B(-w * 0.34, h * 0.34, w * 0.34, h * 0.38, 96, 99, 'steel')] });

/* ---------- bahçe ---------- */
F.lounger = (w, h) => ({ s: [R(-w / 2, -h / 2, w, h, 8), R(-w / 2 + 4, -h / 2 + 4, w - 8, h * 0.28, 6, 's'), ...[0.45, 0.58, 0.71, 0.84].map((f) => L(-w / 2 + 6, -h / 2 + h * f, w / 2 - 6, -h / 2 + h * f))], p: [...legs(-w / 2 + 3, -h / 2 + 3, w / 2 - 3, h / 2 - 3, 0, 28, 'wood2', 5), B(-w / 2, -h / 2 + h * 0.3, w / 2, h / 2, 28, 36, 'M'), B(-w / 2, -h / 2 + h * 0.15, w / 2, -h / 2 + h * 0.3, 34, 52, 'M'), B(-w / 2, -h / 2, w / 2, -h / 2 + h * 0.15, 48, 70, 'M')] });
F.parasol = (w, h, z) => { const r = Math.min(w, h) / 2, pts = [], s = []; for (let i = 0; i < 8; i++) pts.push(rp(0, 0, r, 0, i * 45 + 22.5)); s.push(PG(pts, 'd')); pts.forEach((q) => s.push(L(0, 0, q[0], q[1], 'd'))); s.push(C(0, 0, 4, 'k')); return { s, p: [Y(0, 0, 22, 0, 6, 'dark'), Y(0, 0, 2.5, 6, z, 'steel'), K(0, 0, r, 2, z - 35, z, 'M')] }; };
F.bbq = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 6, 's'), R(-w * 0.28, -h * 0.34, w * 0.56, h * 0.68, 3), ...[-0.18, -0.06, 0.06, 0.18].map((x) => L(x * w, -h * 0.3, x * w, h * 0.3))], p: [...legs(-w * 0.35, -h * 0.4, w * 0.35, h * 0.4, 0, z - 30, 'black', 4), B(-w * 0.3, -h / 2, w * 0.3, h / 2, z - 30, z - 8, 'black'), B(-w * 0.3, -h / 2, w * 0.3, h / 2, z - 8, z, 'dark'), B(-w / 2, -h * 0.36, -w * 0.3, h * 0.36, z - 14, z - 10, 'wood'), B(w * 0.3, -h * 0.36, w / 2, h * 0.36, z - 14, z - 10, 'wood')] });
F.swing = (w, h, z) => { const a = move(F.sofa(w * 0.82, h * 0.6, 55, { arm: 8, seats: 2 }), 0, 0); return { s: [R(-w / 2, -h / 2, w, h, 6, 'd'), ...a.s], p: [...a.p.filter((q) => q[0] === 'b' && q[5] >= 10).map((q) => ['b', q[1], q[2], q[3], q[4], q[5] + 32, q[6] + 32, q[7]]), ...legs(-w / 2, -h / 2, w / 2, h / 2, 0, z - 6, 'wood2', 7), B(-w / 2, -4, w / 2, 4, z - 6, z, 'wood2'), B(-w * 0.4, -1, -w * 0.39, 1, 65, z - 6, 'steel'), B(w * 0.39, -1, w * 0.4, 1, 65, z - 6, 'steel')] }; };
F.planter = (w, h, z) => { const s = [R(-w / 2, -h / 2, w, h, 3, 's')], k = Math.max(2, Math.round(w / 28)), p = [B(-w / 2, -h / 2, w / 2, h / 2, 0, z * 0.6, 'M')]; for (let i = 0; i < k; i++) { const x = -w / 2 + ((i + 0.5) * w) / k, r = Math.min(h * 0.38, w / k / 2); s.push(C(x, 0, r, 'l'), C(x, 0, r * 0.25, 'k')); p.push(K(x, 0, r * 0.7, r, z * 0.6, z * 0.84, 'leaf'), K(x, 0, r, 2, z * 0.84, z, 'leaf2')); } return { s, p }; };
F.pool = (w, h, z, o = {}) => o.round ? { s: [E(0, 0, w / 2, h / 2), E(0, 0, w / 2 - 14, h / 2 - 14, 'w'), P(`M${-w * 0.2} ${-h * 0.1}q${w * 0.07} -12 ${w * 0.14} 0t${w * 0.14} 0M${-w * 0.14} ${h * 0.12}q${w * 0.07} -12 ${w * 0.14} 0t${w * 0.14} 0`, 'f')], p: [Y(0, 0, w / 2, 0, z - 4, 'cream', h / 2), Y(0, 0, w / 2 - 12, z - 4, z - 3, 'water', h / 2 - 12)] } : { s: [R(-w / 2, -h / 2, w, h, 14), R(-w / 2 + 20, -h / 2 + 20, w - 40, h - 40, 8, 'w'), P(`M${-w * 0.2} ${-h * 0.1}q${w * 0.07} -12 ${w * 0.14} 0t${w * 0.14} 0M0 ${h * 0.14}q${w * 0.07} -12 ${w * 0.14} 0t${w * 0.14} 0`, 'f'), L(w / 2 - 20, h * 0.12, w / 2 - 44, h * 0.12), L(w / 2 - 20, h * 0.24, w / 2 - 44, h * 0.24)], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, 4, 'cream'), B(-w / 2 + 18, -h / 2 + 18, w / 2 - 18, h / 2 - 18, 4, 5, 'water')] };
F.hammock = (w, h) => ({ s: [P(`M${-w / 2} 0Q0 ${-h * 0.8} ${w / 2} 0Q0 ${h * 0.8} ${-w / 2} 0Z`, 's'), L(-w * 0.28, -h * 0.24, -w * 0.28, h * 0.24), L(w * 0.28, -h * 0.24, w * 0.28, h * 0.24), C(-w / 2, 0, 5, 'k'), C(w / 2, 0, 5, 'k')], p: [Y(-w / 2 + 4, 0, 4, 0, 110, 'wood2'), Y(w / 2 - 4, 0, 4, 0, 110, 'wood2'), B(-w * 0.34, -h * 0.34, w * 0.34, h * 0.34, 42, 47, 'M'), O(-w * 0.41, 0, w * 0.18, 4, 62, 66, 'cream', 0), O(w * 0.41, 0, w * 0.18, 4, 62, 66, 'cream', 0)] });
F.gazebo = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 4, 'd'), L(-w / 2, -h / 2, w / 2, h / 2, 'd'), L(w / 2, -h / 2, -w / 2, h / 2, 'd'), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => CR((i * (w - 12)) / 2, (j * (h - 12)) / 2, 12, 12, 1, 's'))], p: [...legs(-w / 2, -h / 2, w / 2, h / 2, 0, z - 50, 'wood', 10), B(-w / 2, -h / 2, w / 2, -h / 2 + 8, z - 50, z - 42, 'wood2'), B(-w / 2, h / 2 - 8, w / 2, h / 2, z - 50, z - 42, 'wood2'), B(-w / 2, -h / 2, -w / 2 + 8, h / 2, z - 50, z - 42, 'wood2'), B(w / 2 - 8, -h / 2, w / 2, h / 2, z - 50, z - 42, 'wood2')] });
F.fountain = (w, h, z) => ({ s: [E(0, 0, w / 2, h / 2), E(0, 0, w * 0.4, h * 0.4, 'w'), C(0, 0, w * 0.14), C(0, 0, w * 0.06, 'w')], p: [Y(0, 0, w / 2, 0, 30, 'marble', h / 2), Y(0, 0, w * 0.43, 30, 31, 'water', h * 0.43), Y(0, 0, 8, 30, z - 14, 'marble'), K(0, 0, 8, w * 0.18, z - 14, z, 'marble')] });
F.fence = (w, h, z) => { const k = Math.max(3, Math.round(w / 16)), s = [L(-w / 2, 0, w / 2, 0, 'n')], p = [B(-w / 2, -1.5, w / 2, 1.5, z * 0.25, z * 0.32, 'wood2'), B(-w / 2, -1.5, w / 2, 1.5, z * 0.72, z * 0.79, 'wood2')]; for (let i = 0; i <= k; i++) { const x = -w / 2 + 2 + (i * (w - 4)) / k; s.push(CR(x, 0, 4, h, 1, 's')); p.push(B(x - 2, -h / 2, x + 2, h / 2, 0, z, 'wood')); } return { s, p }; };
F.grass = (w, h) => { const s = [R(-w / 2, -h / 2, w, h, 6, 'l')]; for (let i = 0; i < 14; i++) { const x = -w * 0.42 + ((i * 37) % 85) / 100 * w, y = -h * 0.42 + ((i * 53) % 84) / 100 * h; s.push(P(`M${x - 4} ${y - 4}L${x} ${y + 2}L${x + 4} ${y - 4}`, 'f')); } return { s, p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, 1.2, 'leaf2')] }; };

/* ---------- spor / hobi ---------- */
F.treadmill = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 8), R(-w * 0.34, -h * 0.24, w * 0.68, h * 0.7, 4, 's'), R(-w * 0.4, -h / 2 + 4, w * 0.8, h * 0.12, 3, 'k'), L(-w * 0.44, -h * 0.36, -w * 0.44, h * 0.1, 'n'), L(w * 0.44, -h * 0.36, w * 0.44, h * 0.1, 'n')], p: [B(-w / 2, -h * 0.3, w / 2, h / 2, 0, 14, 'dark'), B(-w * 0.34, -h * 0.26, w * 0.34, h * 0.46, 14, 15, 'black'), B(-w / 2, -h / 2, -w / 2 + 6, -h * 0.38, 0, z, 'steel'), B(w / 2 - 6, -h / 2, w / 2, -h * 0.38, 0, z, 'steel'), B(-w / 2, -h / 2, w / 2, -h * 0.4, z - 20, z, 'dark'), B(-w / 2, -h * 0.4, -w / 2 + 4, 0, z - 32, z - 28, 'steel'), B(w / 2 - 4, -h * 0.4, w / 2, 0, z - 32, z - 28, 'steel')] });
F.bike = (w, h, z) => ({ s: [R(-w * 0.12, -h / 2, w * 0.24, h, 4, 's'), L(-w / 2, -h * 0.32, w / 2, -h * 0.32, 'n'), E(0, h * 0.2, w * 0.28, h * 0.12), C(0, -h * 0.1, w * 0.22, 'n'), L(-w * 0.4, h * 0.42, w * 0.4, h * 0.42, 'n')], p: [B(-w / 2, -h / 2 + 2, w / 2, -h / 2 + 10, 0, 6, 'dark'), B(-w / 2, h / 2 - 10, w / 2, h / 2 - 2, 0, 6, 'dark'), B(-4, -h * 0.4, 4, h * 0.4, 20, 28, 'dark'), Y(0, -h * 0.2, 4, 20, 55, 'dark', 20), B(-3, -h * 0.34, 3, -h * 0.28, 28, z, 'steel'), B(-w / 2, -h * 0.35, w / 2, -h * 0.29, z - 5, z, 'black'), B(-3, h * 0.17, 3, h * 0.23, 28, z * 0.72, 'steel'), B(-w * 0.2, h * 0.1, w * 0.2, h * 0.32, z * 0.72, z * 0.8, 'black')] });
F.benchpress = (w, h, z) => ({ s: [R(-w * 0.14, -h / 2 + 10, w * 0.28, h - 10, 6, 's'), L(-w / 2, -h * 0.28, w / 2, -h * 0.28, 'n'), ...[-1, 1].map((i) => CR(i * w * 0.4, -h * 0.28, 9, h * 0.3, 3, 'k')), ...[-1, 1].map((i) => CR(i * w * 0.22, -h * 0.32, 7, 16, 2, 'b'))], p: [B(-w * 0.14, -h * 0.4, w * 0.14, h / 2, 40, 48, 'black'), ...legs(-w * 0.14, -h * 0.4, w * 0.14, h / 2, 0, 40, 'steel', 5), B(-w * 0.26, -h * 0.34, -w * 0.2, -h * 0.28, 0, z, 'steel'), B(w * 0.2, -h * 0.34, w * 0.26, -h * 0.28, 0, z, 'steel'), B(-w / 2, -h * 0.3, w / 2, -h * 0.26, z, z + 4, 'steel'), ...[-1, 1].map((i) => B(i * w * 0.4 - 4, -h * 0.43, i * w * 0.4 + 4, -h * 0.13, z - 18, z + 22, 'black'))] });
F.yogamat = (w, h) => ({ s: [R(-w / 2, -h / 2, w, h, 5, 's'), E(0, -h / 2 + 7, w / 2 - 2, 4, 'n'), L(-w * 0.2, 0, w * 0.2, 0, 'f')], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, 1.2, 'M'), Y(0, -h / 2 + 7, w / 2, 1.2, 8, 'M', 5)] });
F.pingpong = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 2, 's'), R(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 0, 'n'), L(0, -h / 2 - 8, 0, h / 2 + 8, 'n'), L(-w / 2 + 4, 0, w / 2 - 4, 0)], p: [...legs(-w * 0.42, -h * 0.42, w * 0.42, h * 0.42, 0, z - 4, 'dark', 5), B(-w / 2, -h / 2, w / 2, h / 2, z - 4, z, 'M'), B(-1, -h / 2 - 8, 1, h / 2 + 8, z, z + 14, 'white'), B(-w / 2, -0.8, w / 2, 0.8, z, z + 0.4, 'white')] });
F.billiard = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 10, 's'), R(-w / 2 + 13, -h / 2 + 13, w - 26, h - 26, 2, 'l'), ...[-1, 0, 1].flatMap((i) => [-1, 1].map((j) => C(i * (w / 2 - 14), j * (h / 2 - 14), 6, 'k'))), C(-w * 0.2, 0, 3.4), ...[0, 1, 2].flatMap((i) => Array.from({ length: i + 1 }, (_, j) => C(w * 0.18 + i * 6, (j - i / 2) * 7, 3.4)))], p: [...legs(-w * 0.45, -h * 0.4, w * 0.45, h * 0.4, 0, z - 22, 'wood2', 14), B(-w / 2, -h / 2, w / 2, h / 2, z - 22, z - 3, 'wood2'), B(-w / 2 + 12, -h / 2 + 12, w / 2 - 12, h / 2 - 12, z - 3, z - 2, 'felt'), B(-w / 2, -h / 2, w / 2, -h / 2 + 12, z - 3, z + 3, 'wood2'), B(-w / 2, h / 2 - 12, w / 2, h / 2, z - 3, z + 3, 'wood2'), B(-w / 2, -h / 2 + 12, -w / 2 + 12, h / 2 - 12, z - 3, z + 3, 'wood2'), B(w / 2 - 12, -h / 2 + 12, w / 2, h / 2 - 12, z - 3, z + 3, 'wood2'), Y(-w * 0.2, 0, 3, z - 2, z + 3, 'white'), Y(w * 0.2, 0, 3, z - 2, z + 3, 'red'), Y(w * 0.24, 4, 3, z - 2, z + 3, 'gold')] });
F.foosball = (w, h, z) => ({ s: [R(-w / 2, -h * 0.4, w, h * 0.8, 4, 's'), R(-w / 2 + 6, -h * 0.4 + 5, w - 12, h * 0.8 - 10, 2, 'l'), ...[-0.33, -0.11, 0.11, 0.33].flatMap((x, i) => [L(x * w, -h / 2, x * w, h / 2, 'n'), CR(x * w, i % 2 ? h / 2 : -h / 2, 5, 12, 2, 'k')])], p: [...legs(-w / 2, -h * 0.4, w / 2, h * 0.4, 0, z - 24, 'wood2', 8), B(-w / 2, -h * 0.4, w / 2, h * 0.4, z - 24, z - 8, 'wood'), B(-w / 2 + 5, -h * 0.36, w / 2 - 5, h * 0.36, z - 8, z - 7, 'felt'), B(-w / 2, -h * 0.4, w / 2, -h * 0.36, z - 8, z, 'wood'), B(-w / 2, h * 0.36, w / 2, h * 0.4, z - 8, z, 'wood'), ...[-0.33, -0.11, 0.11, 0.33].map((x) => B(x * w - 1, -h / 2, x * w + 1, h / 2, z - 3, z - 1, 'steel'))] });
F.punchbag = (w, h, z) => ({ s: [C(0, 0, Math.min(w, h) / 2, 'd'), C(0, 0, Math.min(w, h) * 0.32, 's'), C(0, 0, 3, 'k')], p: [Y(0, 0, w * 0.34, 70, 190, 'red'), Y(0, 0, 1.2, 190, z, 'steel')] });
F.dumbbells = (w, h, z) => { const s = [R(-w / 2, -h / 2, w, h, 3)], p = [...legs(-w / 2, -h / 2, w / 2, h / 2, 0, z - 6, 'steel', 4), B(-w / 2, -h / 2, w / 2, h / 2, z - 30, z - 26, 'dark'), B(-w / 2, -h / 2, w / 2, h / 2, z - 6, z - 2, 'dark')], k = Math.max(3, Math.floor(w / 24)); for (let i = 0; i < k; i++) { const x = -w / 2 + ((i + 0.5) * w) / k; s.push(L(x, -h * 0.3, x, h * 0.3, 'n'), CR(x, -h * 0.3, 12, h * 0.22, 3, 'k'), CR(x, h * 0.3, 12, h * 0.22, 3, 'k')); p.push(B(x - 6, -h * 0.4, x + 6, -h * 0.2, z - 2, z + 10, 'black'), B(x - 6, h * 0.2, x + 6, h * 0.4, z - 2, z + 10, 'black'), B(x - 1.5, -h * 0.3, x + 1.5, h * 0.3, z + 2, z + 5, 'steel')); } return { s, p }; };
F.easel = (w, h, z) => ({ s: [CR(0, -h * 0.1, w, 7, 1), L(-w * 0.4, -h * 0.1, -w * 0.4, h / 2, 'n'), L(w * 0.4, -h * 0.1, w * 0.4, h / 2, 'n'), L(0, -h * 0.1, 0, -h / 2, 'n')], p: [B(-w * 0.42, h * 0.3, -w * 0.36, h * 0.36, 0, z, 'wood'), B(w * 0.36, h * 0.3, w * 0.42, h * 0.36, 0, z, 'wood'), B(-2, -h / 2, 2, -h / 2 + 4, 0, z, 'wood'), B(-w / 2, -h * 0.1, w / 2, -h * 0.02, 70, z - 15, 'white')] });
F.sewing = (w, h, z) => { const a = F.desk(w, h, 75, { monitor: false, chair: false }); a.s.push(R(-w * 0.22, -h * 0.2, w * 0.44, h * 0.34, 5, 's'), C(w * 0.18, -h * 0.03, 5, 'k')); a.p.push(B(-w * 0.22, -h * 0.14, w * 0.22, h * 0.08, 75, 81, 'white'), B(w * 0.1, -h * 0.14, w * 0.22, h * 0.08, 81, 100, 'white'), B(-w * 0.2, -h * 0.1, w * 0.22, h * 0.04, 96, 104, 'white')); return a; };

/* ---------- araç / garaj ---------- */
F.car = (w, h, z, o = {}) => {
  const hw = w / 2, hh = h / 2, cabA = o.type === 'hatch' || o.type === 'suv' ? 0.42 : 0.28, cabF = -0.2;
  const s = [P(`M${-hw + 18} ${-hh}H${hw - 18}Q${hw} ${-hh + 6} ${hw} ${-hh + 44}V${hh - 34}Q${hw} ${hh} ${hw - 24} ${hh}H${-hw + 24}Q${-hw} ${hh} ${-hw} ${hh - 34}V${-hh + 44}Q${-hw} ${-hh + 6} ${-hw + 18} ${-hh}Z`, 'b'),
    PG([[-hw + 17, h * cabF], [hw - 17, h * cabF], [hw - 25, h * (cabF + 0.13)], [-hw + 25, h * (cabF + 0.13)]], 'w'),
    R(-hw + 25, h * (cabF + 0.13), w - 50, h * (cabA - cabF - 0.19), 8, 's'),
    PG([[-hw + 25, h * (cabA - 0.06)], [hw - 25, h * (cabA - 0.06)], [hw - 18, h * (cabA + 0.02)], [-hw + 18, h * (cabA + 0.02)]], 'w'),
    E(-hw + 26, -hh + 12, 14, 5, 'n'), E(hw - 26, -hh + 12, 14, 5, 'n'), R(-hw - 9, h * cabF, 11, 17, 4), R(hw - 2, h * cabF, 11, 17, 4)];
  const wheel = (x, y) => B(x - 11, y - 33, x + 11, y + 33, 0, 62, 'black');
  const p = [wheel(-hw + 12, -h * 0.31), wheel(hw - 12, -h * 0.31), wheel(-hw + 12, h * 0.31), wheel(hw - 12, h * 0.31),
    B(-hw, -hh + 6, hw, hh - 4, 28, z * 0.56, 'M'), B(-hw + 12, h * (cabF + 0.04), hw - 12, h * (cabA - 0.02), z * 0.56, z * 0.88, 'glass'), B(-hw + 20, h * (cabF + 0.12), hw - 20, h * (cabA - 0.07), z * 0.88, z, 'M'),
    B(-hw + 12, -hh + 5, -hw + 40, -hh + 6, z * 0.38, z * 0.46, 'light'), B(hw - 40, -hh + 5, hw - 12, -hh + 6, z * 0.38, z * 0.46, 'light'), B(-hw + 12, hh - 4, -hw + 38, hh - 3, z * 0.38, z * 0.46, 'red'), B(hw - 38, hh - 4, hw - 12, hh - 3, z * 0.38, z * 0.46, 'red')];
  if (o.type === 'pickup') { s.push(R(-hw + 10, h * 0.12, w - 20, h * 0.34, 3, 'b')); p.splice(5, 2, B(-hw + 12, -h * 0.18, hw - 12, h * 0.1, z * 0.56, z * 0.9, 'glass'), B(-hw + 16, -h * 0.1, hw - 16, h * 0.07, z * 0.9, z, 'M'), B(-hw, h * 0.12, -hw + 8, h * 0.46, z * 0.56, z * 0.7, 'M'), B(hw - 8, h * 0.12, hw, h * 0.46, z * 0.56, z * 0.7, 'M')); }
  return { s, p };
};
F.moto = (w, h, z) => ({ s: [CR(0, -h * 0.36, w * 0.2, h * 0.26, 6, 'k'), CR(0, h * 0.36, w * 0.24, h * 0.26, 6, 'k'), E(0, -h * 0.04, w * 0.24, h * 0.18, 's'), R(-w * 0.15, h * 0.1, w * 0.3, h * 0.26, 8), L(-w / 2, -h * 0.22, w / 2, -h * 0.22, 'n')], p: [B(-5, -h / 2, 5, -h * 0.24, 0, 58, 'black'), B(-7, h * 0.24, 7, h / 2, 0, 58, 'black'), B(-w * 0.2, -h * 0.26, w * 0.2, h * 0.2, 30, 62, 'steel'), B(-w * 0.22, -h * 0.2, w * 0.22, h * 0.06, 62, 82, 'M'), B(-w * 0.15, h * 0.06, w * 0.15, h * 0.34, 62, 76, 'black'), B(-3, -h * 0.3, 3, -h * 0.22, 58, z, 'steel'), B(-w / 2, -h * 0.24, w / 2, -h * 0.2, z - 5, z, 'black')] });
F.bicycle = (w, h, z) => ({ s: [CR(0, -h * 0.31, 5, h * 0.38, 2.5, 'k'), CR(0, h * 0.31, 5, h * 0.38, 2.5, 'k'), L(0, -h * 0.31, 0, h * 0.31, 'n'), L(-w / 2, -h * 0.22, w / 2, -h * 0.22, 'n'), E(0, h * 0.12, 6, 14, 's')], p: [B(-2, -h / 2, 2, -h * 0.14, 0, 66, 'black'), B(-2, h * 0.14, 2, h / 2, 0, 66, 'black'), B(-2.5, -h * 0.3, 2.5, h * 0.3, 40, 45, 'M'), B(-2, -h * 0.24, 2, -h * 0.2, 45, z, 'M'), B(-w / 2, -h * 0.23, w / 2, -h * 0.21, z - 3, z, 'dark'), B(-2, h * 0.1, 2, h * 0.14, 45, z - 15, 'M'), B(-5, h * 0.05, 5, h * 0.19, z - 15, z - 10, 'black')] });
F.workbench = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 2, 's'), R(w * 0.24, h * 0.1, w * 0.16, h * 0.3, 2), C(-w * 0.25, -h * 0.1, 7, 'n'), L(-w * 0.1, -h * 0.2, w * 0.12, h * 0.15, 'n')], p: [...legs(-w / 2, -h / 2, w / 2, h / 2, 0, z - 6, 'dark', 7), B(-w / 2, -h / 2, w / 2, h / 2, z - 6, z, 'wood'), B(-w / 2 + 6, -h / 2 + 4, w / 2 - 6, h / 2 - 4, 22, 26, 'dark'), B(-w / 2, -h / 2, w / 2, -h / 2 + 2, z, z + 55, 'steel'), B(w * 0.24, h * 0.1, w * 0.4, h * 0.4, z, z + 12, 'dark')] });
F.tires = (w, h, z) => ({ s: [C(0, 0, Math.min(w, h) / 2, 'k'), C(0, 0, Math.min(w, h) * 0.26, 's'), C(0, 0, 4, 'k')], p: [0, 1, 2, 3].map((i) => Y(0, 0, w / 2, (i * z) / 4 + 1, ((i + 1) * z) / 4, i % 2 ? 'dark' : 'black', h / 2)) });
F.ladder = (w, h, z) => { const s = [L(-w / 2, -h / 2, -w / 2, h / 2, 'n'), L(w / 2, -h / 2, w / 2, h / 2, 'n')], p = [B(-w / 2, -h / 2, -w / 2 + 3, -h / 2 + 5, 0, z, 'steel'), B(w / 2 - 3, -h / 2, w / 2, -h / 2 + 5, 0, z, 'steel')]; for (let i = 0; i <= 6; i++) { const y = -h / 2 + (i * h) / 6; s.push(L(-w / 2, y, w / 2, y)); p.push(B(-w / 2, -h / 2, w / 2, -h / 2 + 6, (i * (z - 8)) / 6 + 4, (i * (z - 8)) / 6 + 7, 'steel')); } return { s, p }; };

/* ---------- yapı elemanları ---------- */
F.column = (w, h, z, o = {}) => o.round ? { s: [E(0, 0, w / 2, h / 2, 'k')], p: [Y(0, 0, w / 2, 0, z, 'cream', h / 2)] } : { s: [R(-w / 2, -h / 2, w, h, 0, 'k')], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, z, 'cream')] };
F.shaft = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 0, 's'), PG([[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2]], 'f'), L(-w / 2, -h / 2, w / 2, h / 2), L(w / 2, -h / 2, -w / 2, h / 2)], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, z, 'cream')] });
F.chimney = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 0, 's'), C(0, 0, Math.min(w, h) * 0.28, 'b'), C(0, 0, Math.min(w, h) * 0.14, 'k')], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, z, 'terracotta')] });
const arrow = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), q = (d) => [x2 - Math.cos(a + d) * 10, y2 - Math.sin(a + d) * 10]; return [L(x1, y1, x2, y2, 'n'), P(`M${q(0.5).join(' ')}L${x2} ${y2}L${q(-0.5).join(' ')}`, 'n'), C(x1, y1, 3, 'k')]; };
F.stairs = (w, h, z) => { const k = Math.max(4, Math.round(h / 28)), s = [R(-w / 2, -h / 2, w, h, 0)], p = []; for (let i = 0; i < k; i++) { const y = h / 2 - ((i + 1) * h) / k; if (i < k - 1) s.push(L(-w / 2, y, w / 2, y)); p.push(B(-w / 2, y, w / 2, y + h / k, 0, ((i + 1) * z) / k, i % 2 ? 'cream' : 'marble')); } s.push(...arrow(0, h / 2 - 8, 0, -h / 2 + 8)); return { s, p }; };
F.stairsL = (w, h, z) => {
  const d = Math.min(w, h, 100) * 0.9, hw = w / 2, hh = h / 2, k1 = Math.max(3, Math.round((h - d) / 28)), k2 = Math.max(3, Math.round((w - d) / 28)), total = k1 + k2 + 1, rise = z / total;
  const s = [PG([[-hw, -hh], [hw, -hh], [hw, -hh + d], [-hw + d, -hh + d], [-hw + d, hh], [-hw, hh]]), R(-hw, -hh, d, d, 0, 's')], p = [];
  for (let i = 0; i < k1; i++) { const y = hh - ((i + 1) * (h - d)) / k1; s.push(L(-hw, y, -hw + d, y)); p.push(B(-hw, y, -hw + d, y + (h - d) / k1, 0, (i + 1) * rise, i % 2 ? 'cream' : 'marble')); }
  p.push(B(-hw, -hh, -hw + d, -hh + d, 0, (k1 + 1) * rise, 'marble'));
  for (let i = 0; i < k2; i++) { const x = -hw + d + (i * (w - d)) / k2; s.push(L(x, -hh, x, -hh + d)); p.push(B(x, -hh, x + (w - d) / k2, -hh + d, 0, (k1 + 2 + i) * rise, i % 2 ? 'cream' : 'marble')); }
  s.push(...arrow(-hw + d / 2, hh - 8, -hw + d / 2, -hh + d / 2), ...arrow(-hw + d / 2, -hh + d / 2, hw - 8, -hh + d / 2));
  return { s, p };
};
F.stairsU = (w, h, z) => {
  const hw = w / 2, hh = h / 2, fw = (w - 10) / 2, land = Math.min(fw, h * 0.35), run = h - land, k = Math.max(4, Math.round(run / 28)), rise = z / (2 * k + 1);
  const s = [R(-hw, -hh, w, h, 0), R(-hw, -hh, w, land, 0, 's'), L(-5, -hh + land, -5, hh, 'n'), L(5, -hh + land, 5, hh, 'n')], p = [B(-hw, -hh, hw, -hh + land, k * rise, (k + 1) * rise, 'marble')];
  for (let i = 0; i < k; i++) { const y = hh - ((i + 1) * run) / k; if (i) s.push(L(-hw, y + run / k, -5, y + run / k), L(5, y + run / k, hw, y + run / k)); p.push(B(-hw, y, -5, y + run / k, 0, (i + 1) * rise, i % 2 ? 'cream' : 'marble')); const y2 = -hh + land + (i * run) / k; p.push(B(5, y2, hw, y2 + run / k, (k + 1 + i) * rise, (k + 2 + i) * rise, i % 2 ? 'cream' : 'marble')); }
  s.push(...arrow(-hw + fw / 2, hh - 8, -hw + fw / 2, -hh + land / 2), L(-hw + fw / 2, -hh + land / 2, hw - fw / 2, -hh + land / 2, 'n'), ...arrow(hw - fw / 2, -hh + land / 2, hw - fw / 2, hh - 10));
  return { s, p };
};
F.spiral = (w, h, z) => { const r = Math.min(w, h) / 2, s = [C(0, 0, r), C(0, 0, r * 0.14, 'k')], p = [Y(0, 0, r * 0.12, 0, z + 90, 'dark')], k = 14; for (let i = 0; i < k; i++) { const a = (i * 330) / k; const q = rp(0, 0, r, 0, a); s.push(L(0, 0, q[0], q[1])); const m = rp(0, 0, r * 0.56, 0, a + 11); p.push(O(m[0], m[1], r * 0.86, r * 0.34, ((i + 1) * z) / k - 5, ((i + 1) * z) / k, i % 2 ? 'wood' : 'wood2', a + 11)); } s.push(P(`M${r * 0.62} 0A${r * 0.62} ${r * 0.62} 0 1 1 0 ${-r * 0.62}`, 'n'), P(`M-9 ${-r * 0.62 - 6}L0 ${-r * 0.62}L-9 ${-r * 0.62 + 6}`, 'n')); return { s, p }; };
F.ramp = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 0), L(-w / 2, h / 2, 0, -h / 2, 'f'), L(w / 2, h / 2, 0, -h / 2, 'f'), ...arrow(0, h / 2 - 8, 0, -h / 2 + 8)], p: Array.from({ length: 12 }, (_, i) => B(-w / 2, h / 2 - ((i + 1) * h) / 12, w / 2, h / 2 - (i * h) / 12, 0, ((i + 1) * z) / 12, 'cream')) });
F.elevator = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 0, 's'), R(-w / 2 + 12, -h / 2 + 12, w - 24, h - 28, 0), L(-w / 2 + 12, -h / 2 + 12, w / 2 - 12, h / 2 - 16), L(w / 2 - 12, -h / 2 + 12, -w / 2 + 12, h / 2 - 16), L(-w * 0.28, h / 2 - 7, 0, h / 2 - 7, 'n'), L(0, h / 2 - 3, w * 0.28, h / 2 - 3, 'n')], p: [B(-w / 2, -h / 2, w / 2, -h / 2 + 10, 0, z, 'cream'), B(-w / 2, -h / 2 + 10, -w / 2 + 10, h / 2, 0, z, 'cream'), B(w / 2 - 10, -h / 2 + 10, w / 2, h / 2, 0, z, 'cream'), B(-w * 0.32, h / 2 - 8, -1, h / 2 - 3, 0, 210, 'steel'), B(1, h / 2 - 8, w * 0.32, h / 2 - 3, 0, 210, 'steel')] });
F.step = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 0, 's'), L(-w / 2, -h / 2, w / 2, h / 2, 'f')], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, z, 'M')] });
F.beam = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 0, 'd'), L(-w / 2, 0, w / 2, 0, 'd')], p: [B(-w / 2, -h / 2, w / 2, h / 2, z - 30, z, 'cream')] });

/* ---------- tesisat sembolleri ---------- */
F.symbol = (w, h, z, o = {}) => {
  const r = Math.min(w, h) / 2, g = o.g, s = [], el = o.elev === undefined ? 30 : o.elev;
  if (g === 'socket') s.push(C(0, 0, r, 'b'), L(-r * 0.35, -r * 0.35, -r * 0.35, r * 0.35, 'n'), L(r * 0.35, -r * 0.35, r * 0.35, r * 0.35, 'n'));
  else if (g === 'switch') s.push(C(-r * 0.3, r * 0.3, r * 0.45, 'b'), L(0, 0, r * 0.8, -r * 0.8, 'n'), L(r * 0.8, -r * 0.8, r, -r * 0.5, 'n'));
  else if (g === 'light') s.push(C(0, 0, r, 'b'), L(-r * 0.7, -r * 0.7, r * 0.7, r * 0.7, 'n'), L(-r * 0.7, r * 0.7, r * 0.7, -r * 0.7, 'n'));
  else if (g === 'panel') s.push(R(-w / 2, -h / 2, w, h, 0), PG([[-w / 2, h / 2], [w / 2, -h / 2], [w / 2, h / 2]], 'k'));
  else if (g === 'drain') s.push(R(-r, -r, 2 * r, 2 * r, 2), L(-r * 0.6, -r * 0.4, r * 0.6, -r * 0.4), L(-r * 0.6, 0, r * 0.6, 0), L(-r * 0.6, r * 0.4, r * 0.6, r * 0.4));
  else if (g === 'extinguisher') s.push(C(0, 0, r, 'r'), C(0, 0, r * 0.4, 'b'));
  else if (g === 'smoke') s.push(C(0, 0, r, 'd'), C(0, 0, r * 0.45, 'd'), C(0, 0, 2, 'k'));
  else if (g === 'camera') s.push(R(-r * 0.7, -r, r * 1.4, r * 1.1, 2, 's'), PG([[-r * 0.3, r * 0.1], [r * 0.3, r * 0.1], [r * 0.8, r], [-r * 0.8, r]], 'n'));
  else if (g === 'tv') s.push(PG([[0, -r], [r, r * 0.8], [-r, r * 0.8]], 'b'), P(`M${-r * 0.3} ${r * 0.1}H${r * 0.3}M0 ${r * 0.1}V${r * 0.6}`, 'n'));
  else if (g === 'net') s.push(PG([[0, -r], [r, r * 0.8], [-r, r * 0.8]], 'b'), C(0, r * 0.25, r * 0.2, 'k'));
  else if (g === 'water') s.push(C(0, 0, r, 'w'), P(`M0 ${-r * 0.6}Q${r * 0.6} ${r * 0.15} 0 ${r * 0.5}Q${-r * 0.6} ${r * 0.15} 0 ${-r * 0.6}Z`, 'b'));
  else if (g === 'gas') s.push(R(-r, -r * 0.8, 2 * r, 1.6 * r, 3, 's'), C(0, 0, r * 0.45, 'b'), L(0, 0, r * 0.3, -r * 0.25, 'n'));
  else if (g === 'thermo') s.push(C(0, 0, r, 'b'), L(0, -r * 0.6, 0, r * 0.25, 'n'), C(0, r * 0.38, r * 0.2, 'k'));
  else if (g === 'intercom') s.push(R(-r * 0.7, -r, 1.4 * r, 2 * r, 3, 'b'), C(0, -r * 0.4, r * 0.25, 'k'), L(-r * 0.35, r * 0.2, r * 0.35, r * 0.2), L(-r * 0.35, r * 0.5, r * 0.35, r * 0.5));
  const c = g === 'extinguisher' ? 'red' : g === 'panel' || g === 'gas' ? 'steel' : 'white';
  const p = g === 'drain' ? [B(-r, -r, r, r, 0, 1, 'steel')] : g === 'extinguisher' ? [Y(0, 0, r * 0.7, el, el + 48, 'red'), Y(0, 0, 3, el + 48, el + 56, 'black')] : g === 'smoke' || g === 'light' ? [Y(0, 0, r, 268, 272, g === 'light' ? 'light' : 'white')] : [B(-w * 0.35, -3, w * 0.35, 3, el, el + (g === 'panel' ? 45 : 10), c)];
  return { s, p };
};

/* ---------- insan / erişilebilirlik ---------- */
F.person = (w, h, z) => ({ s: [E(0, 0, w / 2, h * 0.34, 's'), C(0, 0, Math.min(w, h) * 0.3), P(`M-3 ${h * 0.32}L0 ${h / 2}L3 ${h * 0.32}`, 'n')], p: [B(-w * 0.22, -7, -w * 0.04, 7, 0, z * 0.48, 'dark'), B(w * 0.04, -7, w * 0.22, 7, 0, z * 0.48, 'dark'), B(-w * 0.34, -10, w * 0.34, 10, z * 0.48, z * 0.82, 'M'), B(-w / 2, -6, -w * 0.34, 6, z * 0.5, z * 0.8, 'M'), B(w * 0.34, -6, w / 2, 6, z * 0.5, z * 0.8, 'M'), Y(0, 0, 11, z * 0.85, z, 'skin')] });
F.wheelchair = (w, h, z) => ({ s: [R(-w / 2, -h * 0.18, 9, h * 0.62, 3, 'k'), R(w / 2 - 9, -h * 0.18, 9, h * 0.62, 3, 'k'), R(-w * 0.32, -h * 0.2, w * 0.64, h * 0.52, 5), R(-w * 0.34, -h * 0.3, w * 0.68, h * 0.12, 3, 's'), L(-w * 0.2, h * 0.32, -w * 0.2, h * 0.46, 'n'), L(w * 0.2, h * 0.32, w * 0.2, h * 0.46, 'n'), CR(-w * 0.2, h * 0.47, 12, 7, 2, 's'), CR(w * 0.2, h * 0.47, 12, 7, 2, 's')], p: [B(-w / 2, -h * 0.18, -w / 2 + 6, h * 0.34, 2, 62, 'black'), B(w / 2 - 6, -h * 0.18, w / 2, h * 0.34, 2, 62, 'black'), B(-w * 0.32, -h * 0.2, w * 0.32, h * 0.3, 46, 52, 'dark'), B(-w * 0.32, -h * 0.28, w * 0.32, -h * 0.2, 46, z, 'dark'), B(-w * 0.28, h * 0.4, w * 0.28, h / 2, 8, 11, 'steel')] });
F.turning = (w, h) => ({ s: [E(0, 0, w / 2, h / 2, 'd'), P(`M${w * 0.28} 0A${w * 0.28} ${h * 0.28} 0 1 1 0 ${-h * 0.28}`, 'd'), P(`M-8 ${-h * 0.28 - 6}L0 ${-h * 0.28}L-8 ${-h * 0.28 + 6}`, 'd')], p: [Y(0, 0, w / 2, 0, 0.6, 'guide', h / 2)] });

F.custom = (w, h, z, o = {}) => o.round ? { s: [E(0, 0, w / 2, h / 2), E(0, 0, w * 0.36, h * 0.36, 'f')], p: [Y(0, 0, w / 2, 0, z, 'M', h / 2)] } : { s: [R(-w / 2, -h / 2, w, h, 3), L(-w / 2, -h / 2, w / 2, h / 2, 'f'), L(w / 2, -h / 2, -w / 2, h / 2, 'f')], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, z, 'M')] };
})(typeof window !== 'undefined' ? window : globalThis);
