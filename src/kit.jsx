/* Mikro Plan · ortak arayüz parçaları */
(function () {
'use strict';
const { useState, useEffect, useRef } = React;
const MP = window.MP, G = MP.geo, UI = MP.ui;
const { Icon, f1 } = UI;

function useMedia(q) {
  const [m, setM] = useState(() => (window.matchMedia ? matchMedia(q).matches : false));
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = matchMedia(q), h = () => setM(mq.matches);
    h();
    if (mq.addEventListener) mq.addEventListener('change', h); else mq.addListener(h);
    return () => { if (mq.removeEventListener) mq.removeEventListener('change', h); else mq.removeListener(h); };
  }, [q]);
  return m;
}

/* geri al / yinele destekli proje durumu */
function useStore(init) {
  const S = useRef(null);
  const apiRef = useRef(null);
  const [, force] = useState(0);
  if (!S.current) S.current = { p: init(), past: [], future: [], key: null, t: 0, gesture: null };
  if (!apiRef.current) {
    const st = S.current;
    const bump = () => force((n) => n + 1);
    apiRef.current = {
      get p() { return st.p; },
      get canUndo() { return st.past.length > 0; },
      get canRedo() { return st.future.length > 0; },
      /* kayıtlı değişiklik; aynı anahtarla hızlı ardışık düzenlemeler tek adımda birleşir */
      set(next, key) {
        const n = typeof next === 'function' ? next(st.p) : next;
        if (n === st.p) return;
        const now = Date.now();
        if (!(key && key === st.key && now - st.t < 900)) { st.past = [...st.past.slice(-79), st.p]; st.future = []; }
        st.key = key || null; st.t = now; st.p = n; st.gesture = null; bump();
      },
      /* geçmişe yazmadan değiştir (sürükleme sırasında) */
      live(next) { const n = typeof next === 'function' ? next(st.p) : next; if (n !== st.p) { st.p = n; bump(); } },
      mark() { st.gesture = st.p; },
      end() {
        if (st.gesture && st.gesture !== st.p) { st.past = [...st.past.slice(-79), st.gesture]; st.future = []; st.key = null; bump(); }
        st.gesture = null;
      },
      undo() { if (!st.past.length) return; st.future = [st.p, ...st.future]; st.p = st.past[st.past.length - 1]; st.past = st.past.slice(0, -1); st.key = null; st.gesture = null; bump(); },
      redo() { if (!st.future.length) return; st.past = [...st.past, st.p]; st.p = st.future[0]; st.future = st.future.slice(1); st.key = null; st.gesture = null; bump(); },
    };
  }
  return apiRef.current;
}

function NumField({ label, value, onChange, min = -100000, max = 100000, step = 5, unit = 'cm', disabled }) {
  const [draft, setDraft] = useState(null);
  const parse = (s) => { const v = parseFloat(String(s).replace(',', '.')); return Number.isFinite(v) ? v : null; };
  const commit = (raw) => {
    const v = parse(raw);
    setDraft(null);
    if (v === null) return;
    const next = Math.round(G.clamp(v, min, max) * 10) / 10;
    if (Math.abs(next - value) > 0.049) onChange(next);
  };
  return (
    <label className={'field' + (disabled ? ' off' : '')}>
      <span className="field-l">{label}</span>
      <span className="field-i">
        <input inputMode="decimal" disabled={disabled} value={draft !== null ? draft : f1(value)}
          onFocus={(e) => { setDraft(f1(value)); const el = e.target; requestAnimationFrame(() => el.select()); }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => { if (draft !== null) commit(draft); }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur();
            else if (e.key === 'Escape') { setDraft(null); const el = e.currentTarget; requestAnimationFrame(() => el.blur()); }
            else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              const base = draft !== null && parse(draft) !== null ? parse(draft) : value;
              const v = G.clamp(Math.round((base + (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 5 : 1)) * 10) / 10, min, max);
              setDraft(f1(v)); onChange(v);
            }
          }} />
        {unit && <em aria-hidden="true">{unit}</em>}
      </span>
    </label>
  );
}
function Seg({ value, onChange, options, label }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.v} role="radio" aria-checked={value === o.v} className={value === o.v ? 'on' : ''} onClick={() => onChange(o.v)} title={o.t || o.l}>
          {o.i && <Icon n={o.i} size={16} />}<span>{o.l}</span>
        </button>
      ))}
    </div>
  );
}
function Presets({ values, value, onPick, label, suffix = '' }) {
  return (
    <div className="presets" role="group" aria-label={label}>
      {values.map((v) => <button key={v} className={'chip' + (Math.abs(v - value) < 0.05 ? ' on' : '')} aria-pressed={Math.abs(v - value) < 0.05} onClick={() => onPick(v)}>{v}{suffix}</button>)}
    </div>
  );
}
function Switch({ checked, onChange, label, icon, hint }) {
  return (
    <button className="row-switch" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
      <span className="rs-l">{icon && <Icon n={icon} size={18} />}<span>{label}{hint && <small>{hint}</small>}</span></span>
      <span className={'switch' + (checked ? ' on' : '')} aria-hidden="true"><i /></span>
    </button>
  );
}
function Sec({ title, right, children, className }) {
  return (<section className={'sec' + (className ? ' ' + className : '')}>{title && <div className="sec-h"><h3>{title}</h3>{right}</div>}{children}</section>);
}
function Menu({ label, icon, children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const c = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const k = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } };
    document.addEventListener('pointerdown', c, true); document.addEventListener('keydown', k, true);
    return () => { document.removeEventListener('pointerdown', c, true); document.removeEventListener('keydown', k, true); };
  }, [open]);
  return (
    <div className="menu" ref={ref}>
      <button className="btn menu-btn" aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen(!open)}>
        <Icon n={icon} size={18} /><span className="hide-m">{label}</span><Icon n="chevron" size={14} />
      </button>
      {open && <div className="menu-pop right" role="menu" onClick={() => setOpen(false)}>{children}</div>}
    </div>
  );
}
const MenuItem = ({ icon, label, sub, onClick, disabled }) => (
  <button role="menuitem" className="menu-item" onClick={onClick} disabled={disabled}>
    <Icon n={icon} size={18} /><span>{label}{sub && <small>{sub}</small>}</span>
  </button>
);

