/* Mikro Plan · pencereler: şablon sorusu, onay, metraj, projelerim, kısayollar */
(function () {
'use strict';
const MP = window.MP, M = MP.model, UI = MP.ui;
const { Icon, Modal, GroupPreview, area2, f1 } = UI;

/* dolu bir planın üstüne şablon ya da dosya gelirken her zaman sorulur */
function IncomingDialog({ title, group, sub, planName, onAdd, onOpen, onClose }) {
  return (
    <Modal title={title} onClose={onClose} className="incoming">
      {group && <div className="incoming-preview"><GroupPreview group={group} height={170} /></div>}
      {sub && <p className="muted center">{sub}</p>}
      <div className="choices">
        <button className="choice primary" onClick={onAdd} data-autofocus="true">
          <Icon n="plus" size={22} />
          <span><b>Planıma ekle</b><small>“{planName}” olduğu gibi kalır. Yeni parçayı istediğiniz yere kendiniz koyarsınız; üst üste gelen duvarlar birleşir.</small></span>
        </button>
        <button className="choice" onClick={onOpen}>
          <Icon n="file" size={22} />
          <span><b>Ayrı plan olarak aç</b><small>Şu anki planınız önce Projelerim’e kaydedilir, istediğinizde geri açarsınız.</small></span>
        </button>
      </div>
      <button className="btn wide" onClick={onClose}>Vazgeç</button>
    </Modal>
  );
}

function ConfirmDialog({ title, body, confirmLabel, danger, onConfirm, onClose }) {
  return (
    <Modal title={title} onClose={onClose} footer={(<><button className="btn" onClick={onClose}>Vazgeç</button><button className={'btn ' + (danger ? 'danger-fill' : 'primary')} data-autofocus="true" onClick={onConfirm}>{confirmLabel}</button></>)}>
      <p className="muted">{body}</p>
    </Modal>
  );
}

function PromptDialog({ title, label, initial, confirmLabel, onConfirm, onClose }) {
  const [v, setV] = React.useState(initial || '');
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onConfirm(v.trim() || initial); }}>
        <label className="field"><span className="field-l">{label}</span><span className="field-i"><input data-autofocus="true" value={v} maxLength={60} onChange={(e) => setV(e.target.value)} onFocus={(e) => e.target.select()} /></span></label>
        <div className="modal-f inline"><button type="button" className="btn" onClick={onClose}>Vazgeç</button><button type="submit" className="btn primary">{confirmLabel}</button></div>
      </form>
    </Modal>
  );
}

const Table = ({ head, rows, foot }) => (
  <div className="table-wrap">
    <table>
      <thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      {foot && <tfoot><tr>{foot.map((c, j) => <td key={j}>{c}</td>)}</tr></tfoot>}
    </table>
  </div>
);
const n2 = (v) => v.toFixed(2).replace('.', ',');

function MetrajDialog({ p, model, onCSV, onClose }) {
  const t = M.takeoff(p, model.rooms, model.graph);
  return (
    <Modal title="Metraj listesi" wide onClose={onClose} footer={(<><button className="btn" onClick={onClose}>Kapat</button><button className="btn primary" data-autofocus="true" onClick={onCSV}><Icon n="download" size={17} />Tablo olarak indir (CSV)</button></>)}>
      <h3>Odalar</h3>
      {t.rooms.length ? <Table head={['Oda', 'Döşeme', 'İç çevre', 'Net alan']} rows={t.rooms.map((r) => [r.name, r.floor, `${n2(r.perim)} m`, `${n2(r.area)} m²`])} foot={['Toplam', '', '', `${n2(t.total)} m²`]} /> : <p className="empty">Kapalı oda yok.</p>}
      {t.walls.length > 0 && (<><h3>Duvarlar</h3><Table head={['Kalınlık', 'Eksen uzunluğu']} rows={t.walls.map((w) => [`${f1(w.t)} cm`, `${n2(w.len)} m`])} /></>)}
      {t.openings.length > 0 && (<><h3>Kapı ve pencereler</h3><Table head={['Tip', 'Genişlik × yükseklik', 'Adet']} rows={t.openings.map((o) => [o.name, `${o.size} cm`, o.count])} /></>)}
      {t.items.length > 0 && (<><h3>Eşyalar</h3><Table head={['Eşya', 'Genişlik × derinlik', 'Adet']} rows={t.items.map((o) => [o.name, `${o.size} cm`, o.count])} /></>)}
      <p className="hint">Ölçüler çiziminizden hesaplanır. Malzeme siparişinden önce yerinde ölçü alın.</p>
    </Modal>
  );
}

