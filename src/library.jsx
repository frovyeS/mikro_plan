/* Mikro Plan · kütüphane: eşyalar, kapı ve pencereler, şablonlar ve hepsinde arama */
(function () {
'use strict';
const { useState, useEffect, useRef, useMemo, memo } = React;
const MP = window.MP, M = MP.model, UI = MP.ui;
const { Icon, Thumb, OpeningThumb, GroupPreview, NumField, Seg } = UI;

const TPL_GROUPS = new Map();
const tplGroup = (t) => { let g = TPL_GROUPS.get(t.id); if (!g) { g = t.build(); TPL_GROUPS.set(t.id, g); } return g; };
let tplSearch = null;
const searchTemplates = (q) => {
  if (!tplSearch) tplSearch = MP.makeSearch(MP.TEMPLATES.map((t) => ({ name: t.name, tags: `${t.group} ${t.sub} şablon hazır plan`, tpl: t })));
  return tplSearch(q).map((e) => e.tpl);
};

const drag = (str) => (e) => { e.dataTransfer.setData('text/plain', str); e.dataTransfer.effectAllowed = 'copy'; };

const ItemTile = memo(function ItemTile({ d, fav, actions }) {
  return (
    <div className="tile-wrap">
      <button className="tile" draggable onDragStart={drag('item:' + d.kind)} onClick={() => actions.pickItem(d.kind)} title={`${d.name}, ${d.w} × ${d.h} cm, yükseklik ${d.z} cm`}>
        <Thumb kind={d.kind} w={d.w} h={d.h} size={48} />
        <span className="tn">{d.name}</span>
        <small>{d.w} × {d.h}</small>
      </button>
      <button className={'fav' + (fav ? ' on' : '')} aria-pressed={fav} aria-label={fav ? `${d.name} favorilerden çıkar` : `${d.name} favorilere ekle`} title={fav ? 'Favorilerden çıkar' : 'Favorilere ekle'} onClick={() => actions.toggleFav(d.kind)}>
        <Icon n="star" size={13} fill={fav ? 'currentColor' : 'none'} />
      </button>
    </div>
  );
});

/* yüzlerce küçük çizim ancak göründükçe oluşturulur */
function LazyGrid({ list, fav, actions, eager }) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(!!eager || !('IntersectionObserver' in window));
  useEffect(() => {
    if (seen || !ref.current) return undefined;
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); } }, { root: ref.current.closest('.side, .sheet-b'), rootMargin: '400px 0px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [seen]);
  if (!seen) return <div ref={ref} style={{ height: Math.ceil(list.length / 3) * 108 }} />;
  return <div className="tiles">{list.map((d) => <ItemTile key={d.kind} d={d} fav={fav.includes(d.kind)} actions={actions} />)}</div>;
}
const Group = ({ title, count, children }) => (
  <section className="lib-sec">
    <div className="sec-h"><h3>{title}</h3>{count !== undefined && <span className="count">{count}</span>}</div>
    {children}
  </section>
);

const OpeningTile = ({ def, actions }) => (
  <button className="tile open-tile" draggable onDragStart={drag(`open:${def.type}:${def.style}`)} onClick={() => actions.pickOpening(`${def.type}:${def.style}`)} title={`${def.name}, ${def.w} × ${def.hgt} cm${def.type === 'window' ? `, parapet ${def.sill} cm` : ''}`}>
    <OpeningThumb def={def} size={56} />
    <span className="tn">{def.name}</span>
    <small>{def.w} cm</small>
  </button>
);
const TemplateCard = memo(function TemplateCard({ t, actions }) {
  return (
    <button className="tpl" onClick={() => actions.pickTemplate(t)} title={`${t.name}, ${t.sub}`}>
      <GroupPreview group={tplGroup(t)} height={82} />
      <b>{t.name}</b><small>{t.sub}</small>
    </button>
  );
});

function CustomObject({ actions }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: '', shape: 'box', w: 80, h: 60, z: 75 });
  const set = (patch) => setF((v) => ({ ...v, ...patch }));
  return (
    <div className="custom">
      <button className="btn wide" aria-expanded={open} onClick={() => setOpen(!open)}><Icon n="plus" size={18} />Aradığınız yok mu? Özel ölçülü obje ekleyin</button>
      {open && (
        <form className="custom-form" onSubmit={(e) => { e.preventDefault(); actions.pickItem(f.shape, { name: f.name.trim() || 'Özel obje', w: f.w, h: f.h, z: f.z }); }}>
          <label className="field"><span className="field-l">Adı</span><span className="field-i"><input value={f.name} maxLength={40} placeholder="Örneğin: akvaryum standı" onChange={(e) => set({ name: e.target.value })} /></span></label>
          <Seg label="Biçim" value={f.shape} onChange={(v) => set({ shape: v })} options={[{ v: 'box', l: 'Köşeli' }, { v: 'cyl', l: 'Yuvarlak' }]} />
          <div className="grid3">
            <NumField label="Genişlik" value={f.w} min={5} max={1000} onChange={(v) => set({ w: v })} />
            <NumField label="Derinlik" value={f.h} min={5} max={1000} onChange={(v) => set({ h: v })} />
            <NumField label="Yükseklik" value={f.z} min={1} max={400} onChange={(v) => set({ z: v })} />
          </div>
          <button type="submit" className="btn primary wide">Plana ekle</button>
        </form>
      )}
    </div>
  );
}