/* kalıcı pencere: Esc ve arka plana tıklama kapatır, odak içeride kalır */
function Modal({ title, onClose, children, footer, wide, className }) {
  const box = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const prev = document.activeElement;
    const el = box.current;
    const first = el.querySelector('[data-autofocus]') || el;
    first.focus({ preventScroll: true });
    const key = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close.current(); return; }
      if (e.key !== 'Tab') return;
      const list = [...el.querySelectorAll('button:not(:disabled), input, select, [tabindex="0"]')];
      if (!list.length) return;
      const a = list[0], z = list[list.length - 1];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === el)) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('keydown', key, true); if (prev && prev.focus && document.contains(prev)) prev.focus({ preventScroll: true }); };
  }, []);
  return (
    <div className="modal-wrap" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={'modal' + (wide ? ' wide' : '') + (className ? ' ' + className : '')} role="dialog" aria-modal="true" aria-label={title} ref={box} tabIndex={-1}>
        <div className="modal-h"><h2>{title}</h2><button className="ibtn" onClick={onClose} aria-label="Pencereyi kapat"><Icon n="x" size={18} /></button></div>
        <div className="modal-b">{children}</div>
        {footer && <div className="modal-f">{footer}</div>}
      </div>
    </div>
  );
}

/* hazır grubun (şablon) küçük plan önizlemesi */
const GroupPreview = React.memo(function GroupPreview({ group, height = 74 }) {
  const b = MP.model.bounds(group);
  if (!b) return null;
  const pad = Math.max(b.w, b.h) * 0.05 + 10;
  const u = Math.max(b.w / 120, b.h / height, 1);
  return (
    <svg className="gprev" width="100%" height={height} viewBox={`${b.x0 - pad} ${b.y0 - pad} ${b.w + 2 * pad} ${b.h + 2 * pad}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <PreviewBody group={group} u={u} />
    </svg>
  );
});
function PreviewBody({ group, u }) {
  const joined = G.joinEdges(G.buildGraph(group.walls));
  const wm = new Map(group.walls.map((w) => [w.id, w]));
  return (
    <g>
      {G.findRooms(G.buildGraph(group.walls)).map((r, i) => <path key={i} d={UI.pathOf(r.pts)} fill="var(--floor)" />)}
      {group.items.map((o) => <g key={o.id} transform={`translate(${o.x + o.w / 2} ${o.y + o.h / 2}) rotate(${o.rot})`}><UI.PlanSymbol kind={o.kind} w={o.w} h={o.h} z={o.z} u={u * 0.55} color={o.color} flip={o.flip} /></g>)}
      <path d={joined.map((e) => UI.pathOf(e.poly)).join('')} fill="var(--wall)" />
      {group.openings.map((o) => (wm.get(o.wall) ? <UI.Opening key={o.id} o={o} wall={wm.get(o.wall)} u={u * 0.55} /> : null))}
    </g>
  );
}

Object.assign(UI, { useMedia, useStore, NumField, Seg, Presets, Switch, Sec, Menu, MenuItem, Modal, GroupPreview });
})();
