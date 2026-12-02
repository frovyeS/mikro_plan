/* Mikro Plan · eşya aileleri (1): mobilya, mutfak, banyo
   Her aile hem 2D plan sembolü (s) hem 3D parça (p) üretir. Yerel merkez (0,0), arka kenar -y, birim cm.
   2D: ['r',x,y,w,h,rx,stil] ['c',cx,cy,r,stil] ['e',cx,cy,rx,ry,stil,açı] ['p',d,stil]
   3D: ['b',x0,y0,x1,y1,z0,z1,renk] ['y',cx,cy,rx,ry,z0,z1,renk] ['o',cx,cy,w,d,z0,z1,renk,açı] ['k',cx,cy,r0,r1,z0,z1,renk] */
(function (root) {
'use strict';
const MP = root.MP || (root.MP = {});

const n = (v) => Math.round(v * 100) / 100;
const R = (x, y, w, h, rx = 2, st = 'b') => ['r', x, y, Math.max(0.1, w), Math.max(0.1, h), rx, st];
const CR = (cx, cy, w, h, rx, st) => R(cx - w / 2, cy - h / 2, w, h, rx, st);
const C = (cx, cy, r, st = 'b') => ['c', cx, cy, Math.max(0.1, r), st];
const E = (cx, cy, rx, ry, st = 'b', rot = 0) => ['e', cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), st, rot];
const P = (d, st = 't') => ['p', d, st];
const L = (x1, y1, x2, y2, st = 't') => P(`M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`, st);
const PG = (pts, st = 'b') => P('M' + pts.map((q) => `${n(q[0])} ${n(q[1])}`).join('L') + 'Z', st);

const B = (x0, y0, x1, y1, z0, z1, c) => ['b', x0, y0, x1, y1, z0, z1, c];
const Y = (cx, cy, r, z0, z1, c, ry) => ['y', cx, cy, r, ry || r, z0, z1, c];
const K = (cx, cy, r0, r1, z0, z1, c) => ['k', cx, cy, r0, r1, z0, z1, c];
const O = (cx, cy, w, d, z0, z1, c, rot) => ['o', cx, cy, w, d, z0, z1, c, rot || 0];
const legs = (x0, y0, x1, y1, z0, z1, c = 'wood2', s = 5) => [
  B(x0, y0, x0 + s, y0 + s, z0, z1, c), B(x1 - s, y0, x1, y0 + s, z0, z1, c),
  B(x0, y1 - s, x0 + s, y1, z0, z1, c), B(x1 - s, y1 - s, x1, y1, z0, z1, c)];

const rp = (cx, cy, lx, ly, a) => { const t = a * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return [cx + lx * c - ly * s, cy + lx * s + ly * c]; };
const rotRect = (cx, cy, w, h, a, st) => PG([rp(cx, cy, -w / 2, -h / 2, a), rp(cx, cy, w / 2, -h / 2, a), rp(cx, cy, w / 2, h / 2, a), rp(cx, cy, -w / 2, h / 2, a)], st);

/* tek sandalye: açı 0 iken sırtlık arkada (-y) */
function chairAt(cx, cy, a, sw = 44, sd = 44) {
  const seat = rp(cx, cy, 0, sd * 0.09, a), back = rp(cx, cy, 0, -sd * 0.41, a);
  return {
    s: [rotRect(seat[0], seat[1], sw, sd * 0.82, a, 'b'), rotRect(back[0], back[1], sw * 0.9, sd * 0.18, a, 's')],
    p: [
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => { const q = rp(cx, cy, i * (sw / 2 - 3), j * (sd / 2 - 4), a); return O(q[0], q[1], 4, 4, 0, 42, 'wood2', a); }),
      O(seat[0], seat[1], sw, sd * 0.84, 42, 48, 'fabric2', a), O(back[0], back[1], sw * 0.92, 5, 48, 92, 'wood', a)],
  };
}

const F = {};

