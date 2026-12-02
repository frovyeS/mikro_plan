/* Mikro Plan · dışa aktarma: JSON, SVG, PNG, ölçekli baskı (PDF) ve metraj tablosu */
(function () {
'use strict';
const { flushSync } = ReactDOM;
const { createRoot } = ReactDOM;
const MP = window.MP, G = MP.geo, M = MP.model, UI = MP.ui;
const { PlanContent, buildModel, area2, f1 } = UI;

const slug = (s) => MP.fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'mikroplan';
const today = () => new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
const xml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* dışa aktarımda her zaman açık tema renkleri kullanılır */
const LIGHT_VARS = {
  '--canvas': '#ffffff', '--floor': '#fbfbfc', '--wall': '#2b2b30', '--obj-fill': '#ffffff', '--obj-fill2': '#e9ebf0', '--obj-stroke': '#5d626b',
  '--obj-water': '#d4eaf7', '--obj-leaf': '#d3e9d2', '--obj-red': '#f4d3cf', '--room-text': '#26262b', '--room-sub': '#62626a',
  '--fl-parquet': '#f8f1e6', '--fl-tile': '#eef4f6', '--fl-marble': '#f3f2ef', '--fl-carpet': '#f2eef5', '--fl-concrete': '#eeeff0', '--fl-deck': '#f3e8db', '--fl-grass': '#e9f3e6',
  '--accent': '#0071e3', '--accent-weak': 'rgba(0,113,227,0.12)', '--door': '#8a6a3b', '--door-leaf': '#f3e9d8', '--glass': '#5aa7ea',
  '--dim': '#8e8e93', '--dim-text': '#3f3f46', '--label': '#2c2c30', '--text': '#1d1d1f', '--handle': '#ffffff', '--guide': '#0071e3', '--guide-text': '#0062c4',
};

/* çizimin kapladığı alan: duvarlar, eşyalar, notlar ve açılan kapı kanatları */
function drawingBounds(p, model) {
  const extra = [];
  const walls = new Map(p.walls.map((w) => [w.id, w]));
  p.openings.forEach((o) => {
    const w = walls.get(o.wall); if (!w) return;
    const f = MP.openingFrame(w, o);
    MP.leaves(o).forEach((lf) => { extra.push(f.toWorld(lf.x, w.t / 2 + lf.len), f.toWorld(lf.x + lf.dir * lf.len, w.t / 2)); });
  });
  const b = M.bounds({ ...p, texts: p.texts.concat(extra) }, model.graph);
  return b || { x0: 0, y0: 0, x1: 500, y1: 400, w: 500, h: 400 };
}

/* k: santimetre başına birim (çizgi ve yazı kalınlıklarını belirler) · pad: kenar boşluğu (cm) */
function renderSVG(p, { k, pad, dims = true, size, caption }) {
  const model = buildModel(p);
  const b = drawingBounds(p, model);
  const foot = caption ? 26 / k : 0;
  const vb = { x: b.x0 - pad, y: b.y0 - pad, w: b.w + 2 * pad, h: b.h + 2 * pad + foot };
  const dim = size ? size(vb) : { width: Math.round(vb.w * k), height: Math.round(vb.h * k) };
  const total = model.rooms.reduce((s, r) => s + r.net, 0);
  const host = document.createElement('div');
  const root = createRoot(host);
  flushSync(() => {
    root.render(
      <svg xmlns="http://www.w3.org/2000/svg" viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} width={dim.width} height={dim.height} fontFamily="Inter, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif">
        <rect x={vb.x} y={vb.y} width={vb.w} height={vb.h} fill="var(--canvas)" />
        <PlanContent p={p} model={model} k={k} layers={p.layers} dims={dims} forExport />
        {caption && <text x={vb.x + 14 / k} y={vb.y + vb.h - 12 / k} fontSize={11.5 / k} fill="var(--dim-text)">{`${p.name}  |  ${model.rooms.length ? `Net alan ${area2(total)} m²  |  ` : ''}${today()}  |  Mikro Plan`}</text>}
      </svg>
    );
  });
  let s = host.innerHTML;
  root.unmount();
  s = s.replace(/var\((--[a-z0-9-]+)\)/g, (a, n) => LIGHT_VARS[n] || '#000').replace(/ (data-kind|data-id|data-room|class)="[^"]*"/g, '');
  return { svg: s, vb, model, total, width: dim.width, height: dim.height };
}

function screenSVG(p, dims) {
  const model = buildModel(p), b = drawingBounds(p, model);
  const k = G.clamp(1500 / Math.max(b.w, b.h, 300), 0.3, 1.5);
  const r = renderSVG(p, { k, pad: 84 / k, dims, caption: true });
  return { ...r, svg: '<?xml version="1.0" encoding="UTF-8"?>\n' + r.svg };
}

const PRINT_SCALES = [20, 25, 50, 75, 100, 125, 150, 200, 250, 500, 1000, 2000];
const PAGE = { w: 277, h: 168, pad: 14 };
function printScale(b) {
  return PRINT_SCALES.find((s) => (b.w * 10) / s + 2 * PAGE.pad <= PAGE.w && (b.h * 10) / s + 2 * PAGE.pad <= PAGE.h) || PRINT_SCALES[PRINT_SCALES.length - 1];
}
function buildPrintSheet(p, dims) {
  const model = buildModel(p), b = drawingBounds(p, model), s = printScale(b);
  const k = 46 / s, pad = (PAGE.pad * s) / 10;
  const r = renderSVG(p, { k, pad, dims, size: (vb) => ({ width: `${(vb.w * 10) / s}mm`, height: `${(vb.h * 10) / s}mm` }) });
  const cell = (label, value) => `<div><span>${xml(label)}</span><b>${xml(value)}</b></div>`;
  const html = `<div class="ps-draw">${r.svg}</div><div class="ps-title">${cell('Proje', p.name)}${cell('Ölçek', `1:${s} (A4 yatay)`)}${cell('Net alan', r.model.rooms.length ? `${area2(r.total)} m²` : 'Kapalı oda yok')}${cell('Tarih', today())}${cell('Hazırlayan', 'Mikro Plan')}</div><p class="ps-note">Ölçeğin doğru çıkması için yazdırma penceresinde ölçeği %100 (gerçek boyut) seçin. Ön planlama çizimidir.</p>`;
  return { html, scale: s };
}

function csvCell(v) {
  let s = String(v);
  /* tablo programlarında formül olarak çalışmasın */
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function takeoffCSV(p) {
  const model = buildModel(p);
  const t = M.takeoff(p, model.rooms, model.graph);
  const num = (v) => v.toFixed(2).replace('.', ',');
  const rows = [['Proje', p.name], ['Tarih', today()], [],
    ['Odalar'], ['Oda', 'Net alan (m²)', 'Çevre (m)', 'Döşeme'], ...t.rooms.map((r) => [r.name, num(r.area), num(r.perim), r.floor]), ['Toplam', num(t.total)], [],
    ['Duvarlar'], ['Kalınlık (cm)', 'Eksen uzunluğu (m)'], ...t.walls.map((w) => [f1(w.t), num(w.len)]), [],
    ['Kapı ve pencereler'], ['Tip', 'Ölçü (cm)', 'Adet'], ...t.openings.map((o) => [o.name, o.size, o.count]), [],
    ['Eşyalar'], ['Eşya', 'Ölçü (cm)', 'Adet'], ...t.items.map((o) => [o.name, o.size, o.count])];
  return '﻿' + rows.map((r) => r.map(csvCell).join(';')).join('\r\n');
}

const exporter = {
  json(p) { downloadBlob(new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }), slug(p.name) + '.json'); },
  svg(p, dims) { const { svg } = screenSVG(p, dims); downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), slug(p.name) + '.svg'); },
  png(p, dims, done) {
    const { svg, width, height } = screenSVG(p, dims);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(2, 7000 / Math.max(width, height));
      const c = document.createElement('canvas'); c.width = Math.round(width * scale); c.height = Math.round(height * scale);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((blob) => { if (blob) { downloadBlob(blob, slug(p.name) + '.png'); done(true); } else done(false); }, 'image/png');
    };
    img.onerror = () => done(false);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  },
  print(p, dims) {
    const { html, scale } = buildPrintSheet(p, dims);
    let el = document.getElementById('print-sheet');
    if (!el) { el = document.createElement('div'); el.id = 'print-sheet'; document.body.appendChild(el); }
    el.innerHTML = html;
    setTimeout(() => window.print(), 60);
    return scale;
  },
  csv(p) { downloadBlob(new Blob([takeoffCSV(p)], { type: 'text/csv;charset=utf-8' }), slug(p.name) + '-metraj.csv'); },
};

Object.assign(UI, { slug, downloadBlob, exporter, screenSVG, buildPrintSheet, takeoffCSV });
})();