function ItemsTab({ fav, recent, actions }) {
  const [cat, setCat] = useState('all');
  const [allCats, setAllCats] = useState(false);
  const byCat = useMemo(() => { const m = new Map(MP.CATS.map((c) => [c.id, []])); MP.CATALOG.forEach((d) => m.get(d.cat).push(d)); return m; }, []);
  const favList = fav.map((k) => MP.BY_KIND[k]).filter(Boolean);
  const recentList = recent.map((k) => MP.BY_KIND[k]).filter((d) => d && d.kind !== 'box' && d.kind !== 'cyl').slice(0, 6);
  const chips = [{ id: 'all', name: 'Tümü' }, { id: 'fav', name: 'Favoriler' }, ...MP.CATS];
  const pick = (id) => { setCat(id); setAllCats(false); const el = document.querySelector('.lib'); const sc = el && el.closest('.side, .sheet-b'); if (sc) sc.scrollTop = 0; };
  return (
    <>
      <div className={'cats' + (allCats ? ' open' : '')}>
        <div className="chips" role="group" aria-label="Kategoriler">
          {chips.map((c) => <button key={c.id} className={'chip' + (cat === c.id ? ' on' : '')} aria-pressed={cat === c.id} onClick={() => pick(c.id)}>{c.name}</button>)}
        </div>
        <button className="cats-more" aria-expanded={allCats} onClick={() => setAllCats(!allCats)} title={allCats ? 'Kategorileri daralt' : 'Tüm kategorileri göster'} aria-label={allCats ? 'Kategorileri daralt' : 'Tüm kategorileri göster'}><Icon n="chevron" size={16} /></button>
      </div>
      {cat === 'all' && (
        <>
          {favList.length > 0 && <Group title="Favoriler" count={favList.length}><LazyGrid list={favList} fav={fav} actions={actions} eager /></Group>}
          {recentList.length > 0 && <Group title="Son kullanılanlar"><LazyGrid list={recentList} fav={fav} actions={actions} eager /></Group>}
          {MP.CATS.map((c, i) => <Group key={c.id} title={c.name} count={byCat.get(c.id).length}><LazyGrid list={byCat.get(c.id)} fav={fav} actions={actions} eager={i < 2} /></Group>)}
        </>
      )}
      {cat === 'fav' && (favList.length ? <Group title="Favoriler" count={favList.length}><LazyGrid list={favList} fav={fav} actions={actions} eager /></Group> : <p className="empty pad">Henüz favoriniz yok. Bir eşyanın köşesindeki yıldıza dokunun.</p>)}
      {cat !== 'all' && cat !== 'fav' && <Group title={MP.CATS.find((c) => c.id === cat).name} count={byCat.get(cat).length}><LazyGrid key={cat} list={byCat.get(cat)} fav={fav} actions={actions} eager /></Group>}
      <CustomObject actions={actions} />
    </>
  );
}

function OpeningsTab({ actions }) {
  return (
    <>
      <div className="struct pad">
        <button className="tile wide" onClick={() => actions.startTool('wall')}><Icon n="wall" size={22} /><span>Duvar çiz<small>Köşe köşe, istediğiniz açıda</small></span></button>
        <button className="tile wide" onClick={() => actions.startTool('room')}><Icon n="room" size={22} /><span>Oda çiz<small>Sürükleyerek dört duvar</small></span></button>
      </div>
      {[['door', 'Kapılar'], ['window', 'Pencereler']].map(([type, title]) => {
        const list = MP.OPENINGS.filter((o) => o.type === type);
        return <Group key={type} title={title} count={list.length}><div className="tiles">{list.map((d) => <OpeningTile key={d.style} def={d} actions={actions} />)}</div></Group>;
      })}
      <p className="note"><Icon n="info" size={14} /><span>Bir tip seçip duvara tıklayın. İmleç duvarın hangi tarafındaysa kapı o yöne açılır.</span></p>
    </>
  );
}