/* ---------- oturma ---------- */
F.sofa = (w, h, z, o = {}) => {
  const hw = w / 2, hh = h / 2, back = h * 0.28, arm = o.noArm ? 0 : Math.min(w * 0.11, o.arm || 16);
  const seats = o.seats || Math.max(1, Math.round((w - 2 * arm) / 65)), cw = (w - 2 * arm) / seats, r = o.round ? Math.min(18, h * 0.22) : Math.min(9, h * 0.12);
  const s = [R(-hw, -hh, w, h, r), R(-hw, -hh, w, back, r, 's')];
  if (arm) s.push(R(-hw, -hh + back * 0.5, arm, h - back * 0.5, r * 0.7, 's'), R(hw - arm, -hh + back * 0.5, arm, h - back * 0.5, r * 0.7, 's'));
  for (let i = 0; i < seats; i++) s.push(R(-hw + arm + i * cw + 1.5, -hh + back + 1.5, cw - 3, h - back - 3, 5, 'n'));
  if (o.tufted) for (let i = 1; i < seats * 3; i++) s.push(C(-hw + arm + (i * (w - 2 * arm)) / (seats * 3), -hh + back * 0.55, 1.4, 'k'));
  const p = [...legs(-hw + 3, -hh + 3, hw - 3, hh - 3, 0, 10), B(-hw, -hh, hw, hh, 10, 30, 'M'), B(-hw, -hh, hw, -hh + back, 30, z, 'M')];
  if (arm) p.push(B(-hw, -hh + back, -hw + arm, hh, 30, Math.min(z - 8, 62), 'M'), B(hw - arm, -hh + back, hw, hh, 30, Math.min(z - 8, 62), 'M'));
  for (let i = 0; i < seats; i++) p.push(B(-hw + arm + i * cw + 1, -hh + back, -hw + arm + (i + 1) * cw - 1, hh - 1, 30, 45, 'N'), B(-hw + arm + i * cw + 3, -hh + back, -hw + arm + (i + 1) * cw - 3, -hh + back + 10, 45, z - 6, 'N'));
  return { s, p };
};
F.lsofa = (w, h, z) => {
  const hw = w / 2, hh = h / 2, d = Math.min(92, h * 0.6), cw = Math.min(92, w * 0.42), back = d * 0.27, arm = 15;
  const s = [PG([[-hw, -hh], [hw, -hh], [hw, -hh + d], [-hw + cw, -hh + d], [-hw + cw, hh], [-hw, hh]], 'b'),
    R(-hw, -hh, w, back, 6, 's'), R(-hw, -hh + back, back, h - back, 6, 's'), R(hw - arm, -hh + back, arm, d - back, 5, 's')];
  const seats = Math.max(1, Math.round((w - cw - arm) / 65)), sw = (w - cw - arm) / seats;
  for (let i = 0; i < seats; i++) s.push(R(-hw + cw + i * sw + 1.5, -hh + back + 1.5, sw - 3, d - back - 3, 5, 'n'));
  s.push(R(-hw + back + 1.5, -hh + back + 1.5, cw - back - 3, h - back - 3, 5, 'n'));
  const p = [B(-hw, -hh, hw, -hh + d, 6, 30, 'M'), B(-hw, -hh + d, -hw + cw, hh, 6, 30, 'M'),
    B(-hw, -hh, hw, -hh + back, 30, z, 'M'), B(-hw, -hh + back, -hw + back, hh, 30, z, 'M'), B(hw - arm, -hh + back, hw, -hh + d, 30, 60, 'M'),
    B(-hw + cw, -hh + back, hw - arm, -hh + d - 1, 30, 45, 'N'), B(-hw + back, -hh + back, -hw + cw, hh - 1, 30, 45, 'N')];
  return { s, p };
};
F.usofa = (w, h, z) => {
  const hw = w / 2, hh = h / 2, d = Math.min(90, h * 0.5), cw = Math.min(88, w * 0.28), back = d * 0.27;
  const s = [PG([[-hw, -hh], [hw, -hh], [hw, hh], [hw - cw, hh], [hw - cw, -hh + d], [-hw + cw, -hh + d], [-hw + cw, hh], [-hw, hh]], 'b'),
    R(-hw, -hh, w, back, 6, 's'), R(-hw, -hh + back, back, h - back, 6, 's'), R(hw - back, -hh + back, back, h - back, 6, 's'),
    R(-hw + cw, -hh + back + 2, w - 2 * cw, d - back - 4, 5, 'n'), R(-hw + back + 2, -hh + back + 2, cw - back - 3, h - back - 4, 5, 'n'), R(hw - cw + 1, -hh + back + 2, cw - back - 3, h - back - 4, 5, 'n')];
  const p = [B(-hw, -hh, hw, -hh + d, 6, 32, 'M'), B(-hw, -hh + d, -hw + cw, hh, 6, 32, 'M'), B(hw - cw, -hh + d, hw, hh, 6, 32, 'M'),
    B(-hw, -hh, hw, -hh + back, 32, z, 'M'), B(-hw, -hh + back, -hw + back, hh, 32, z, 'M'), B(hw - back, -hh + back, hw, hh, 32, z, 'M'),
    B(-hw + back, -hh + back, hw - back, -hh + d - 1, 32, 45, 'N'), B(-hw + back, -hh + d, -hw + cw - 1, hh - 1, 32, 45, 'N'), B(hw - cw + 1, -hh + d, hw - back, hh - 1, 32, 45, 'N')];
  return { s, p };
};
F.sofabed = (w, h, z) => {
  const a = F.sofa(w, h, z, { arm: 12 });
  a.s.push(P(`M${-w / 2 + 6} ${h / 2}v${h * 0.55}h${w - 12}v${-h * 0.55}`, 'd'));
  return a;
};
F.round = (w, h, z, o = {}) => {
  const s = [E(0, 0, w / 2, h / 2, 'b'), E(0, 0, w * 0.36, h * 0.36, o.soft ? 's' : 'n')];
  if (o.soft) s.push(C(0, 0, Math.min(w, h) * 0.05, 'k'));
  return { s, p: o.soft ? [Y(0, 0, w / 2, 0, z * 0.55, 'M', h / 2), K(0, 0, w * 0.46, w * 0.25, z * 0.55, z, 'N')] : [Y(0, 0, w / 2 * 0.85, 0, 6, 'wood2', h / 2 * 0.85), Y(0, 0, w / 2, 6, z, 'M', h / 2)] };
};
F.bench = (w, h, z, o = {}) => {
  const s = [R(-w / 2, -h / 2, w, h, 5)], k = o.cushions || Math.max(1, Math.round(w / 55));
  for (let i = 1; i < k; i++) s.push(L(-w / 2 + (i * w) / k, -h / 2 + 3, -w / 2 + (i * w) / k, h / 2 - 3));
  s.push(R(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 3, 'n'));
  return { s, p: [...legs(-w / 2 + 2, -h / 2 + 2, w / 2 - 2, h / 2 - 2, 0, z - 12), B(-w / 2, -h / 2, w / 2, h / 2, z - 12, z, 'M')] };
};
F.chair = (w, h) => chairAt(0, 0, 0, w, h);
F.officechair = (w, h, z, o = {}) => {
  const r = Math.min(w, h) / 2, s = [];
  for (let i = 0; i < 5; i++) { const a = (i * 72 + 36) * Math.PI / 180; s.push(L(0, 0, Math.cos(a) * r, Math.sin(a) * r, 'n'), C(Math.cos(a) * r, Math.sin(a) * r, 2.4, 'k')); }
  s.push(R(-r * 0.72, -r * 0.55, r * 1.44, r * 1.35, r * 0.4), R(-r * 0.7, -r * 0.92, r * 1.4, r * 0.34, r * 0.16, 's'));
  if (o.arms !== false) s.push(R(-r * 0.92, -r * 0.3, r * 0.18, r * 0.75, 3, 's'), R(r * 0.74, -r * 0.3, r * 0.18, r * 0.75, 3, 's'));
  return { s, p: [Y(0, 0, r * 0.8, 2, 8, 'dark'), Y(0, 0, 4, 8, 42, 'steel'), B(-r * 0.72, -r * 0.5, r * 0.72, r * 0.78, 42, 51, 'M'), B(-r * 0.66, -r * 0.86, r * 0.66, -r * 0.68, 56, z, 'M'), B(-r * 0.9, -r * 0.3, -r * 0.74, r * 0.4, 62, 67, 'dark'), B(r * 0.74, -r * 0.3, r * 0.9, r * 0.4, 62, 67, 'dark')] };
};
F.stool = (w, h, z) => ({ s: [C(0, 0, Math.min(w, h) / 2), C(0, 0, Math.min(w, h) * 0.34, 's')], p: [Y(0, 0, w * 0.36, 0, 3, 'steel'), Y(0, 0, 3.5, 3, z - 7, 'steel'), Y(0, 0, w / 2, z - 7, z, 'M')] });
F.rocking = (w, h, z) => {
  const a = F.sofa(w * 0.82, h * 0.8, z, { seats: 1, arm: 9 });
  a.s.push(P(`M${-w * 0.46} ${-h / 2}Q${-w * 0.54} 0 ${-w * 0.46} ${h / 2}`, 'n'), P(`M${w * 0.46} ${-h / 2}Q${w * 0.54} 0 ${w * 0.46} ${h / 2}`, 'n'));
  a.p.push(B(-w * 0.46, -h / 2, -w * 0.4, h / 2, 0, 5, 'wood2'), B(w * 0.4, -h / 2, w * 0.46, h / 2, 0, 5, 'wood2'));
  return a;
};

