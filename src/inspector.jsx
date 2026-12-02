/* Mikro Plan · özellikler paneli ve görünüm ayarları */
(function () {
'use strict';
const MP = window.MP, G = MP.geo, M = MP.model, UI = MP.ui;
const { Icon, Thumb, OpeningThumb, NumField, Seg, Presets, Switch, Sec, SWATCHES, f1, area2, openingGaps } = UI;

const ROOM_NAMES = ['Salon', 'Yatak odası', 'Çocuk odası', 'Mutfak', 'Salon ve mutfak', 'Yemek odası', 'Banyo', 'WC', 'Antre', 'Koridor', 'Çalışma odası', 'Giyinme odası', 'Kiler', 'Balkon', 'Teras', 'Garaj', 'Depo', 'Ofis', 'Toplantı odası', 'Mağaza'];
const m1 = (cm) => (cm / 100).toFixed(2).replace('.', ',');

const Head = ({ thumb, icon, title, sub, children }) => (
  <div className="obj-head">
    <div className={'obj-thumb' + (icon ? ' ico' : '')}>{icon ? <Icon n={icon} size={26} /> : thumb}</div>
    <div className="obj-t">{children || <b className="obj-title">{title}</b>}<small>{sub}</small></div>
  </div>
);
const Act = ({ icon, label, onClick, danger, primary, disabled }) => (
  <button className={'btn' + (danger ? ' danger' : '') + (primary ? ' primary' : '')} onClick={onClick} disabled={disabled}><Icon n={icon} size={17} />{label}</button>
);
const Stat = ({ label, value }) => <div><span>{label}</span><b>{value}</b></div>;

function ProjectView({ p, model, checks, actions }) {
  const total = model.rooms.reduce((s, r) => s + r.net, 0);
  const doors = p.openings.filter((o) => o.type === 'door').length;
  const empty = M.isEmpty(p);
  return (
    <>
      <Head icon="plan" title="Plan" sub={empty ? 'Henüz boş' : `${p.walls.length} duvar, ${p.items.length} eşya`} />
      <div className="stats">
        <Stat label="Toplam net alan" value={`${area2(total)} m²`} />
        <Stat label="Oda" value={model.rooms.length} />
        <Stat label="Kapı" value={doors} />
        <Stat label="Pencere" value={p.openings.length - doors} />
      </div>
      {model.rooms.length > 0 && (
        <Sec title="Odalar">
          <div className="list">
            {model.rooms.map((r) => (
              <button key={r.key} className="list-row" onClick={() => actions.select({ room: r.label })}><span>{r.name}</span><b>{area2(r.net)} m²</b></button>
            ))}
          </div>
        </Sec>
      )}
      {p.walls.length >= 3 && !model.rooms.length && <div className="callout"><Icon n="info" size={16} /><span>Duvarlar henüz kapalı bir oda oluşturmuyor. Uçlar birleşince oda ve m² kendiliğinden görünür.</span></div>}
      {!empty && (
        <Sec title="Plan kontrolü" right={<span className={'badge' + (checks.length ? ' warn' : ' ok')}>{checks.length ? checks.length : 'Sorun yok'}</span>}>
          {checks.length > 0 && (
            <div className="list checks">
              {checks.slice(0, 12).map((c) => <button key={c.id} className="list-row" onClick={() => actions.focus(c.sel)}><Icon n="warn" size={15} /><span>{c.text}</span></button>)}
              {checks.length > 12 && <p className="empty">ve {checks.length - 12} uyarı daha</p>}
            </div>
          )}
          {!checks.length && <p className="empty">Kapı açılışları, pencere önleri ve duvara taşan eşyalar denetlendi.</p>}
        </Sec>
      )}
      <Sec title="Yapı ölçüleri">
        <div className="grid2">
          <NumField label="Tavan yüksekliği" value={p.height} min={200} max={600} onChange={(v) => actions.setProject({ height: v }, 'height')} />
          <NumField label="Yeni duvar kalınlığı" value={p.wallT} min={5} max={60} step={1} onChange={(v) => actions.setProject({ wallT: v }, 'wallT')} />
        </div>
      </Sec>
      <div className="actions"><Act icon="table" label="Metraj listesi" onClick={actions.openMetraj} disabled={empty} /></div>
    </>
  );
}

function ItemView({ p, it, actions }) {
  const def = MP.defOf(it.kind), cat = MP.CATS.find((c) => c.id === def.cat);
  const cx = it.x + it.w / 2, cy = it.y + it.h / 2;
  const key = (f) => it.id + f;
  const patch = (v, f) => actions.patchItem(it.id, v, key(f));
  const resized = it.w !== def.w || it.h !== def.h || it.z !== def.z;
  const isCustom = it.kind === 'box' || it.kind === 'cyl';
  return (
    <>
      <Head thumb={<Thumb kind={it.kind} w={it.w} h={it.h} size={44} color={it.color} />} sub={isCustom ? 'Özel obje' : cat ? cat.name : 'Eşya'}>
        <input className="obj-name" aria-label="Eşyanın adı" value={it.name} maxLength={60} onChange={(e) => patch({ name: e.target.value }, 'n')} />
      </Head>
      <div className="actions">
        <Act icon="rotate" label="Döndür" onClick={() => actions.rotate(90)} />
        <Act icon="mirror" label="Aynala" onClick={actions.flip} />
        <Act icon="copy" label="Çoğalt" onClick={actions.duplicate} />
        <Act icon="trash" label="Sil" danger onClick={actions.remove} />
      </div>
      <Sec title="Boyut" right={resized && !isCustom ? <button className="link" onClick={() => patch({ w: def.w, h: def.h, z: def.z, x: cx - def.w / 2, y: cy - def.h / 2 }, 'reset')}>Standarda dön</button> : null}>
        <div className="grid3">
          <NumField label="Genişlik" value={it.w} min={5} max={2000} onChange={(v) => patch({ w: v, x: cx - v / 2 }, 'w')} />
          <NumField label="Derinlik" value={it.h} min={5} max={2000} onChange={(v) => patch({ h: v, y: cy - v / 2 }, 'h')} />
          <NumField label="Yükseklik" value={it.z} min={1} max={600} onChange={(v) => patch({ z: v }, 'z')} />
        </div>
      </Sec>
      <Sec title="Konum ve açı">
        <div className="grid3">
          <NumField label="Merkez X" value={cx} onChange={(v) => patch({ x: v - it.w / 2 }, 'x')} />
          <NumField label="Merkez Y" value={cy} onChange={(v) => patch({ y: v - it.h / 2 }, 'y')} />
          <NumField label="Açı" unit="°" value={it.rot} min={-360} max={360} step={15} onChange={(v) => patch({ rot: ((Math.round(v) % 360) + 360) % 360 }, 'r')} />
        </div>
        <Presets label="Hazır açılar" values={[0, 90, 180, 270]} value={it.rot} suffix="°" onPick={(v) => patch({ rot: v }, 'rp')} />
      </Sec>
      <Sec title="Renk">
        <div className="swatches" role="radiogroup" aria-label="Renk">
          <button role="radio" aria-checked={!it.color} className={'swatch auto' + (!it.color ? ' on' : '')} title="Varsayılan renk" aria-label="Varsayılan renk" onClick={() => patch({ color: undefined }, 'c0')} />
          {SWATCHES.map(([id, hex, name]) => <button key={id} role="radio" aria-checked={it.color === id} className={'swatch' + (it.color === id ? ' on' : '')} style={{ background: hex }} title={name} aria-label={name} onClick={() => patch({ color: id }, 'c' + id)} />)}
        </div>
        <p className="hint">Renk planda ve 3D görünümde uygulanır.</p>
      </Sec>
      <Sec>
        <Switch icon="lock" label="Yerini kilitle" hint="Kilitli eşya sürüklenmez" checked={!!it.lock} onChange={(v) => actions.patchItem(it.id, { lock: v || undefined })} />
      </Sec>
    </>
  );
}

function WallView({ p, model, w, actions }) {
  const len = G.wallLen(w);
  return (
    <>
      <Head icon="wall" title="Duvar" sub={`${f1(Math.round(len))} cm uzunluk, ${f1(w.t)} cm kalınlık`} />
      <Sec title="Bu duvara ekle">
        <div className="struct">
          <button className="btn" onClick={() => actions.addOpeningToWall(w.id, 'door:single')}><Icon n="door" size={18} />Kapı ekle</button>
          <button className="btn" onClick={() => actions.addOpeningToWall(w.id, 'window:double')}><Icon n="window" size={18} />Pencere ekle</button>
        </div>
      </Sec>
      <Sec title="Uzunluk">
        <div className="grid2"><NumField label="Eksen uzunluğu" value={Math.round(len * 10) / 10} min={10} max={10000} onChange={(v) => actions.setWallLength(w.id, v)} /></div>
        <p className="hint">Köşeler birbirine bağlı kalır; komşu duvar buna göre kayar.</p>
      </Sec>
      <Sec title="Kalınlık">
        <Presets label="Hazır kalınlıklar" values={[8, 10, 15, 20, 25, 30]} value={w.t} onPick={(v) => actions.setThickness([w.id], v)} />
        <div className="grid2 gap-top">
          <NumField label="Kalınlık" value={w.t} min={3} max={100} step={1} onChange={(v) => actions.setThickness([w.id], v, w.id + 't')} />
          <button className="btn align-end" onClick={() => actions.setThickness(p.walls.map((q) => q.id), w.t)}>Tüm duvarlara uygula</button>
        </div>
      </Sec>
      <div className="actions"><Act icon="trash" label="Duvarı sil" danger onClick={actions.remove} /></div>
      <p className="note"><Icon n="info" size={14} /><span>Duvarın gövdesini sürükleyerek kaydırın, uçlardaki yuvarlak tutamaçlarla köşeleri taşıyın.</span></p>
    </>
  );
}

function OpeningView({ p, model, o, actions }) {
  const def = MP.openingDef(o), wall = p.walls.find((q) => q.id === o.wall);
  if (!wall) return null;
  const isDoor = o.type === 'door';
  const key = (f) => o.id + f;
  const patch = (v, f) => actions.patchOpening(o.id, v, key(f));
  const gaps = openingGaps(model, wall, o);
  const d = G.wallDir(wall), horiz = Math.abs(d.x) >= Math.abs(d.y), forward = horiz ? d.x > 0 : d.y > 0;
  const names = horiz ? ['Soldan', 'Sağdan'] : ['Üstten', 'Alttan'];
  const lowName = forward ? names[0] : names[1], highName = forward ? names[1] : names[0];
  const low = gaps && { label: lowName, value: gaps.left, set: (v) => patch({ pos: gaps.lo + v + o.w / 2 }, 'gl') };
  const high = gaps && { label: highName, value: gaps.right, set: (v) => patch({ pos: gaps.hi - v - o.w / 2 }, 'gr') };
  const pair = forward ? [low, high] : [high, low];
  const list = MP.OPENINGS.filter((q) => q.type === o.type);
  const hasHinge = isDoor && !['opening', 'arch', 'garage', 'slidingGlass', 'double', 'french'].includes(o.style);
  return (
    <>
      <Head thumb={<OpeningThumb def={{ ...o, name: def.name }} size={46} />} title={def.name} sub={`${isDoor ? 'Kapı' : 'Pencere'}, ${f1(Math.round(o.w))} × ${f1(Math.round(o.hgt))} cm`} />
      <div className="actions">
        {hasHinge && <Act icon="hinge" label="Menteşe tarafı" onClick={() => patch({ hinge: o.hinge === 'end' ? 'start' : 'end' }, 'h' + Date.now())} />}
        <Act icon="swap" label={isDoor ? 'Açılış yönü' : 'İç-dış çevir'} onClick={() => patch({ side: -o.side }, 's' + Date.now())} />
        <Act icon="copy" label="Çoğalt" onClick={actions.duplicate} />
        <Act icon="trash" label="Sil" danger onClick={actions.remove} />
      </div>
      <Sec title="Tip">
        <select className="select" aria-label={isDoor ? 'Kapı tipi' : 'Pencere tipi'} value={def.style} onChange={(e) => {
          const nd = MP.openingDef({ type: o.type, style: e.target.value });
          const c = o.pos;
          patch({ style: nd.style, w: nd.w, hgt: nd.hgt, sill: nd.sill, pos: c }, 'style' + nd.style);
        }}>
          {list.map((q) => <option key={q.style} value={q.style}>{q.name}</option>)}
        </select>
      </Sec>
      <Sec title="Ölçüler">
        <Presets label="Hazır genişlikler" values={isDoor ? [70, 80, 90, 100, 120, 160] : [60, 90, 120, 150, 180, 240]} value={o.w} onPick={(v) => patch({ w: v }, 'wp')} />
        <div className={(isDoor ? 'grid2' : 'grid3') + ' gap-top'}>
          <NumField label="Genişlik" value={Math.round(o.w * 10) / 10} min={30} max={Math.max(30, Math.floor(G.wallLen(wall)))} onChange={(v) => patch({ w: v }, 'w')} />
          <NumField label="Yükseklik" value={o.hgt} min={20} max={600} onChange={(v) => patch({ hgt: v }, 'hg')} />
          {!isDoor && <NumField label="Yerden (parapet)" value={o.sill} min={0} max={400} onChange={(v) => patch({ sill: v }, 'si')} />}
        </div>
      </Sec>
      {gaps && (
        <Sec title="Köşelere uzaklık" right={<button className="link" onClick={() => patch({ pos: (gaps.lo + gaps.hi) / 2 }, 'center' + Date.now())}>Duvara ortala</button>}>
          <div className="grid2">
            {pair.map((g) => <NumField key={g.label} label={g.label} value={Math.round(g.value * 10) / 10} min={0} max={10000} onChange={g.set} />)}
          </div>
          <p className="hint">Kapı ya da pencereyi planda duvar boyunca sürükleyebilir, başka bir duvara da taşıyabilirsiniz.</p>
        </Sec>
      )}
    </>
  );
}

function RoomView({ p, model, r, actions }) {
  const perim = r.perim, wallArea = (perim * p.height) / 10000;
  const openArea = p.openings.filter((o) => {
    const w = p.walls.find((q) => q.id === o.wall);
    if (!w) return false;
    const f = MP.openingFrame(w, o);
    return [1, -1].some((s) => G.insideRoom({ x: f.c.x + f.n.x * s * (w.t / 2 + 4), y: f.c.y + f.n.y * s * (w.t / 2 + 4) }, r));
  }).reduce((s, o) => s + (o.w * Math.min(o.hgt, p.height)) / 10000, 0);
  return (
    <>
      <Head icon="room" sub="Oda">
        <input id="room-name" className="obj-name" aria-label="Oda adı" list="room-names" maxLength={40} value={r.meta ? r.meta.name : ''} placeholder={r.name} onChange={(e) => actions.setRoomMeta(r, { name: e.target.value }, 'rname' + r.key)} />
        <datalist id="room-names">{ROOM_NAMES.map((n) => <option key={n} value={n} />)}</datalist>
      </Head>
      <div className="stats">
        <Stat label="Net alan" value={`${area2(r.net)} m²`} />
        <Stat label="İç çevre" value={`${m1(perim)} m`} />
        <Stat label="Duvar yüzeyi" value={`${Math.max(0, wallArea - openArea).toFixed(1).replace('.', ',')} m²`} />
        <Stat label="İçindeki eşya" value={r.items.length} />
      </div>
      <p className="hint pad">Duvar yüzeyi, tavan yüksekliğine göre hesaplanır; kapı ve pencere boşlukları düşülmüştür.</p>
      <Sec title="Döşeme">
        <div className="floors" role="radiogroup" aria-label="Döşeme">
          {M.FLOORS.map((f) => {
            const on = (r.meta ? r.meta.floor : 'auto') === f.id;
            return <button key={f.id} role="radio" aria-checked={on} className={'floor-chip' + (on ? ' on' : '')} onClick={() => actions.setRoomMeta(r, { floor: f.id })}><i style={f.c ? { background: f.c } : undefined} className={f.c ? '' : 'auto'} />{f.name}</button>;
          })}
        </div>
      </Sec>
      <div className="actions col">
        <Act icon="copy" label="Odayı kopyala" onClick={() => actions.copyRoom(r)} />
        <Act icon="save" label="Şablonlarıma kaydet" onClick={() => actions.saveRoomBlock(r)} />
        <Act icon="select" label="İçindeki eşyaları seç" onClick={() => actions.select({ ids: r.items.map((i) => i.id) })} disabled={!r.items.length} />
        <Act icon="trash" label="İçini boşalt" danger onClick={() => actions.clearRoom(r)} disabled={!r.items.length} />
      </div>
    </>
  );
}

function MultiView({ p, ids, actions }) {
  const has = new Set(ids);
  const count = [['duvar', p.walls], ['kapı ve pencere', p.openings], ['eşya', p.items], ['yazı', p.texts], ['ölçü', p.measures]]
    .map(([label, list]) => [label, list.filter((v) => has.has(v.id)).length]).filter((v) => v[1]);
  const items = p.items.filter((i) => has.has(i.id));
  const allLocked = items.length > 0 && items.every((i) => i.lock);
  return (
    <>
      <Head icon="select" title={`${ids.length} parça seçili`} sub={count.map(([l, n]) => `${n} ${l}`).join(', ')} />
      <div className="actions col">
        <Act icon="rotate" label="90° döndür" onClick={() => actions.rotate(90)} />
        <Act icon="mirror" label="Aynala" onClick={actions.flip} />
        <Act icon="copy" label="Kopyala ve yerleştir" onClick={actions.duplicate} />
        <Act icon="save" label="Şablonlarıma kaydet" onClick={actions.saveBlock} />
        {items.length > 0 && <Act icon="lock" label={allLocked ? 'Kilitleri aç' : 'Eşyaları kilitle'} onClick={() => actions.setLock(items.map((i) => i.id), !allLocked)} />}
        <Act icon="trash" label="Seçilenleri sil" danger onClick={actions.remove} />
      </div>
      <p className="note"><Icon n="info" size={14} /><span>Seçilenlerden birini sürükleyince hepsi birlikte taşınır. Shift ile tıklayarak seçime ekleyin ya da çıkarın.</span></p>
    </>
  );
}

function TextView({ t, actions }) {
  return (
    <>
      <Head icon="text" title="Yazı" sub="Plan üzerinde not" />
      <Sec title="Metin">
        <label className="field"><span className="field-i"><input id="text-value" aria-label="Metin" value={t.text} maxLength={120} onChange={(e) => actions.patchNote('texts', t.id, { text: e.target.value }, t.id + 'x')} /></span></label>
      </Sec>
      <Sec title="Boyut">
        <Presets label="Yazı boyutu" values={[14, 18, 22, 30, 44]} value={t.size} onPick={(v) => actions.patchNote('texts', t.id, { size: v })} />
      </Sec>
      <div className="actions"><Act icon="copy" label="Çoğalt" onClick={actions.duplicate} /><Act icon="trash" label="Sil" danger onClick={actions.remove} /></div>
    </>
  );
}
function MeasureView({ m, actions }) {
  return (
    <>
      <Head icon="ruler" title="Ölçü" sub={`${f1(G.dist(m.a, m.b))} cm`} />
      <div className="actions"><Act icon="trash" label="Ölçüyü sil" danger onClick={actions.remove} /></div>
      <p className="note"><Icon n="info" size={14} /><span>Uçlardaki tutamaçları sürükleyerek ölçüyü değiştirin.</span></p>
    </>
  );
}

function Inspector({ p, model, sel, checks, actions }) {
  let view = null;
  if (sel && sel.room) {
    const r = model.rooms.find((q) => G.insideRoom(sel.room, q));
    if (r) view = <RoomView key={'room' + r.key} p={p} model={model} r={r} actions={actions} />;
  } else if (sel && sel.ids && sel.ids.length === 1) {
    const id = sel.ids[0];
    const it = p.items.find((v) => v.id === id), w = p.walls.find((v) => v.id === id), o = p.openings.find((v) => v.id === id), t = p.texts.find((v) => v.id === id), m = p.measures.find((v) => v.id === id);
    if (it) view = <ItemView key={id} p={p} it={it} actions={actions} />;
    else if (w) view = <WallView key={id} p={p} model={model} w={w} actions={actions} />;
    else if (o) view = <OpeningView key={id} p={p} model={model} o={o} actions={actions} />;
    else if (t) view = <TextView key={id} t={t} actions={actions} />;
    else if (m) view = <MeasureView key={id} m={m} actions={actions} />;
  } else if (sel && sel.ids && sel.ids.length > 1) view = <MultiView p={p} ids={sel.ids} actions={actions} />;
  return <div className="insp">{view || <ProjectView p={p} model={model} checks={checks} actions={actions} />}</div>;
}

function ViewPanel({ p, ui, setUi, setLayer }) {
  const L = { ...M.DEF_LAYERS, ...p.layers };
  return (
    <div className="viewp">
      <Sec title="Planda göster">
        <div className="rows">
          <Switch icon="wall" label="Duvarlar" checked={L.walls !== false} onChange={(v) => setLayer('walls', v)} />
          <Switch icon="door" label="Kapı ve pencereler" checked={L.openings !== false} onChange={(v) => setLayer('openings', v)} />
          <Switch icon="library" label="Eşyalar" checked={L.objects !== false} onChange={(v) => setLayer('objects', v)} />
          <Switch icon="text" label="Oda ve eşya adları" checked={L.labels !== false} onChange={(v) => setLayer('labels', v)} />
          <Switch icon="ruler" label="Yazı ve ölçü notları" checked={L.notes !== false} onChange={(v) => setLayer('notes', v)} />
          <Switch icon="center" label="Duvar ölçüleri" checked={ui.dims} onChange={(v) => setUi({ dims: v })} />
        </div>
      </Sec>
      <Sec title="Çizim yardımcıları">
        <div className="rows">
          <Switch icon="grid" label="Izgara" checked={ui.grid} onChange={(v) => setUi({ grid: v })} />
          <Switch icon="magnet" label="Akıllı yakalama" hint="Köşe, duvar ve 5 cm adım. Alt tuşu geçici kapatır." checked={ui.snap} onChange={(v) => setUi({ snap: v })} />
        </div>
      </Sec>
    </div>
  );
}

Object.assign(UI, { Inspector, ViewPanel });
})();