function TemplatesTab({ blocks, actions, coarse }) {
  const groups = [...new Set(MP.TEMPLATES.map((t) => t.group))];
  return (
    <>
      <p className="note top"><Icon n="info" size={14} /><span>Şablon çiziminizi silmez. Planınız doluysa “planıma ekle” ya da “ayrı plan olarak aç” diye sorulur.</span></p>
      <Group title="Şablonlarım" count={blocks.length}>
        {blocks.length ? (
          <div className="tpls">
            {blocks.map((b) => (
              <div key={b.id} className="tpl-wrap">
                <button className="tpl" onClick={() => actions.pickBlock(b)} title={`${b.name} parçasını plana ekle`}><GroupPreview group={b.group} height={82} /><b>{b.name}</b><small>{b.group.walls.length ? `${b.group.walls.length} duvar, ` : ''}{b.group.items.length} eşya</small></button>
                <button className="tpl-del" aria-label={`${b.name} şablonunu sil`} title="Sil" onClick={() => actions.deleteBlock(b)}><Icon n="trash" size={13} /></button>
              </div>
            ))}
          </div>
        ) : <p className="empty pad">{coarse ? 'Kendi parçanızı saklamak için bir odaya dokunun, sonra “Şablonlarıma kaydet” deyin.' : 'Kendi parçanızı saklamak için planda birden fazla öğe seçin (Shift ile sürükleyin) ya da bir odaya tıklayın, sonra “Şablonlarıma kaydet” deyin.'}</p>}
      </Group>
      {groups.map((g) => <Group key={g} title={g}><div className="tpls">{MP.TEMPLATES.filter((t) => t.group === g).map((t) => <TemplateCard key={t.id} t={t} actions={actions} />)}</div></Group>)}
    </>
  );
}

function SearchResults({ q, fav, actions, results }) {
  const { items, openings, templates, openingsFirst } = results;
  const total = items.length + openings.length + templates.length;
  if (!total) {
    return (
      <>
        <p className="empty pad">“{q}” için sonuç yok. Daha kısa bir sözcük deneyin ya da aşağıdan özel ölçülü obje ekleyin.</p>
        <CustomObject actions={actions} />
      </>
    );
  }
  const op = openings.length > 0 && <Group key="o" title="Kapı ve pencere" count={openings.length}><div className="tiles">{openings.map((d) => <OpeningTile key={d.type + d.style} def={d} actions={actions} />)}</div></Group>;
  const it = items.length > 0 && <Group key="i" title="Eşyalar" count={items.length}><div className="tiles">{items.slice(0, 90).map((d) => <ItemTile key={d.kind} d={d} fav={fav.includes(d.kind)} actions={actions} />)}</div></Group>;
  const tp = templates.length > 0 && <Group key="t" title="Şablonlar" count={templates.length}><div className="tpls">{templates.map((t) => <TemplateCard key={t.id} t={t} actions={actions} />)}</div></Group>;
  return <>{openingsFirst ? [op, it, tp] : [it, op, tp]}</>;
}

function runSearch(q) {
  const items = MP.searchItems(q), openings = MP.searchOpenings(q), templates = searchTemplates(q).slice(0, 8);
  const f = MP.fold(q);
  const openingsFirst = /^(kap[i]?|pen|cam$)/.test(f) || (openings.length > 0 && MP.fold(openings[0].name).startsWith(f)) || !items.length;
  return { items, openings, templates, openingsFirst };
}

const LibraryPanel = memo(function LibraryPanel({ tab, setTab, fav, recent, blocks, actions, searchRef, coarse }) {
  const [q, setQ] = useState('');
  const query = q.trim();
  const results = useMemo(() => (query ? runSearch(query) : null), [query]);
  const first = () => {
    if (!results) return;
    const order = results.openingsFirst ? ['openings', 'items', 'templates'] : ['items', 'openings', 'templates'];
    const key = order.find((k) => results[k].length);
    if (key === 'items') actions.pickItem(results.items[0].kind);
    else if (key === 'openings') actions.pickOpening(`${results.openings[0].type}:${results.openings[0].style}`);
    else if (key === 'templates') actions.pickTemplate(results.templates[0]);
  };
  return (
    <div className="lib">
      <div className="lib-head">
        <div className="search">
          <Icon n="search" size={16} />
          <input ref={searchRef} type="search" placeholder={`${MP.CATALOG.length} eşya, kapı, şablon ara`} aria-label="Eşya, kapı, pencere ve şablon ara" value={q} enterKeyHint="go"
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); first(); e.currentTarget.blur(); }
              else if (e.key === 'Escape') { e.preventDefault(); if (q) setQ(''); else e.currentTarget.blur(); }
            }} />
          {q ? <button className="ibtn tiny" aria-label="Aramayı temizle" onClick={() => setQ('')}><Icon n="x" size={14} /></button> : !coarse && <kbd aria-hidden="true">/</kbd>}
        </div>
        {!query && (
          <div className="lib-tabs" role="tablist" aria-label="Kütüphane bölümü">
            {[['items', 'Eşyalar'], ['openings', 'Kapı ve pencere'], ['templates', 'Şablonlar']].map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
            ))}
          </div>
        )}
      </div>
      {query ? <SearchResults q={query} fav={fav} actions={actions} results={results} />
        : tab === 'openings' ? <OpeningsTab actions={actions} />
          : tab === 'templates' ? <TemplatesTab blocks={blocks} actions={actions} coarse={coarse} />
            : <ItemsTab fav={fav} recent={recent} actions={actions} />}
    </div>
  );
});

Object.assign(UI, { LibraryPanel, tplGroup, runSearch });
})();