/* ---------- masalar ---------- */
F.table = (w, h, z, o = {}) => {
  const k = o.chairs || 0, th = o.th || z, cd = k ? Math.min(46, h * 0.27, w * 0.3) : 0;
  const top = o.top || 'wood';
  const s = [], p = [];
  if (o.round) {
    const rx = w / 2 - cd * 0.72, ry = h / 2 - cd * 0.72;
    for (let i = 0; i < k; i++) {
      const a = (i * 360) / k - 90, ar = a * Math.PI / 180;
      const c = chairAt(Math.cos(ar) * (rx + cd * 0.22), Math.sin(ar) * (ry + cd * 0.22), a + 90, cd * 0.96, cd * 0.96);
      s.push(...c.s); p.push(...c.p);
    }
    s.push(E(0, 0, rx, ry), E(0, 0, rx * 0.86, ry * 0.86, 'n'));
    p.push(Y(0, 0, rx * 0.42, 0, 4, 'wood2', ry * 0.42), Y(0, 0, 5, 4, th - 5, 'wood2'), Y(0, 0, rx, th - 5, th, top, ry));
    return { s, p };
  }
  const ends = k >= 6 && o.ends !== false, ix = ends ? cd * 0.72 : 0, iy = k ? cd * 0.72 : 0;
  const tw = w - 2 * ix, td = h - 2 * iy;
  if (k) {
    const side = ends ? k - 2 : k, up = Math.ceil(side / 2), dn = side - up;
    const place = (count, y, a) => { for (let i = 0; i < count; i++) { const c = chairAt(-tw / 2 + ((i + 0.5) * tw) / count, y, a, Math.min(cd, tw / count - 4), cd * 0.96); s.push(...c.s); p.push(...c.p); } };
    place(up, -td / 2 - cd * 0.22, 0); place(dn, td / 2 + cd * 0.22, 180);
    if (ends) [[-tw / 2 - cd * 0.22, 270], [tw / 2 + cd * 0.22, 90]].forEach(([x, a]) => { const c = chairAt(x, 0, a, cd * 0.96, cd * 0.96); s.push(...c.s); p.push(...c.p); });
  }
  const inset = Math.min(7, tw * 0.06, td * 0.08);
  s.push(R(-tw / 2, -td / 2, tw, td, o.rx === undefined ? 4 : o.rx), R(-tw / 2 + inset, -td / 2 + inset, tw - 2 * inset, td - 2 * inset, 2, 'n'));
  p.push(...legs(-tw / 2 + 3, -td / 2 + 3, tw / 2 - 3, td / 2 - 3, 0, th - 5), B(-tw / 2, -td / 2, tw / 2, td / 2, th - 5, th, top));
  return { s, p };
};
F.nesting = (w, h, z) => ({
  s: [C(-w * 0.14, -h * 0.06, Math.min(w, h) * 0.38), C(w * 0.24, h * 0.18, Math.min(w, h) * 0.26, 's')],
  p: [Y(-w * 0.14, -h * 0.06, 4, 0, z - 4, 'dark'), Y(-w * 0.14, -h * 0.06, Math.min(w, h) * 0.38, z - 4, z, 'wood'), Y(w * 0.24, h * 0.18, 3, 0, z * 0.75, 'dark'), Y(w * 0.24, h * 0.18, Math.min(w, h) * 0.26, z * 0.75, z * 0.75 + 4, 'marble')],
});

/* ---------- yatak ---------- */
F.bed = (w, h, z, o = {}) => {
  const hw = w / 2, hh = h / 2, two = o.pillows === 2 || (!o.pillows && w >= 130);
  const pw = two ? w * 0.39 : w * 0.66, ph = Math.min(h * 0.14, 34), hb = o.noHead ? 0 : Math.max(6, h * 0.045);
  const s = [R(-hw, -hh, w, h, 5)];
  if (hb) s.push(R(-hw, -hh, w, hb, 2, 's'));
  (two ? [-hw + w * 0.07, hw - w * 0.07 - pw] : [-pw / 2]).forEach((x) => s.push(R(x, -hh + hb + h * 0.035, pw, ph, 9, 's')));
  s.push(R(-hw + 3, -hh + h * 0.34, w - 6, h * 0.66 - 3, 4, 'n'), L(-hw + 3, -hh + h * 0.41, hw - 3, -hh + h * 0.41), L(-hw + 3, -hh + h * 0.41, -hw + w * 0.22, -hh + h * 0.34));
  const p = [B(-hw, -hh, hw, hh, 8, 28, 'wood'), ...legs(-hw, -hh, hw, hh, 0, 8, 'dark', 6)];
  if (hb) p.push(B(-hw, -hh, hw, -hh + hb, 28, o.headH || 105, 'M'));
  p.push(B(-hw + 3, -hh + hb, hw - 3, hh - 2, 28, 48, 'white'));
  (two ? [-hw + w * 0.07, hw - w * 0.07 - pw] : [-pw / 2]).forEach((x) => p.push(B(x, -hh + hb + h * 0.035, x + pw, -hh + hb + h * 0.035 + ph, 48, 58, 'cream')));
  p.push(B(-hw + 2, -hh + h * 0.36, hw - 2, hh - 1, 46, 53, 'N'));
  return { s, p };
};
F.bedset = (w, h, z) => {
  const nw = 45, bw = w - 2 * nw - 6, bed = F.bed(bw, h, z, { pillows: 2 });
  const s = [...bed.s], p = [...bed.p];
  [-w / 2, w / 2 - nw].forEach((x) => { s.push(R(x, -h / 2, nw, 40, 3), C(x + nw / 2, -h / 2 + 18, 11, 's')); p.push(B(x, -h / 2, x + nw, -h / 2 + 40, 0, 50, 'wood'), Y(x + nw / 2, -h / 2 + 18, 2, 50, 70, 'gold'), K(x + nw / 2, -h / 2 + 18, 13, 8, 70, 88, 'cream')); });
  return { s, p };
};
F.roundbed = (w, h) => ({
  s: [E(0, 0, w / 2, h / 2), P(`M${-w * 0.45} ${-h * 0.14}Q0 ${h * 0.02} ${w * 0.45} ${-h * 0.14}`), R(-w * 0.27, -h * 0.38, w * 0.23, h * 0.16, 9, 's'), R(w * 0.04, -h * 0.38, w * 0.23, h * 0.16, 9, 's')],
  p: [Y(0, 0, w / 2, 0, 30, 'wood', h / 2), Y(0, 0, w * 0.47, 30, 48, 'white', h * 0.47), Y(0, h * 0.1, w * 0.4, 48, 53, 'N', h * 0.34)],
});
F.bunk = (w, h, z) => {
  const a = F.bed(w, h, z, { pillows: 1, noHead: true });
  a.s.push(R(w / 2 - 6, h * 0.02, 12, h * 0.3, 2, 'b'));
  for (let i = 1; i < 5; i++) a.s.push(L(w / 2 - 6, h * 0.02 + (i * h * 0.3) / 5, w / 2 + 6, h * 0.02 + (i * h * 0.3) / 5));
  const hw = w / 2, hh = h / 2;
  const p = [...legs(-hw, -hh, hw, hh, 0, z, 'wood', 6)];
  [30, z - 55].forEach((lv) => p.push(B(-hw, -hh, hw, hh, lv, lv + 12, 'wood'), B(-hw + 5, -hh + 5, hw - 5, hh - 5, lv + 12, lv + 25, 'N'), B(-hw + 10, -hh + 8, hw - 10, -hh + 42, lv + 25, lv + 33, 'white'), B(-hw, -hh, -hw + 3, hh, lv + 30, lv + 40, 'wood')));
  for (let i = 1; i < 7; i++) p.push(B(hw, h * 0.02, hw + 3, h * 0.3, (i * (z - 40)) / 7, (i * (z - 40)) / 7 + 4, 'wood2'));
  return { s: a.s, p };
};
F.crib = (w, h, z) => {
  const s = [R(-w / 2, -h / 2, w, h, 5), R(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 4, 's'), R(-w * 0.26, -h / 2 + 10, w * 0.52, h * 0.16, 7, 'n')];
  for (let i = 1; i < 10; i++) s.push(C(-w / 2 + 3, -h / 2 + (i * h) / 10, 1.3, 'k'), C(w / 2 - 3, -h / 2 + (i * h) / 10, 1.3, 'k'));
  const p = [B(-w / 2, -h / 2, w / 2, h / 2, 35, 45, 'wood'), B(-w / 2 + 4, -h / 2 + 4, w / 2 - 4, h / 2 - 4, 45, 53, 'white'), ...legs(-w / 2, -h / 2, w / 2, h / 2, 0, z, 'wood', 4), B(-w / 2, -h / 2, w / 2, -h / 2 + 3, z - 5, z, 'wood'), B(-w / 2, h / 2 - 3, w / 2, h / 2, z - 5, z, 'wood')];
  for (let i = 1; i < 10; i++) { const y = -h / 2 + (i * h) / 10; p.push(B(-w / 2, y, -w / 2 + 2, y + 2, 45, z, 'wood'), B(w / 2 - 2, y, w / 2, y + 2, 45, z, 'wood')); }
  return { s, p };
};

