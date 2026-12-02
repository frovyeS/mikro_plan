/* Mikro Plan · hazır şablonlar
   Odalar iç ölçüyle tanımlanır. put(oda, kenar, eşya, konum) eşyanın arkasını o kenara yaslar. */
(function (root) {
'use strict';
const MP = root.MP;
const M = MP.model, G = MP.geo;

function builder() {
  let p = M.blank('Şablon');
  const DIR = { N: { x: 0, y: -1 }, S: { x: 0, y: 1 }, W: { x: -1, y: 0 }, E: { x: 1, y: 0 } };
  const api = {
    /* iç dikdörtgen: x, y, genişlik, derinlik; komşu odalarla orta eksende buluşan duvarlar birleşir */
    room(x, y, w, h, name, t = 15, floor) {
      p = M.addWalls(p, M.rectWalls(x, y, w, h, t)).p;
      const r = { x, y, w, h };
      if (name) p.rooms.push({ id: M.uid(), x: x + w / 2, y: y + h / 2, name, floor: floor || 'auto' });
      return r;
    },
    walls(list, t = 15) { p = M.addWalls(p, list.map((q) => M.mkWall(q[0], q[1], q[2], q[3], t))).p; },
    label(x, y, name, floor) { p.rooms.push({ id: M.uid(), x, y, name, floor: floor || 'auto' }); },
    /* kapı/pencere: (x,y) noktasına en yakın duvar. to = açılacağı yön, hinge = menteşenin olduğu yön */
    open(key, x, y, opt = {}) {
      const [type, style] = key.split(':');
      const def = MP.openingDef({ type, style });
      const near = G.nearestWall(p.walls, { x, y });
      const w = near.wall, d = G.wallDir(w), n = G.nL(d);
      const to = opt.to ? DIR[opt.to] : null, hg = opt.hinge ? DIR[opt.hinge] : null;
      const o = M.mkOpening(def, w.id, near.q.u, {
        w: opt.w || def.w, side: to ? (to.x * n.x + to.y * n.y >= 0 ? 1 : -1) : 1, hinge: hg && hg.x * d.x + hg.y * d.y > 0 ? 'end' : 'start',
      });
      if (opt.hgt) o.hgt = opt.hgt;
      p.openings.push(M.fixOpening(w, o));
    },
    item(kind, cx, cy, rot = 0, extra) { p.items.push(M.mkItem(kind, cx, cy, { rot, ...extra })); },
    put(r, side, kind, along, extra = {}) {
      const d = MP.defOf(kind), w = extra.w || d.w, h = extra.h || d.h, gap = extra.gap || 0;
      const rot = { N: 0, E: 90, S: 180, W: 270 }[side];
      const cx = side === 'W' ? r.x + gap + h / 2 : side === 'E' ? r.x + r.w - gap - h / 2 : r.x + along;
      const cy = side === 'N' ? r.y + gap + h / 2 : side === 'S' ? r.y + r.h - gap - h / 2 : r.y + along;
      const more = { ...extra }; delete more.gap;
      api.item(kind, cx, cy, rot, more);
    },
    done() { p.items = M.sortItems(p.items); return { walls: p.walls, openings: p.openings, items: p.items, rooms: p.rooms, texts: [], measures: [] }; },
  };
  return api;
}

const T = [];
const t = (id, group, name, sub, build) => T.push({ id, group, name, sub, build: () => { const b = builder(); build(b); return b.done(); } });

/* ---------- boş mekânlar ---------- */
t('rect', 'Boş mekân', 'Dikdörtgen oda', '5 × 4 m', (b) => { b.room(0, 0, 500, 400); b.open('door:single', 100, 407, { to: 'N', hinge: 'W' }); b.open('window:double', 250, -7); });
t('square', 'Boş mekân', 'Kare oda', '4 × 4 m', (b) => { b.room(0, 0, 400, 400); b.open('door:single', 90, 407, { to: 'N', hinge: 'W' }); b.open('window:double', 200, -7); });
t('lshape', 'Boş mekân', 'L biçimli oda', '6 × 5 m', (b) => { b.walls([[-7, -7, 607, -7], [607, -7, 607, 257], [607, 257, 307, 257], [307, 257, 307, 507], [307, 507, -7, 507], [-7, 507, -7, -7]]); b.open('door:single', 90, 507, { to: 'N', hinge: 'W' }); b.open('window:triple', 300, -7); });
t('shell', 'Boş mekân', 'Boş daire kabuğu', '10 × 8 m, dış duvar', (b) => { b.room(0, 0, 1000, 800, '', 20); b.open('door:entry', 120, 810, { to: 'N', hinge: 'W' }); [250, 750].forEach((x) => b.open('window:triple', x, -10)); });

/* ---------- döşeli odalar ---------- */
t('bedroom', 'Döşeli oda', 'Yatak odası', '4 × 3,6 m', (b) => {
  const r = b.room(0, 0, 400, 360, 'Yatak odası');
  b.put(r, 'N', 'bedset', 200, {}); b.put(r, 'W', 'wardrobe_slide', 250, { w: 200 });
  b.put(r, 'E', 'dresser', 270); b.item('rug', 200, 230, 0, { w: 230, h: 150 });
  b.open('door:single', 300, 367, { to: 'N', hinge: 'E' }); b.open('window:double', 407, 100);
});
t('kidroom', 'Döşeli oda', 'Çocuk odası', '3,6 × 3 m', (b) => {
  const r = b.room(0, 0, 360, 300, 'Çocuk odası');
  b.put(r, 'W', 'kidbed', 87); b.put(r, 'N', 'kiddesk', 215); b.put(r, 'E', 'wardrobe', 80); b.put(r, 'W', 'toyshelf', 235);
  b.item('rug_round', 205, 190, 0, { w: 130, h: 130 });
  b.open('door:single', 290, 307, { to: 'N', hinge: 'E' }); b.open('window:double', 110, 307);
});
t('living', 'Döşeli oda', 'Oturma odası', '5 × 4 m', (b) => {
  const r = b.room(0, 0, 500, 400, 'Salon');
  b.item('rug', 250, 215, 0, { w: 260, h: 180 }); b.put(r, 'N', 'tv', 250); b.put(r, 'S', 'sofa', 250); b.item('coffee', 250, 220);
  b.put(r, 'W', 'armchair', 200, { gap: 15 }); b.put(r, 'E', 'shelf', 300); b.item('plant', 38, 38);
  b.open('door:double', 507, 130, { to: 'W', hinge: 'N', w: 140 }); b.open('window:double', -7, 90); b.open('window:double', 90, 407);
});
t('kitchen', 'Döşeli oda', 'Mutfak', '3,6 × 3 m', (b) => {
  const r = b.room(0, 0, 360, 300, 'Mutfak');
  b.put(r, 'N', 'fridge', 36); b.put(r, 'N', 'counter60', 102); b.put(r, 'N', 'ksink', 183); b.put(r, 'N', 'dishwasher', 263); b.put(r, 'E', 'counter_corner', 50, { w: 100, h: 100 });
  b.put(r, 'E', 'khob', 140); b.put(r, 'E', 'counter60', 211);
  b.item('dining4', 120, 195, 0, { w: 130, h: 140 });
  b.open('door:glass', 240, 307, { to: 'N', hinge: 'E' }); b.open('window:double', -7, 190);
});
t('bathroom', 'Döşeli oda', 'Banyo', '2,6 × 2,2 m', (b) => {
  const r = b.room(0, 0, 260, 220, 'Banyo');
  b.put(r, 'N', 'shower', 45); b.put(r, 'N', 'sink_vanity', 140); b.put(r, 'E', 'toilet', 40); b.put(r, 'W', 'washer', 150); b.item('bathmat', 140, 85);
  b.open('door:bath', 205, 227, { to: 'N', hinge: 'E' }); b.open('window:vent', -7, 145);
});
t('study', 'Döşeli oda', 'Çalışma odası', '3,2 × 3 m', (b) => {
  const r = b.room(0, 0, 320, 300, 'Çalışma odası');
  b.put(r, 'N', 'desk', 160); b.put(r, 'W', 'shelf', 190); b.put(r, 'W', 'shelf', 90); b.put(r, 'E', 'sofa2', 100, { w: 150 }); b.item('plant', 290, 270);
  b.open('door:single', 80, 307, { to: 'N', hinge: 'W' }); b.open('window:double', 160, -7);
});

/* ---------- daireler ---------- */
t('studio', 'Daire', 'Stüdyo daire (1+0)', 'yaklaşık 31 m²', (b) => {
  const main = b.room(0, 0, 600, 380, 'Stüdyo');
  const bath = b.room(0, 395, 220, 180, 'Banyo');
  const hall = b.room(235, 395, 365, 180, 'Antre');
  b.put(main, 'N', 'fridge', 40); b.put(main, 'N', 'khob', 117, { w: 80 }); b.put(main, 'N', 'ksink', 207); b.put(main, 'N', 'washer', 287);
  b.put(main, 'E', 'bed_queen', 110); b.put(main, 'S', 'tv', 120, { w: 150 }); b.put(main, 'W', 'sofa2', 215, { gap: 0 }); b.item('dining2', 300, 200, 90);
  b.put(bath, 'W', 'shower', 47); b.put(bath, 'S', 'toilet', 140); b.put(bath, 'N', 'sink_small', 190);
  b.put(hall, 'E', 'shoecab', 90); b.put(hall, 'S', 'portmanteau', 120);
  b.open('door:entry', 500, 585, { to: 'N', hinge: 'E' }); b.open('door:single', 340, 387, { to: 'S', hinge: 'W' }); b.open('door:bath', 227, 470, { to: 'W', hinge: 'S' });
  b.open('window:triple', 420, -7); b.open('window:double', -7, 180);
});
t('flat11', 'Daire', '1+1 daire', 'yaklaşık 52 m²', (b) => {
  const salon = b.room(0, 0, 520, 420, 'Salon ve mutfak');
  const bed = b.room(535, 0, 340, 420, 'Yatak odası');
  const hall = b.room(0, 435, 630, 190, 'Antre');
  const bath = b.room(645, 435, 230, 190, 'Banyo');
  b.put(salon, 'N', 'fridge', 40); b.put(salon, 'N', 'khob', 117, { w: 80 }); b.put(salon, 'N', 'counter60', 188); b.put(salon, 'N', 'ksink', 269); b.put(salon, 'N', 'dishwasher', 350);
  b.item('dining4', 410, 190, 0, { w: 120, h: 140 }); b.put(salon, 'W', 'sofa', 260); b.item('rug', 175, 270, 90, { w: 200, h: 150 }); b.item('coffee', 175, 260, 90); b.item('tv', 330, 305, 90, { w: 150 });
  b.put(bed, 'N', 'bedset', 170, {}); b.put(bed, 'E', 'wardrobe_slide', 300, { w: 180 });
  b.put(hall, 'S', 'shoecab', 70); b.put(hall, 'S', 'portmanteau', 190);
  b.put(bath, 'E', 'shower', 140, { w: 90 }); b.put(bath, 'N', 'sink_vanity', 180, { w: 70 }); b.put(bath, 'S', 'toilet', 80); b.put(bath, 'S', 'washer', 150);
  b.open('door:entry', 330, 635, { to: 'N', hinge: 'W' }); b.open('door:opening', 330, 427, { w: 150 }); b.open('door:single', 585, 427, { to: 'N', hinge: 'E' }); b.open('door:bath', 637, 495, { to: 'E', hinge: 'N' });
  b.open('window:double', 285, -7); b.open('window:triple', -7, 265); b.open('window:double', 882, 100); b.open('window:vent', 882, 480);
});
t('flat21', 'Daire', '2+1 daire', 'yaklaşık 85 m²', (b) => {
  const salon = b.room(0, 0, 480, 460, 'Salon');
  const kit = b.room(495, 0, 320, 300, 'Mutfak');
  const bed1 = b.room(830, 0, 360, 380, 'Yatak odası');
  const hall = b.room(495, 315, 320, 450, 'Antre');
  const bed2 = b.room(0, 475, 480, 290, 'Çocuk odası');
  const bath = b.room(830, 395, 360, 210, 'Banyo');
  const wc = b.room(830, 620, 360, 145, 'Çamaşır ve WC');
  b.item('rug_big', 210, 245, 90, { w: 260, h: 190 }); b.put(salon, 'W', 'lsofa', 230, { w: 250, h: 170 }); b.item('coffee', 245, 240, 90); b.put(salon, 'E', 'tv', 170); b.put(salon, 'S', 'buffet', 150); b.item('plant', 445, 38);
  b.put(kit, 'N', 'fridge', 40); b.put(kit, 'N', 'counter60', 107); b.put(kit, 'N', 'ksink', 188); b.put(kit, 'N', 'dishwasher', 269); b.put(kit, 'E', 'khob', 105); b.put(kit, 'E', 'counter60', 176); b.item('dining4', 575, 190, 0, { w: 115, h: 135 });
  b.put(bed1, 'E', 'bed', 190); b.put(bed1, 'E', 'nightstand', 80); b.put(bed1, 'E', 'nightstand', 300); b.put(bed1, 'N', 'wardrobe_slide', 110, { w: 200 });
  b.put(bed2, 'W', 'kidbed', 70); b.put(bed2, 'W', 'kidbed', 220); b.put(bed2, 'S', 'kiddesk', 255); b.put(bed2, 'N', 'wardrobe', 230); b.item('playmat', 310, 600, 0, { w: 110, h: 110 });
  b.put(hall, 'E', 'shoecab', 285); b.put(hall, 'W', 'console', 320, { w: 100 });
  b.put(bath, 'E', 'bath', 105, { w: 170 }); b.put(bath, 'N', 'sink_double', 180, { w: 130 }); b.put(bath, 'S', 'toilet', 110);
  b.put(wc, 'E', 'washer', 40); b.put(wc, 'E', 'dryer', 105); b.put(wc, 'S', 'toilet', 120); b.put(wc, 'N', 'sink_small', 230);
  b.open('door:entry', 655, 775, { to: 'N', hinge: 'E' });
  b.open('door:double', 487, 385, { to: 'W', hinge: 'S', w: 120 }); b.open('door:opening', 655, 307, { w: 150 });
  b.open('door:single', 822, 340, { to: 'E', hinge: 'S' }); b.open('door:single', 487, 535, { to: 'W', hinge: 'N' });
  b.open('door:bath', 822, 500, { to: 'E', hinge: 'S' }); b.open('door:bath', 822, 695, { to: 'E', hinge: 'N' });
  b.open('window:triple', 240, -7); b.open('window:double', -7, 90); b.open('window:double', 640, -7); b.open('window:double', 1120, -7); b.open('window:double', 130, 772); b.open('window:vent', 1197, 560);
});

/* ---------- iş yerleri ---------- */
t('office', 'İş yeri', 'Küçük ofis', 'yaklaşık 60 m²', (b) => {
  const open = b.room(0, 0, 620, 600, 'Ofis');
  const meet = b.room(635, 0, 380, 360, 'Toplantı odası');
  const boss = b.room(635, 375, 380, 225, 'Yönetici odası');
  b.item('workstation', 169, 180); b.item('workstation', 448, 180); b.put(open, 'W', 'officecab', 420); b.put(open, 'W', 'copier', 520); b.item('reception', 430, 440, 180, { w: 220, h: 130 }); b.put(open, 'S', 'waiting', 140); b.item('plant_palm', 565, 550);
  b.item('meeting8', 825, 180, 90, { w: 290, h: 180 }); b.put(meet, 'E', 'screen', 180);
  b.put(boss, 'E', 'desk_exec', 112, { w: 160, h: 125, gap: 5 }); b.put(boss, 'N', 'officecab', 230);
  b.open('door:double', 335, 607, { to: 'N', hinge: 'W' }); b.open('door:glass', 627, 260, { to: 'E', hinge: 'S' }); b.open('door:single', 627, 505, { to: 'E', hinge: 'S' });
  [150, 460].forEach((x) => b.open('window:triple', x, -7)); b.open('window:double', 1022, 180); b.open('window:double', 1022, 490);
});
t('cafe', 'İş yeri', 'Kafe', 'yaklaşık 64 m²', (b) => {
  const hall = b.room(0, 0, 800, 600, 'Kafe salonu');
  const wc = b.room(815, 0, 200, 220, 'WC');
  const kit = b.room(815, 235, 200, 365, 'Mutfak');
  b.item('barcounter', 600, 150, 0, { w: 300 }); b.put(hall, 'N', 'counter', 600, { w: 200 }); b.put(hall, 'N', 'drinkfridge', 755); b.item('cashdesk', 700, 300, 90);
  [95, 245, 395].forEach((y) => b.put(hall, 'W', 'booth', y, { w: 140, h: 180, gap: 0 }));
  [[300, 150], [300, 340], [470, 340], [300, 500], [490, 500]].forEach(([x, y]) => b.item('cafe2', x, y, 90));
  b.item('plant_palm', 755, 430);
  b.put(wc, 'N', 'toilet', 50); b.put(wc, 'E', 'sink_small', 90);
  b.put(kit, 'E', 'stove5', 90); b.put(kit, 'E', 'ksink2', 200); b.put(kit, 'S', 'fridge_sbs', 100);
  b.open('door:french', 660, 607, { to: 'N', hinge: 'W' }); b.open('door:bath', 807, 170, { to: 'E', hinge: 'S' }); b.open('door:single', 807, 400, { to: 'E', hinge: 'N' });
  b.open('window:full', 250, 607); b.open('window:full', 480, 607, { w: 160 });
});
t('garage', 'İş yeri', 'Garaj ve atölye', '6,5 × 6 m', (b) => {
  const r = b.room(0, 0, 650, 600, 'Garaj', 20);
  b.item('car', 200, 330); b.put(r, 'N', 'workbench', 420); b.put(r, 'N', 'toolcab', 560); b.put(r, 'E', 'rack', 230); b.put(r, 'E', 'rack', 360); b.item('motorcycle', 440, 380); b.item('bicycle', 545, 500, 90); b.item('tires', 610, 560);
  b.open('door:garage', 200, 610, { to: 'N' }); b.open('door:single', 660, 90, { to: 'W', hinge: 'N' }); b.open('window:strip', -10, 200);
});

MP.TEMPLATES = T;
})(typeof window !== 'undefined' ? window : globalThis);