const when = (at) => new Date(at).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
function ProjectsDialog({ current, list, onSaveCopy, onOpen, onDelete, onDownload, onClose }) {
  return (
    <Modal title="Projelerim" wide onClose={onClose}>
      <div className="proj-now">
        <div><b>{current.name}</b><small>Açık plan, her değişiklik otomatik kaydedilir</small></div>
        <button className="btn primary" onClick={onSaveCopy} data-autofocus="true"><Icon n="save" size={17} />Bir kopyasını sakla</button>
      </div>
      {list.length ? (
        <ul className="proj-list">
          {list.map((e) => (
            <li key={e.id}>
              <div className="proj-prev">{M.isEmpty(e.data) ? <Icon n="plan" size={24} /> : <GroupPreview group={e.data} height={56} />}</div>
              <div className="proj-info"><b>{e.name}</b><small>{when(e.at)}{e.auto ? ', otomatik yedek' : ''}</small><small>{e.data.walls.length} duvar, {e.data.items.length} eşya</small></div>
              <div className="proj-act">
                <button className="btn" onClick={() => onOpen(e)}>Aç</button>
                <button className="ibtn" onClick={() => onDownload(e)} aria-label={`${e.name} planını JSON olarak indir`} title="JSON indir"><Icon n="download" size={17} /></button>
                <button className="ibtn" onClick={() => onDelete(e)} aria-label={`${e.name} kaydını sil`} title="Sil"><Icon n="trash" size={17} /></button>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="empty pad">Saklanan plan yok. Yeni plan açtığınızda ya da bir şablonu ayrı plan olarak açtığınızda mevcut planınız buraya yedeklenir.</p>}
      <p className="hint">Planlar yalnızca bu tarayıcıda saklanır. Tarayıcı verilerini temizlerseniz silinir; önemli planları JSON olarak indirin.</p>
    </Modal>
  );
}

const KEYS = [
  ['Araçlar', [['V', 'Seç ve taşı'], ['W', 'Duvar çiz'], ['M', 'Oda çiz'], ['K', 'Kapı yerleştir'], ['P', 'Pencere yerleştir'], ['O', 'Ölçü al'], ['T', 'Yazı ekle'], ['H', 'Planı kaydır']]],
  ['Düzenleme', [['Ctrl Z', 'Geri al'], ['Ctrl Shift Z', 'Yinele'], ['Ctrl C, Ctrl V', 'Kopyala, yapıştır'], ['Ctrl D', 'Çoğalt'], ['Ctrl A', 'Tümünü seç'], ['R', '90° döndür'], ['F', 'Aynala / menteşe tarafı'], ['Delete', 'Sil'], ['Ok tuşları', '1 cm kaydır (Shift ile 10 cm)']]],
  ['Çizim ve görünüm', [['Sayı, Enter', 'Duvarı tam uzunlukta çiz'], ['Shift', 'Duvarı düz tut, art arda eşya ekle'], ['Alt', 'Yakalamayı geçici kapat'], ['Shift sürükle', 'Alan seçimi'], ['Boşluk sürükle', 'Planı kaydır'], ['0', 'Plana sığdır'], ['/ veya Ctrl K', 'Kütüphanede ara'], ['Esc', 'Aracı ya da seçimi bırak']]],
];
function ShortcutsDialog({ onClose }) {
  return (
    <Modal title="Klavye kısayolları" wide onClose={onClose}>
      <div className="keys">
        {KEYS.map(([title, rows]) => (
          <section key={title}><h3>{title}</h3><dl>{rows.map(([k, v]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{v}</dd></div>)}</dl></section>
        ))}
      </div>
    </Modal>
  );
}

Object.assign(UI, { IncomingDialog, ConfirmDialog, PromptDialog, MetrajDialog, ProjectsDialog, ShortcutsDialog });
})();