/* ---------- dolaplar ve tezgâh ---------- */
F.cabinet = (w, h, z, o = {}) => {
  const hw = w / 2, hh = h / 2, elev = o.elev || 0, high = !!o.elev;
  const doors = o.doors === undefined ? Math.max(1, Math.round(w / 55)) : o.doors;
  const s = [R(-hw, -hh, w, h, 2, high ? 'd' : 'b')];
  if (o.cross) s.push(P(`M${-hw} ${-hh}L0 ${hh}L${hw} ${-hh}`, 'f'));
  if (o.sliding) s.push(R(-hw + 2, hh - 8, w * 0.54, 3, 0.5, 's'), R(hw - 2 - w * 0.54, hh - 4.5, w * 0.54, 3, 0.5, 's'));
  else if (doors && !o.drawers) for (let i = 0; i < doors; i++) {
    const x = -hw + (i * w) / doors;
    if (i) s.push(L(x, -hh, x, hh, high ? 'd' : 't'));
    if (!high) { const kx = x + (w / doors) * (i % 2 ? 0.14 : 0.86); s.push(L(kx, hh - 7, kx, hh - 3, 'n')); }
  }
  if (o.drawers) { s.push(L(-hw, hh - 6, hw, hh - 6)); for (let i = 0; i < (o.cols || 1); i++) s.push(CR(-hw + ((i + 0.5) * w) / (o.cols || 1), hh - 3, Math.min(16, w * 0.3), 2.2, 1, 'k')); }
  const top = o.top, body = o.c || 'M', base = elev || (o.legs ? 14 : 0), zt = top ? z - 4 : z;
  const p = [];
  if (o.legs) p.push(...legs(-hw + 2, -hh + 2, hw - 2, hh - 2, 0, 14));
  p.push(B(-hw, -hh, hw, hh - 1, base, zt, body));
  if (top) p.push(B(-hw - 0.5, -hh, hw + 0.5, hh + 0.5, zt, z, top));
  const cols = o.drawers ? (o.cols || 1) : doors || 1, dw = w / cols;
  for (let i = 0; i < cols; i++) {
    const x0 = -hw + i * dw + 0.8, x1 = -hw + (i + 1) * dw - 0.8;
    if (o.drawers) {
      const rows = o.drawers, dh = (zt - base - 4) / rows;
      for (let j = 0; j < rows; j++) p.push(B(x0, hh - 1, x1, hh, base + 2 + j * dh + 0.8, base + 2 + (j + 1) * dh - 0.8, 'N'), B((x0 + x1) / 2 - 7, hh, (x0 + x1) / 2 + 7, hh + 1.2, base + 2 + (j + 0.68) * dh, base + 2 + (j + 0.68) * dh + 2, 'dark'));
    } else {
      p.push(B(x0, hh - 1, x1, hh, base + 2, zt - 2, o.glass ? 'glass' : o.sliding && i % 2 ? 'mirror' : 'N'));
      const hx = i % 2 ? x0 + 4 : x1 - 6, hz = zt - base > 120 ? base + (zt - base) * 0.48 : zt - 18;
      p.push(B(hx, hh, hx + 2, hh + 1.5, hz, Math.min(zt - 4, hz + 14), 'dark'));
    }
  }
  return { s, p };
};
F.cornercab = (w, h, z, o = {}) => {
  const hw = w / 2, hh = h / 2, d = Math.min(o.d || 60, w * 0.7, h * 0.7);
  const s = [PG([[-hw, -hh], [hw, -hh], [hw, -hh + d], [-hw + d, -hh + d], [-hw + d, hh], [-hw, hh]]), L(-hw, -hh, -hw + d, -hh + d), L(-hw + d, -hh + d, hw, -hh + d, 'f'), L(-hw + d, -hh + d, -hw + d, hh, 'f')];
  const zt = o.top ? z - 4 : z, p = [B(-hw, -hh, hw, -hh + d, 0, zt, 'M'), B(-hw, -hh + d, -hw + d, hh, 0, zt, 'M')];
  if (o.top) p.push(B(-hw, -hh, hw, -hh + d + 1, zt, z, o.top), B(-hw, -hh + d + 1, -hw + d + 1, hh, zt, z, o.top));
  return { s, p };
};
const burners = (cx, cy, w, h, count, zTop) => {
  const s = [], p = [];
  const pos = count === 2 ? [[0, -0.22, 0.17], [0, 0.22, 0.14]] : count === 5 ? [[-0.31, -0.22, 0.12], [-0.31, 0.22, 0.1], [0, 0, 0.17], [0.31, -0.22, 0.1], [0.31, 0.22, 0.12]] : [[-0.23, -0.22, 0.16], [0.23, -0.22, 0.13], [-0.23, 0.22, 0.13], [0.23, 0.22, 0.16]];
  pos.forEach(([x, y, r]) => { const rr = r * Math.min(w, h); s.push(C(cx + x * w, cy + y * h, rr, 'n'), C(cx + x * w, cy + y * h, rr * 0.42)); p.push(Y(cx + x * w, cy + y * h, rr, zTop, zTop + 1.2, 'black'), Y(cx + x * w, cy + y * h, rr * 0.45, zTop + 1.2, zTop + 3, 'steel')); });
  return { s, p };
};
F.counter = (w, h, z, o = {}) => {
  const a = F.cabinet(w, h, z, { doors: Math.max(1, Math.round(w / 55)), top: o.top || 'marble' });
  a.s = [R(-w / 2, -h / 2, w, h, 1.5), L(-w / 2, h / 2 - 4, w / 2, h / 2 - 4, 'f')];
  if (o.sink) {
    const bw = Math.min(42, (w - 14) / (o.sink + (o.drain ? 1 : 0))), total = bw * (o.sink + (o.drain ? 1 : 0));
    for (let i = 0; i < o.sink; i++) {
      const x = -total / 2 + i * bw + 2;
      a.s.push(R(x, -h * 0.24, bw - 4, h * 0.58, 7, 's'), C(x + bw / 2 - 2, h * 0.05, 2.2, 'n'));
      a.p.push(B(x, -h * 0.24, x + bw - 4, h * 0.34, z, z + 0.8, 'steel'), B(x + 3, -h * 0.24 + 3, x + bw - 7, h * 0.34 - 3, z + 0.8, z + 1.2, 'dark'));
    }
    if (o.drain) { const x = -total / 2 + o.sink * bw; for (let i = 1; i < 6; i++) a.s.push(L(x + (i * bw) / 6, -h * 0.2, x + (i * bw) / 6, h * 0.28)); }
    const fx = -total / 2 + (o.sink * bw) / 2;
    a.s.push(C(fx, -h * 0.36, 2.8, 'k'), L(fx, -h * 0.36, fx, -h * 0.16, 'n'));
    a.p.push(Y(fx, -h * 0.36, 2.2, z, z + 24, 'steel'), B(fx - 1.2, -h * 0.36, fx + 1.2, -h * 0.14, z + 21, z + 24, 'steel'));
  }
  if (o.hob) {
    const bw = Math.min(w - 8, o.hob === 5 ? 76 : 58), bh = Math.min(h - 8, 50), b = burners(0, 0, bw, bh, o.hob, z + 1);
    a.s.push(CR(0, 0, bw, bh, 3, 's'), ...b.s); a.p.push(B(-bw / 2, -bh / 2, bw / 2, bh / 2, z, z + 1, 'dark'), ...b.p);
  }
  return a;
};
F.island = (w, h, z, o = {}) => {
  const bodyD = o.stools ? h - 34 : h, off = -h / 2 + bodyD / 2;
  const a = F.cabinet(w, bodyD, z, { top: 'marble' });
  const shift = (q) => { if (q[0] === 'r') return ['r', q[1], q[2] + off, q[3], q[4], q[5], q[6]]; return null; };
  const s = [R(-w / 2, -h / 2, w, bodyD, 3), R(-w / 2 + 5, -h / 2 + 5, w - 10, bodyD - 10, 2, 'n')];
  const p = a.p.map((q) => (q[0] === 'b' ? ['b', q[1], q[2] + off, q[3], q[4] + off, q[5], q[6], q[7]] : shift(q) || q));
  const k = o.stools || 0;
  for (let i = 0; i < k; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / k, y = h / 2 - 18;
    s.push(C(x, y, 17), C(x, y, 11, 's')); p.push(Y(x, y, 3, 0, 68, 'steel'), Y(x, y, 17, 68, 74, 'fabric'));
  }
  return { s, p };
};
F.shelf = (w, h, z, o = {}) => {
  const hw = w / 2, hh = h / 2, cols = o.cols || Math.max(1, Math.round(w / 40));
  const s = [R(-hw, -hh, w, h, 1.5)];
  for (let i = 1; i < cols; i++) s.push(L(-hw + (i * w) / cols, -hh, -hw + (i * w) / cols, hh));
  if (!o.empty) for (let i = 0; i < cols; i++) s.push(L(-hw + (i * w) / cols + 4, -hh + 4, -hw + ((i + 1) * w) / cols - 4, hh - 4, 'f'));
  const c = o.c || 'wood', p = [B(-hw, -hh, hw, -hh + 2, 0, z, c)];
  for (let i = 0; i <= cols; i++) { const x = clamp(-hw + (i * w) / cols - 1, -hw, hw - 2); p.push(B(x, -hh + 2, x + 2, hh, 0, z, c)); }
  const rows = Math.max(1, Math.round(z / 38)), pal = o.goods || ['red', 'fabric', 'sand', 'green', 'cream', 'wood2'];
  for (let j = 0; j <= rows; j++) {
    const zz = Math.min(z - 2.5, (j * z) / rows);
    p.push(B(-hw + 2, -hh + 2, hw - 2, hh, zz, zz + 2.5, c));
    if (!o.empty && j < rows) for (let i = 0; i < cols; i++) {
      const x = -hw + (i * w) / cols + 4, bw = (w / cols - 8) * (0.45 + ((i * 7 + j * 3) % 4) * 0.14);
      p.push(B(x, -hh + 4, x + Math.max(3, bw), hh - 5, zz + 2.5, zz + 2.5 + (z / rows) * (0.5 + ((i + j) % 3) * 0.12), pal[(i * 5 + j * 2) % pal.length]));
    }
  }
  return { s, p };
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
F.coatrack = (w, h, z) => {
  const r = Math.min(w, h) / 2, s = [C(0, 0, r, 'd'), C(0, 0, 4, 'k')], p = [Y(0, 0, r * 0.6, 0, 3, 'wood2'), Y(0, 0, 2.5, 3, z, 'wood2')];
  for (let i = 0; i < 6; i++) { const a = i * 60, q = rp(0, 0, r * 0.75, 0, a); s.push(L(0, 0, q[0], q[1], 'n'), C(q[0], q[1], 2.5, 's')); const m = rp(0, 0, r * 0.35, 0, a); p.push(O(m[0], m[1], r * 0.7, 2.5, z - 12, z - 9, 'wood2', a)); }
  return { s, p };
};

/* ---------- mutfak / beyaz eşya ---------- */
F.fridge = (w, h, z, o = {}) => {
  const hw = w / 2, hh = h / 2, s = [R(-hw, -hh, w, h, 4), R(-hw + 4, -hh + 4, w - 8, h - 12, 3, 'n'), L(-hw, hh - 5, hw, hh - 5)];
  if (o.sbs) { s.push(L(0, -hh, 0, hh), L(-5, hh - 4, -5, hh, 'n'), L(5, hh - 4, 5, hh, 'n')); } else s.push(L(hw - 14, hh - 2.5, hw - 5, hh - 2.5, 'n'));
  const c = o.c || 'M', p = [B(-hw, -hh, hw, hh - 4, 0, z, c)];
  if (o.sbs) p.push(B(-hw, hh - 4, -0.8, hh, 3, z - 2, 'N'), B(0.8, hh - 4, hw, hh, 3, z - 2, 'N'), B(-6, hh, -3.5, hh + 3, z * 0.3, z * 0.8, 'dark'), B(3.5, hh, 6, hh + 3, z * 0.3, z * 0.8, 'dark'));
  else { const cut = o.mini ? z - 2 : z * 0.36; p.push(B(-hw, hh - 4, hw, hh, 3, cut, 'N')); if (!o.mini) p.push(B(-hw, hh - 4, hw, hh, cut + 1.5, z - 2, 'N'), B(hw - 9, hh, hw - 6, hh + 2.5, cut + 8, cut + 45, 'dark'), B(hw - 9, hh, hw - 6, hh + 2.5, cut - 35, cut - 6, 'dark')); }
  return { s, p };
};
F.stove = (w, h, z, o = {}) => {
  const b = burners(0, -2, w * 0.92, h * 0.82, o.count || 4, z);
  return {
    s: [R(-w / 2, -h / 2, w, h, 3), ...b.s, L(-w / 2, h / 2 - 6, w / 2, h / 2 - 6), ...[-0.3, -0.1, 0.1, 0.3].map((x) => C(x * w, h / 2 - 3, 1.5, 'k'))],
    p: [B(-w / 2, -h / 2, w / 2, h / 2 - 1, 0, z - 2, 'steel'), B(-w / 2, -h / 2, w / 2, h / 2, z - 2, z, 'dark'), B(-w * 0.4, h / 2 - 1, w * 0.4, h / 2, 18, z - 22, 'black'), B(-w * 0.36, h / 2, w * 0.36, h / 2 + 2.5, z - 20, z - 17, 'dark'), ...b.p],
  };
};
F.hob = (w, h, z, o = {}) => { const b = burners(0, 0, w, h, o.count || 4, z); return { s: [R(-w / 2, -h / 2, w, h, 4, 's'), ...b.s], p: [B(-w / 2, -h / 2, w / 2, h / 2, z - 4, z, o.glass ? 'black' : 'steel'), ...b.p] }; };
F.hood = (w, h, z, o = {}) => ({
  s: [R(-w / 2, -h / 2, w, h, 3, 'd'), R(-w * 0.18, -h / 2, w * 0.36, h * 0.46, 1, 'd'), L(-w / 2, -h / 2, -w * 0.18, -h * 0.04, 'd'), L(w / 2, -h / 2, w * 0.18, -h * 0.04, 'd')],
  p: [B(-w / 2, -h / 2, w / 2, h / 2, o.elev || 155, (o.elev || 155) + 8, 'steel'), B(-w * 0.18, -h / 2, w * 0.18, -h * 0.05, (o.elev || 155) + 8, z, 'steel')],
});
F.appliance = (w, h, z, o = {}) => {
  const hw = w / 2, hh = h / 2, g = o.g, elev = o.elev || 0;
  const s = [R(-hw, -hh, w, h, 3, elev ? 'd' : 'b'), L(-hw, hh - 6, hw, hh - 6)];
  const p = [B(-hw, -hh, hw, hh - 1.5, elev, z, o.c || 'white')];
  const fz = (a) => elev + (z - elev) * a;
  if (g === 'washer' || g === 'dryer') {
    const r = Math.min(w, h) * 0.3;
    s.push(C(0, -2, r, 's'), C(0, -2, r * 0.66, 'n'));
    if (g === 'dryer') s.push(P(`M${-r * 0.45} ${-6}q${r * 0.22} -5 ${r * 0.45} 0t${r * 0.45} 0M${-r * 0.45} 3q${r * 0.22} -5 ${r * 0.45} 0t${r * 0.45} 0`));
    p.push(B(-w * 0.28, hh - 1.5, w * 0.28, hh, fz(0.16), fz(0.66), 'steel'), B(-w * 0.2, hh, w * 0.2, hh + 0.8, fz(0.24), fz(0.58), 'black'), B(-w * 0.42, hh - 1.5, w * 0.42, hh, fz(0.82), fz(0.94), 'dark'));
  } else if (g === 'dish') {
    for (let i = 1; i < 6; i++) s.push(L(-hw + (i * w) / 6, -hh + 8, -hw + (i * w) / 6, hh - 14));
    p.push(B(-hw + 1, hh - 1.5, hw - 1, hh, fz(0.05), fz(0.84), 'steel'), B(-w * 0.3, hh, w * 0.3, hh + 2, fz(0.78), fz(0.8), 'dark'), B(-hw + 1, hh - 1.5, hw - 1, hh, fz(0.87), fz(0.98), 'dark'));
  } else if (g === 'oven' || g === 'micro') {
    s.push(R(-hw + 5, -hh + 5, w * 0.68, h - 16, 3, 's'), C(hw - w * 0.12, -4, 2.2, 'k'), C(hw - w * 0.12, 5, 2.2, 'k'));
    p.push(B(-hw + 4, hh - 1.5, g === 'micro' ? w * 0.22 : hw - 4, hh, fz(0.14), fz(g === 'micro' ? 0.86 : 0.7), 'black'), g === 'micro' ? B(w * 0.28, hh - 1.5, hw - 3, hh, fz(0.14), fz(0.86), 'dark') : B(-w * 0.34, hh, w * 0.34, hh + 2.5, fz(0.74), fz(0.77), 'dark'));
  } else if (g === 'freezer') {
    s.push(R(-hw + 4, -hh + 4, w - 8, h - 14, 3, 'n'), L(-8, -hh + 4, 8, h / 2 - 10), L(8, -hh + 4, -8, h / 2 - 10), L(-12, -3, 12, -3));
    p.push(B(-w * 0.2, hh - 1.5, w * 0.2, hh, fz(0.7), fz(0.75), 'dark'));
  } else if (g === 'coffee') {
    s.push(C(-w * 0.18, -2, w * 0.14, 's'), C(w * 0.18, -2, w * 0.14, 's'));
    p.push(B(-w * 0.3, hh - 1.5, w * 0.3, hh, fz(0.2), fz(0.55), 'dark'));
  }
  return { s, p };
};
F.smallapp = (w, h, z, o = {}) => ({ s: [R(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.3), C(0, 0, Math.min(w, h) * 0.22, 's')], p: [Y(0, 0, w / 2, o.elev || 0, z, o.c || 'steel', h / 2)] });
F.waterdisp = (w, h, z) => ({ s: [R(-w / 2, -h / 2, w, h, 4), C(0, -2, Math.min(w, h) * 0.34, 'w')], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, z * 0.7, 'white'), Y(0, 0, w * 0.34, z * 0.7, z, 'glass')] });
F.waterheater = (w, h, z) => ({ s: [C(0, 0, Math.min(w, h) / 2, 'd'), C(0, 0, Math.min(w, h) * 0.3, 'd'), P(`M0 ${-h * 0.18}q${w * 0.16} ${h * 0.2} 0 ${h * 0.34}q${-w * 0.16} ${-h * 0.14} 0 ${-h * 0.34}`, 'n')], p: [Y(0, 0, w / 2, 110, z, 'white', h / 2), Y(0, 0, 2, 70, 110, 'steel')] });

/* ---------- banyo ---------- */
F.toilet = (w, h, z, o = {}) => {
  if (o.turkish) {
    return { s: [R(-w / 2, -h / 2, w, h, 5), E(0, -h * 0.04, w * 0.19, h * 0.32, 's'), C(0, -h * 0.24, w * 0.07, 'k'), R(-w * 0.43, -h * 0.08, w * 0.17, h * 0.4, 4, 'n'), R(w * 0.26, -h * 0.08, w * 0.17, h * 0.4, 4, 'n')], p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, 12, 'white'), Y(0, -h * 0.04, w * 0.19, 12, 12.6, 'dark', h * 0.32), B(-w * 0.43, -h * 0.08, -w * 0.26, h * 0.32, 12, 14, 'cream'), B(w * 0.26, -h * 0.08, w * 0.43, h * 0.32, 12, 14, 'cream')] };
  }
  const tank = o.wall ? h * 0.18 : h * 0.26;
  return {
    s: [R(-w / 2, -h / 2, w, tank, o.wall ? 1 : 4, o.wall ? 's' : 'b'), E(0, h / 2 - (h - tank) / 2, w * 0.45, (h - tank) / 2), E(0, h / 2 - (h - tank) / 2 + 2, w * 0.3, (h - tank) * 0.33, 's')],
    p: [o.wall ? B(-w / 2, -h / 2, w / 2, -h / 2 + tank, 0, 112, 'cream') : B(-w / 2, -h / 2, w / 2, -h / 2 + tank, 38, z, 'white'), K(0, h / 2 - (h - tank) / 2, w * 0.3, w * 0.43, o.wall ? 20 : 0, 40, 'white'), Y(0, h / 2 - (h - tank) / 2, w * 0.45, 40, 44, 'white', (h - tank) / 2), Y(0, h / 2 - (h - tank) / 2 + 2, w * 0.28, 44, 44.6, 'water', (h - tank) * 0.3)],
  };
};
F.bidet = (w, h) => ({ s: [E(0, 0, w / 2, h / 2), E(0, h * 0.06, w * 0.32, h * 0.32, 's'), C(0, -h * 0.34, 3, 'k')], p: [K(0, 0, w * 0.32, w * 0.48, 0, 40, 'white'), Y(0, 4, w * 0.3, 40, 40.8, 'water', h * 0.3), Y(0, -h * 0.34, 2, 40, 52, 'steel')] });
F.urinal = (w, h) => ({ s: [P(`M${-w / 2} ${-h / 2}H${w / 2}V0Q${w / 2} ${h / 2} 0 ${h / 2}Q${-w / 2} ${h / 2} ${-w / 2} 0Z`, 'b'), E(0, h * 0.04, w * 0.28, h * 0.26, 's')], p: [B(-w / 2, -h / 2, w / 2, -h * 0.1, 55, 115, 'white'), Y(0, 0, w * 0.38, 55, 78, 'white', h * 0.4)] });
F.sink = (w, h, z, o = {}) => {
  const k = o.double ? 2 : 1, s = [], p = [];
  if (o.style === 'vanity' || k === 2) {
    const a = F.cabinet(w, h, z - 4, { top: 'marble' }); p.push(...a.p);
    s.push(R(-w / 2, -h / 2, w, h, 2));
  } else if (o.style === 'pedestal') { s.push(R(-w / 2, -h / 2, w, h, Math.min(w, h) * 0.3)); p.push(Y(0, -h * 0.1, 10, 0, z - 14, 'white'), B(-w / 2, -h / 2, w / 2, h / 2, z - 14, z - 4, 'white')); }
  else if (o.style === 'bowl') { const a = F.cabinet(w, h, z - 16, { top: 'wood' }); p.push(...a.p); s.push(R(-w / 2, -h / 2, w, h, 2)); }
  else { s.push(R(-w / 2, -h / 2, w, h, 5)); p.push(B(-w / 2, -h / 2, w / 2, h / 2, z - 18, z - 4, 'white')); }
  for (let i = 0; i < k; i++) {
    const cx = -w / 2 + ((i + 0.5) * w) / k, bw = Math.min((w / k) * 0.72, 56), bh = h * 0.6;
    if (o.style === 'bowl') { s.push(E(cx, h * 0.08, Math.min(bw, bh * 1.25) / 2, bh / 2, 's')); p.push(K(cx, h * 0.08, bw * 0.24, Math.min(bw, bh) / 2, z - 16, z, 'white')); }
    else { s.push(R(cx - bw / 2, -h * 0.2, bw, bh, Math.min(bw, bh) * 0.36, 's')); p.push(B(cx - bw / 2, -h * 0.2, cx + bw / 2, -h * 0.2 + bh, z - 4, z - 2, 'white'), Y(cx, -h * 0.2 + bh / 2, bw * 0.36, z - 2, z - 1.5, 'water', bh * 0.34)); }
    s.push(C(cx, h * 0.1, 2.4, 'n'), C(cx, -h * 0.35, 2.8, 'k'), L(cx, -h * 0.35, cx, -h * 0.17, 'n'));
    p.push(Y(cx, -h * 0.35, 2, z - 4, z + 14, 'steel'), B(cx - 1.2, -h * 0.35, cx + 1.2, -h * 0.14, z + 11, z + 14, 'steel'));
  }
  return { s, p };
};
F.bath = (w, h, z, o = {}) => {
  if (o.style === 'oval') return { s: [E(0, 0, w / 2, h / 2), E(0, 0, w / 2 - 7, h / 2 - 7, 'w'), C(w * 0.28, 0, 3, 'n')], p: [K(0, 0, w * 0.38, w / 2, 0, z, 'white'), Y(0, 0, w / 2 - 8, z, z + 0.8, 'water', h / 2 - 8)] };
  if (o.style === 'corner') {
    const hw = w / 2, hh = h / 2;
    return { s: [PG([[-hw, -hh], [hw, -hh], [hw, -hh * 0.1], [-hw * 0.1, hh], [-hw, hh]]), E(-w * 0.1, -h * 0.1, w * 0.34, h * 0.24, 'w', 45), C(-hw + 14, -hh + 14, 3, 'k')], p: [B(-hw, -hh, hw, -hh * 0.1, 0, z, 'white'), B(-hw, -hh * 0.1, -hw * 0.1, hh, 0, z, 'white'), O(-w * 0.02, -h * 0.02, w * 0.5, h * 0.5, 0, z - 0.5, 'white', 45), O(-w * 0.1, -h * 0.1, w * 0.62, h * 0.36, z, z + 0.8, 'water', 45)] };
  }
  const m = Math.min(8, h * 0.11);
  return {
    s: [R(-w / 2, -h / 2, w, h, 5), R(-w / 2 + m, -h / 2 + m, w - 2 * m, h - 2 * m, h * 0.24, 'w'), C(-w / 2 + h * 0.34, 0, 3, 'n'), C(w / 2 - m / 2 - 8, 0, 3.4, 'k')],
    p: [B(-w / 2, -h / 2, w / 2, -h / 2 + m, 0, z, 'white'), B(-w / 2, h / 2 - m, w / 2, h / 2, 0, z, 'white'), B(-w / 2, -h / 2 + m, -w / 2 + m, h / 2 - m, 0, z, 'white'), B(w / 2 - m, -h / 2 + m, w / 2, h / 2 - m, 0, z, 'white'), B(-w / 2 + m, -h / 2 + m, w / 2 - m, h / 2 - m, 0, z - 12, 'water'), Y(w / 2 - m - 6, 0, 2, z, z + 14, 'steel')],
  };
};
F.jacuzzi = (w, h, z) => ({
  s: [R(-w / 2, -h / 2, w, h, 8), E(0, 0, w * 0.4, h * 0.4, 'w'), ...[0, 1, 2, 3, 4, 5].map((i) => C(Math.cos(i * 1.047) * w * 0.3, Math.sin(i * 1.047) * h * 0.3, 3.5, 'n'))],
  p: [B(-w / 2, -h / 2, w / 2, h / 2, 0, z, 'white'), Y(0, 0, w * 0.4, z, z + 1, 'water', h * 0.4)],
});
F.shower = (w, h, z, o = {}) => {
  const hw = w / 2, hh = h / 2;
  if (o.style === 'quarter') {
    return {
      s: [P(`M${-hw} ${-hh}H${hw}A${w} ${h} 0 0 1 ${-hw} ${hh}Z`, 'b'), P(`M${hw - 4} ${-hh}A${w - 4} ${h - 4} 0 0 1 ${-hw} ${hh - 4}`, 'n'), C(-hw + w * 0.3, -hh + h * 0.3, 4, 'n'), C(-hw + 10, -hh + 10, 5, 'k')],
      p: [B(-hw, -hh, hw * 0.3, hh * 0.3, 0, 10, 'white'), B(-hw, hh * 0.3, 0, hh * 0.75, 0, 9.8, 'white'), B(hw * 0.3, -hh, hw * 0.75, 0, 0, 9.8, 'white'), Y(-hw + 9, -hh + 9, 1.5, 10, 205, 'steel'), Y(-hw + 18, -hh + 18, 9, 200, 203, 'steel'), ...[0, 1, 2, 3, 4].map((i) => { const a = (9 + i * 18) * Math.PI / 180; return O(-hw + Math.cos(a) * (w - 2), -hh + Math.sin(a) * (h - 2), 2, w * 0.32, 10, z, 'glass', 9 + i * 18); })],
    };
  }
  if (o.style === 'walkin') return { s: [R(-hw, -hh, w, h, 2), L(-hw + 8, -hh + 8, hw - 8, hh - 8, 'f'), L(hw - 8, -hh + 8, -hw + 8, hh - 8, 'f'), R(-hw, hh - 4, w * 0.62, 4, 0, 'w'), C(0, 0, 4, 'n')], p: [B(-hw, -hh, hw, hh, 0, 3, 'marble'), B(-hw, hh - 2.5, -hw + w * 0.62, hh, 3, z, 'glass'), Y(0, -hh + 20, 11, 208, 211, 'steel'), B(-1, -hh, 1, -hh + 20, 211, 213, 'steel')] };
  return {
    s: [R(-hw, -hh, w, h, 3), R(-hw + 5, -hh + 5, w - 10, h - 10, 2, 'n'), L(-hw + 5, -hh + 5, hw - 5, hh - 5, 'f'), C(0, 0, 4.5, 'n'), C(-hw + 11, -hh + 11, 5, 'k'), R(-hw, hh - 3.5, w, 3.5, 0, 'w'), R(hw - 3.5, -hh, 3.5, h, 0, 'w')],
    p: [B(-hw, -hh, hw, hh, 0, 10, 'white'), B(-hw, hh - 2, hw - 2, hh, 10, z, 'glass'), B(hw - 2, -hh, hw, hh, 10, z, 'glass'), Y(-hw + 8, -hh + 8, 1.5, 10, 205, 'steel'), Y(-hw + 18, -hh + 18, 10, 200, 203, 'steel')],
  };
};
F.towelrail = (w, h, z) => { const s = [R(-w / 2, -h / 2, w, h, 1, 's')]; for (let i = 1; i < 6; i++) s.push(L(-w / 2 + (i * w) / 6, -h / 2, -w / 2 + (i * w) / 6, h / 2)); const p = [B(-w / 2, -h / 2, -w / 2 + 3, h / 2, 60, z, 'steel'), B(w / 2 - 3, -h / 2, w / 2, h / 2, 60, z, 'steel')]; for (let i = 0; i < 8; i++) p.push(B(-w / 2, -h / 4, w / 2, h / 4, 62 + (i * (z - 66)) / 8, 65 + (i * (z - 66)) / 8, 'steel')); return { s, p }; };
F.basket = (w, h, z, o = {}) => ({ s: [E(0, 0, w / 2, h / 2), E(0, 0, w * 0.36, h * 0.36, 's'), C(0, 0, 2, 'k')], p: [K(0, 0, w * 0.4, w / 2, 0, z - 4, o.c || 'M'), Y(0, 0, w / 2, z - 4, z, 'wood2', h / 2)] });

MP.draw = { n, R, CR, C, E, P, L, PG, B, Y, K, O, legs, rp, rotRect, chairAt };
MP.families = F;
})(typeof window !== 'undefined' ? window : globalThis);
