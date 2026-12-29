// Oberfläche: Zustand, Werkzeuge, Blatt.
import { STYLES, loadFont, pulls, styleOf } from './text.js';
import { FORMS, formOf, thumb } from './shapes.js';
import { compose, COMPS } from './layout.js';
import { INKS, PAPERS, SETS, inkOf, inkTile, paperTile, paperOf, paint, drawStroke, toSVG, edited, mid, place, pathOf } from './paint.js';
import { PREVIEWS } from './previews.js';

const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pickOne = a => a[Math.floor(Math.random() * a.length)];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('khatt-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('khatt-' + k, JSON.stringify(v)); return true; } catch { return false; } } };
const BASE = { text: 'الصبر مفتاح الفرج', style: 'thuluth', form: 'tropfen', comp: 'auto', lines: 0, kash: .5, dense: .5, seed: 1, weight: 0, ink: 'schwarz', paper: 'weiss', orn: 'tomate', frame: 'line', fill: true, marks: true, custom: null, edits: {}, strokes: [], trace: false };
const PEN = { w: 34, a: 55, c: 'schwarz', sym: '0', tool: 'pen', ...store.get('pen', {}) };
const PHRASES = [['سلام', 'Frieden'], ['حب', 'Liebe'], ['نور', 'Licht'], ['الصبر مفتاح الفرج', 'Geduld ist der Schlüssel zur Erleichterung'], ['بِسْمِ اللَّهِ الرَّحْمٰنِ الرَّحِيمِ', 'Basmala'], ['الحمد لله', 'Lob sei Gott'], ['ما شاء الله', 'Wie Gott es wollte'], ['لا غالب إلا الله', 'Es gibt keinen Sieger außer Gott, Leitspruch der Alhambra'], ['أمي', 'Meine Mutter'], ['رمضان كريم', 'Gesegneter Ramadan'], ['العلم نور', 'Wissen ist Licht'], ['أهلا وسهلا', 'Herzlich willkommen']];
const TABS = [['text', 'Schrift'], ['form', 'Form'], ['farbe', 'Farbe'], ['move', 'Ordnen'], ['pen', 'Zeichnen'], ['album', 'Sammlung']];
const ICON = { undo: '<path d="M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3"/>', redo: '<path d="M16 5l5 5-5 5M21 10H10a6 6 0 0 0 0 12h3"/>' }, icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;

let st, sc = { pieces: [], deco: [], shape: '' }, tab = 'text', sel = null, past = [], next = [], lasso = null, live = null;
const cv = $('#cv'), cx = cv.getContext('2d'), panel = $('#panel');

// ---------- state ----------
const snap = () => JSON.stringify(st);
let last = '';
function commit() { const now = snap(); if (now === last) return; if (last) { past.push(last); if (past.length > 60) past.shift(); } next = []; last = now; store.set('state', st); bar(); }
function back(from, to) { if (!from.length) return; to.push(last); last = from.pop(); st = JSON.parse(last); sel = null; store.set('state', st); refresh(); bar(); view(); }
function bar() { $('#undo').disabled = !past.length; $('#redo').disabled = !next.length; }
const LAYOUT = new Set(['text', 'style', 'form', 'comp', 'lines', 'kash', 'dense', 'seed', 'marks', 'custom']);
/** change some settings; a new layout forgets moved words */
async function set(p, keep) { const re = Object.keys(p).some(k => LAYOUT.has(k) && p[k] !== st[k]); Object.assign(st, p); if (re && !p.edits) { st.edits = {}; sel = null; } if (re && st.trace && tab !== 'pen' && !('trace' in p)) st.trace = false; if (re || 'fill' in p) await refresh(); else draw(); if (!keep) commit(); }

let run = 0;
const hint = t => { $('#hint').textContent = t || ''; };
let toastT; const toast = t => { hint(t); clearTimeout(toastT); toastT = setTimeout(() => hint(''), 2600); };
async function refresh() {
  const me = ++run, wait = setTimeout(() => hint('Schrift wird geladen'), 250);
  try { await loadFont(st.style); } catch { clearTimeout(wait); if (me === run) toast('Diese Schrift ließ sich nicht laden. Bitte Verbindung prüfen.'); return; }
  clearTimeout(wait); if (me !== run) return; sc = compose(st); draw();
  if (!sc.pieces.length && !st.trace && !lasso) hint(st.form === 'eigen' && !st.custom ? 'Unter „Form“ die eigene Form zeichnen' : 'Hier fehlt noch ein arabisches Wort'); else hint('');
}

// ---------- sheet ----------
function size() { const r = cv.getBoundingClientRect(), n = Math.round(clamp(r.width * (devicePixelRatio || 1), 300, 1800)); if (n && cv.width !== n) { cv.width = cv.height = n; draw(); } }
let due = 0; const draw = () => { if (!due) due = requestAnimationFrame(() => { due = 0; now(); }); };
function now() {
  const k = cv.width / 1000; cx.setTransform(k, 0, 0, k, 0, 0); cx.clearRect(0, 0, 1000, 1000); if (!paperOf(st.paper).c && !paperOf(st.paper).e) { for (let i = 0; i < 25; i++) for (let j = 0; j < 25; j++) { cx.fillStyle = (i + j) % 2 ? '#dde2e4' : '#fff'; cx.fillRect(i * 40, j * 40, 40, 40); } }
  paint(cx, sc, st, { ghost: st.trace && tab === 'pen' }); if (live) drawStroke(cx, live);
  if (tab === 'pen' && PEN.guide) { cx.save(); cx.strokeStyle = '#0b8a8f'; cx.globalAlpha = .55; cx.lineWidth = 1.5; for (const y of [300, 500, 700]) { cx.beginPath(); cx.moveTo(40, y); cx.lineTo(960, y); cx.stroke(); } cx.setLineDash([8, 8]); cx.beginPath(); cx.moveTo(500, 40); cx.lineTo(500, 960); cx.stroke(); cx.restore(); }
  if (lasso) { cx.save(); cx.fillStyle = '#ffffffd9'; cx.fillRect(0, 0, 1000, 1000); if (lasso.length > 1) { cx.beginPath(); lasso.forEach((p, i) => cx[i ? 'lineTo' : 'moveTo'](...p)); cx.fillStyle = '#0b6d7533'; cx.strokeStyle = '#d8351f'; cx.lineWidth = 7; cx.lineJoin = 'round'; cx.fill(); cx.stroke(); } cx.restore(); }
  if (tab === 'move' && sel) { const b = frame(); if (b) { cx.save(); cx.lineWidth = 9; cx.strokeStyle = '#fff'; for (let i = 0; i < 2; i++) { cx.beginPath(); b.c.forEach((p, j) => cx[j ? 'lineTo' : 'moveTo'](...p)); cx.closePath(); cx.stroke(); cx.lineWidth = 4; cx.strokeStyle = '#d8351f'; } cx.fillStyle = '#d8351f'; cx.strokeStyle = '#fff'; cx.lineWidth = 5; cx.beginPath(); cx.arc(...b.c[2], 22, 0, 7); cx.fill(); cx.stroke(); cx.restore(); } }
}
const find = id => edited(sc, st).find(x => x.id === id);
function frame() { const f = find(sel); if (!f) return null; const { p, e } = f, [x, y] = mid(p), s = e?.s || 1, a = (e?.r || 0) * Math.PI / 180, w = (p.x1 - p.x0) / 2 + 8 / s, h = (p.y1 - p.y0) / 2 + 8 / s, X = x + (e?.dx || 0), Y = y + (e?.dy || 0); return { X, Y, c: [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => [X + (u * Math.cos(a) - v * Math.sin(a)) * s, Y + (u * Math.sin(a) + v * Math.cos(a)) * s]) }; }
const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1000, (e.clientY - r.top) / r.height * 1000]; };
function hit(x, y) {
  const c = document.createElement('canvas').getContext('2d'); let best, bd = 1e9;
  for (const { p, e, id } of edited(sc, st).reverse()) { c.setTransform(1, 0, 0, 1, 0, 0); place(c, p, e); const q = pathOf(p.d); c.lineWidth = 34 / (e?.s || 1); if (c.isPointInPath(q, x, y)) return id; const [mx, my] = mid(p), d = Math.hypot(mx + (e?.dx || 0) - x, my + (e?.dy || 0) - y); if (d < bd && c.isPointInStroke(q, x, y)) { bd = d; best = id; } }
  return best || null;
}
const edit = (id, p) => { st.edits = { ...st.edits, [id]: { ...st.edits[id], ...p } }; draw(); };

const ptr = new Map(); let act = null;
cv.addEventListener('pointerdown', e => {
  const p = at(e); if (e.button) return; if (lasso) { cv.setPointerCapture(e.pointerId); lasso = [p]; act = { k: 'lasso' }; e.preventDefault(); return draw(); }
  if (tab !== 'move' && tab !== 'pen') return; e.preventDefault(); cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, p);
  if (tab === 'pen') { if (ptr.size > 1) { live = null; act = null; return draw(); } if (PEN.tool === 'rub') { act = { k: 'rub' }; return rub(p); } live = { p: [[...p.map(v => +v.toFixed(1))]], w: PEN.w, a: PEN.a, c: PEN.c, sym: PEN.sym }; act = { k: 'pen', s: p, pen: e.pointerType === 'pen' }; return draw(); }
  if (ptr.size === 2 && sel) { const [a, b] = [...ptr.values()], q = st.edits[sel] || {}; act = { k: 'two', d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]), s: q.s || 1, r: q.r || 0, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], dx: q.dx || 0, dy: q.dy || 0 }; return; }
  const f = sel && frame(); if (f && Math.hypot(f.c[2][0] - p[0], f.c[2][1] - p[1]) < 46) { const q = st.edits[sel] || {}; act = { k: 'turn', X: f.X, Y: f.Y, d: Math.hypot(p[0] - f.X, p[1] - f.Y), a: Math.atan2(p[1] - f.Y, p[0] - f.X), s: q.s || 1, r: q.r || 0 }; return; }
  const was = sel; sel = hit(...p); if (sel) { const q = st.edits[sel] || {}; act = { k: 'drag', p, dx: q.dx || 0, dy: q.dy || 0 }; } if (was !== sel) view(); draw();
});
cv.addEventListener('pointermove', e => {
  if (!act) return; const p = at(e); if (ptr.has(e.pointerId)) ptr.set(e.pointerId, p);
  if (act.k === 'lasso') { const q = lasso[lasso.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 7) { lasso.push(p.map(v => clamp(v, 25, 975))); draw(); } }
  else if (act.k === 'rub') rub(p);
  else if (act.k === 'pen' && live) { for (const m of e.getCoalescedEvents?.() || [e]) { const q = at(m), s = act.s; s[0] += (q[0] - s[0]) * .5; s[1] += (q[1] - s[1]) * .5; const l = live.p[live.p.length - 1]; if (Math.hypot(s[0] - l[0], s[1] - l[1]) > 2.5) live.p.push([+s[0].toFixed(1), +s[1].toFixed(1), ...(act.pen ? [+(.45 + m.pressure).toFixed(2)] : [])]); } draw(); }
  else if (act.k === 'drag') edit(sel, { dx: act.dx + p[0] - act.p[0], dy: act.dy + p[1] - act.p[1] });
  else if (act.k === 'turn') edit(sel, { s: clamp(act.s * Math.hypot(p[0] - act.X, p[1] - act.Y) / act.d, .15, 8), r: act.r + (Math.atan2(p[1] - act.Y, p[0] - act.X) - act.a) * 180 / Math.PI });
  else if (act.k === 'two' && ptr.size === 2) { const [a, b] = [...ptr.values()]; edit(sel, { s: clamp(act.s * Math.hypot(a[0] - b[0], a[1] - b[1]) / act.d, .15, 8), r: act.r + (Math.atan2(b[1] - a[1], b[0] - a[0]) - act.a) * 180 / Math.PI, dx: act.dx + (a[0] + b[0]) / 2 - act.m[0], dy: act.dy + (a[1] + b[1]) / 2 - act.m[1] }); }
});
const lift = e => {
  ptr.delete(e.pointerId); if (!act) return; const k = act.k; act = null;
  if (k === 'lasso') { if (lasso.length < 12) { lasso = []; return toast('Die Form bitte in einem Zug umfahren'); } const xs = lasso.map(p => p[0]), ys = lasso.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, s = 900 / Math.max(w, h); const L = lasso, n = L.length, even = L.map((p, i) => [0, 1].map(j => (L[(i + n - 1) % n][j] + 2 * p[j] + L[(i + 1) % n][j]) / 4)), c = even.map(([x, y]) => [+(500 + (x - x0 - w / 2) * s).toFixed(1), +(500 + (y - y0 - h / 2) * s).toFixed(1)]); lasso = null; hint(''); set({ custom: c, form: 'eigen' }).then(view); return; }
  if (k === 'pen' && live) { if (e.type === 'pointerup') { live.p = live.p.map((q, i, a) => i && i < a.length - 1 ? [+((a[i - 1][0] + 2 * q[0] + a[i + 1][0]) / 4).toFixed(1), +((a[i - 1][1] + 2 * q[1] + a[i + 1][1]) / 4).toFixed(1), ...q.slice(2)] : q); st.strokes = [...st.strokes, live]; hint(''); } live = null; draw(); }
  commit(); if (tab === 'move' || k === 'pen' || k === 'rub') sync();
};
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
cv.addEventListener('wheel', e => { if (tab !== 'move' || !sel) return; e.preventDefault(); edit(sel, { s: clamp((st.edits[sel]?.s || 1) * Math.exp(-e.deltaY / 600), .15, 8) }); clearTimeout(cv.t); cv.t = setTimeout(() => { commit(); sync(); }, 300); }, { passive: false });
function rub([x, y]) { const n = st.strokes.filter(s => { const near = (u, v) => s.p.some(q => Math.hypot(q[0] - u, q[1] - v) < s.w * .5 + 10); if (near(x, y)) return false; if (s.sym && s.sym !== '0') { const k = parseInt(s.sym) || 1, m = /m/.test(s.sym); for (let i = 0; i < k; i++) { const a = -2 * Math.PI * i / k, u = (x - 500) * Math.cos(a) - (y - 500) * Math.sin(a), v = (x - 500) * Math.sin(a) + (y - 500) * Math.cos(a); if (near(500 + u, 500 + v) || m && near(500 - u, 500 + v)) return false; } } return true; }); if (n.length !== st.strokes.length) { st.strokes = n; draw(); } }

// ---------- panels ----------
const btn = (cls, k, v, label, on, extra = '') => `<button class="${cls}" data-k="${k}" data-v="${esc(v)}" aria-pressed="${!!on}" ${extra}>${label}</button>`;
const slide = (id, name, min, max, step, val, show) => `<label class="sl"><span>${name}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><output>${show(val)}</output></label>`;
const pct = v => Math.round(v * 100) + ' %', check = (id, name, on) => `<label class="ck"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span>${name}</span></label>`;
const swatches = (k, list, now, tile) => `<div class="row">${list.map(i => btn('sw', k, i.id, '', i.id === now, `title="${i.name}" aria-label="${i.name}" style="background:${esc(tile(i))}"`)).join('')}</div>`;
let sets;
const VIEWS = {
  text: () => `<div><label for="txt"><h2>Text auf Arabisch</h2></label><textarea id="txt" lang="ar" dir="rtl" rows="1" maxlength="400" autocomplete="off" autocapitalize="off" spellcheck="false">${esc(st.text)}</textarea></div>
    <div class="swipe" aria-label="Vorschläge">${PHRASES.map(([a, d]) => `<button class="chip" lang="ar" data-k="text" data-v="${esc(a)}" title="${esc(d)}" aria-label="${esc(d)}">${a}</button>`).join('')}</div>
    <div><h2>Schriftart</h2><div class="grid">${STYLES.map(s => btn('card', 'style', s.id, `<svg viewBox="${PREVIEWS[s.id].v}" aria-hidden="true"><path stroke="currentColor" stroke-width="${PREVIEWS[s.id].b}" d="${PREVIEWS[s.id].d}"/></svg>${s.name}`, s.id === st.style, `title="${esc(s.note)}"`)).join('')}</div><p class="note" style="margin-top:8px">${styleOf(st.style).note}.</p></div>
    <div>${slide('kash', 'Dehnung', 0, 1, .05, st.kash, pct)}${slide('weight', 'Strichstärke', 0, 1, .05, st.weight, pct)}${check('marks', 'Vokalzeichen zeigen', st.marks)}</div>
    ${pulls2() ? '' : '<p class="note">Diese Schrift kennt keine gedehnten Buchstaben.</p>'}`,
  form: () => `${[...new Set(FORMS.map(f => f.g))].map(g => `<div><h2>${g}</h2><div class="grid forms">${FORMS.filter(f => f.g === g).map(f => btn('card', 'form', f.id, `<svg viewBox="0 0 1000 1000" aria-hidden="true"><path d="${thumb(f, st.custom)}"/></svg>${f.name}`, f.id === st.form)).join('')}</div></div>`).join('')}
    <div class="row"><button class="chip" data-do="lasso">${st.custom ? 'Eigene Form neu zeichnen' : 'Eigene Form zeichnen'}</button></div>
    ${isArea() ? `<div><h2>Füllung</h2><div class="row">${COMPS.map(([id, n]) => btn('chip', 'comp', id, n, id === st.comp)).join('')}</div></div>` : ''}
    <div>${slide('lines', 'Zeilen', 0, 10, 1, st.lines, v => +v ? v : 'frei')}${slide('dense', 'Dichte', 0, 1, .05, st.dense, pct)}${check('fill', 'Lücken verzieren', st.fill)}</div>`,
  farbe: () => { sets ||= SETS.map(([p, i, o], n) => `<button data-set="${n}" aria-label="${esc(`${paperOf(p).name}, ${inkOf(i).name}, ${inkOf(o).name}`)}" style="background:${esc(paperTile(paperOf(p), 64))}"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 10C10 34 30 34 36 8C34 40 6 42 4 10Z" fill="${inkOf(i).c}"/><path d="M20 4l5 6-5 6-5-6z" fill="${inkOf(o).c}"/></svg></button>`).join(''); return `<div><h2>Passende Farben</h2><div class="grid sets">${sets}</div></div>
    <div><h2>Tinte</h2>${swatches('ink', INKS, st.ink, inkTile)}</div><div><h2>Verzierung</h2>${swatches('orn', INKS, st.orn, inkTile)}</div><div><h2>Papier</h2>${swatches('paper', PAPERS, st.paper, paperTile)}</div>
    <div><h2>Umriss der Form</h2><div class="row">${[['none', 'Ohne'], ['line', 'Linie'], ['solid', 'Ausgefüllt']].map(([id, n]) => btn('chip', 'frame', id, n, id === st.frame)).join('')}</div>${sc.shape ? '' : '<p class="note" style="margin-top:8px">Diese Anordnung hat keinen Umriss.</p>'}</div>`; },
  move: () => { const e = sel && (st.edits[sel] || {}); return sel ? `<p class="note">Ziehen verschiebt. Mit zwei Fingern oder am roten Punkt drehen und vergrößern.</p><div>${slide('es', 'Größe', .2, 4, .05, clamp(e.s || 1, .2, 4), v => Math.round(v * 100) + ' %')}${slide('er', 'Drehung', -180, 180, 1, ((((e.r || 0) + 180) % 360) + 360) % 360 - 180, v => Math.round(v) + '°')}</div>
    <div><h2>Farbe dieses Worts</h2>${swatches('ec', INKS, e.c || st.ink, inkTile)}</div><div class="row"><button class="chip" data-do="dup">Verdoppeln</button><button class="chip" data-do="hide">Entfernen</button><button class="chip" data-do="one">Zurücksetzen</button></div>`
    : `<p>Ein Wort auf dem Blatt antippen, dann lässt es sich verschieben, drehen, vergrößern und einzeln färben.</p><div class="row"><button class="chip" data-do="all" ${Object.keys(st.edits).length ? '' : 'disabled'}>Alles zurück an seinen Platz</button></div>`; },
  pen: () => `<div class="row">${[['pen', 'Rohrfeder'], ['rub', 'Strich löschen']].map(([id, n]) => btn('chip', 'tool', id, n, PEN.tool === id)).join('')}<button class="chip" data-do="wipe" ${st.strokes.length ? '' : 'disabled'}>Alles löschen</button></div>
    <p class="note">Ziehen schreibt, kurz tippen setzt einen Punkt (Nuqta).</p>
    <div>${slide('pw', 'Federbreite', 6, 90, 1, PEN.w, v => v)}${slide('pa', 'Federwinkel', 0, 90, 1, PEN.a, v => v + '°')}</div><div><h2>Tinte</h2>${swatches('pc', INKS, PEN.c, inkTile)}</div>
    <div><h2>Symmetrie</h2><div class="row">${[['0', 'Ohne'], ['m', 'Spiegel'], ['4m', '4-fach'], ['6m', '6-fach'], ['8m', '8-fach'], ['8', '8-fach gedreht'], ['12m', '12-fach']].map(([id, n]) => btn('chip', 'sym', id, n, PEN.sym === id)).join('')}</div></div>
    <div>${check('trace', 'Text nur blass zum Nachziehen zeigen', st.trace)}${check('guide', 'Hilfslinien', PEN.guide)}</div>`,
  album: () => { const a = store.get('album', []); return a.length ? `<div class="grid shots">${a.map(x => `<div class="shot"><button data-open="${x.id}" aria-label="Öffnen"><img src="${esc(x.t)}" alt=""></button><button class="x" data-del="${x.id}" aria-label="Löschen"><span>×</span></button></div>`).join('')}</div><p class="note">Die Sammlung liegt nur auf diesem Gerät.</p>` : '<p>Noch leer. „Merken“ legt das aktuelle Blatt hier ab, damit es später weiterbearbeitet werden kann.</p>'; },
};
const pulls2 = () => { try { return pulls(st.style); } catch { return true; } }, isArea = () => !['free', 'ring', 'rosette', 'tughra', 'block'].includes(formOf(st.form).fit);
function view() { $('nav').querySelectorAll('button').forEach(b => { const on = b.dataset.tab === tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }); document.body.classList.toggle('big-sheet', !!lasso || tab === 'move' || tab === 'pen'); cv.className = lasso ? 'pen' : tab === 'move' ? 'move' : tab === 'pen' ? 'pen' : ''; const top = panel.dataset.tab === tab ? panel.scrollTop : 0, sw = [...panel.querySelectorAll('.swipe')].map(e => e.scrollLeft), f = document.activeElement?.closest?.('#panel') ? document.activeElement : null, key = f && (f.id ? '#' + f.id : f.dataset.k ? `[data-k="${f.dataset.k}"][data-v="${CSS.escape(f.dataset.v)}"]` : ''); panel.innerHTML = VIEWS[tab](); panel.dataset.tab = tab; panel.scrollTop = top; panel.querySelectorAll('.swipe').forEach((e, i) => { e.scrollLeft = sw[i] || 0; }); if (key) panel.querySelector(key)?.focus({ preventScroll: true }); }
const sync = () => view();
$('nav').innerHTML = TABS.map(([id, n]) => `<button role="tab" data-tab="${id}">${n}</button>`).join('');
function go(t) { tab = t; if (lasso) { lasso = null; hint(''); } if (t !== 'move') sel = null; view(); draw(); if (t === 'pen' && !st.strokes.length) toast('Mit Finger, Stift oder Maus auf das Blatt schreiben'); }
$('nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { go(b.dataset.tab); b.scrollIntoView({ block: 'nearest', inline: 'center' }); } });
$('nav').addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const i = TABS.findIndex(t => t[0] === tab); go(TABS[(i + d + TABS.length) % TABS.length][0]); $('nav [aria-selected=true]').focus(); });

let typing;
panel.addEventListener('input', e => {
  const t = e.target, v = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value, o = t.closest('.sl')?.querySelector('output');
  if (o) o.textContent = t.id === 'er' || t.id === 'pa' ? Math.round(v) + '°' : t.id === 'pw' ? v : t.id === 'lines' ? v || 'frei' : pct(v);
  if (t.id === 'txt') { clearTimeout(typing); typing = setTimeout(() => set({ text: v }), 220); } else if (t.id === 'es') edit(sel, { s: v }); else if (t.id === 'er') edit(sel, { r: v });
  else if (t.id === 'pw' || t.id === 'pa' || t.id === 'guide') { PEN[{ pw: 'w', pa: 'a', guide: 'guide' }[t.id]] = v; store.set('pen', PEN); if (t.id === 'pw' || t.id === 'pa') { live = { p: [[380, 500], [420, 470], [480, 480], [540, 520], [600, 520], [640, 480]], w: PEN.w, a: PEN.a, c: PEN.c, sym: '0' }; clearTimeout(cv.p); cv.p = setTimeout(() => { live = null; draw(); }, 700); } draw(); }
  else if (t.type === 'range' && LAYOUT.has(t.id)) { clearTimeout(typing); typing = setTimeout(() => set({ [t.id]: v }, true), 60); } else set({ [t.id]: v }, t.type === 'range');
});
panel.addEventListener('change', e => { if (e.target.type === 'range') setTimeout(commit, 90); });
panel.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const { k, v } = b.dataset, d = b.dataset.do;
  if (k === 'text') { await set({ text: v }); view(); } else if (k === 'tool' || k === 'sym' || k === 'pc') { PEN[{ tool: 'tool', sym: 'sym', pc: 'c' }[k]] = v; store.set('pen', PEN); view(); } else if (k === 'ec') { edit(sel, { c: v }); commit(); view(); }
  else if (k === 'form' && v === 'eigen' && !st.custom || d === 'lasso') { lasso = []; hint('Die Form in einem Zug umfahren'); view(); draw(); $('#sheet').scrollIntoView({ block: 'nearest' }); }
  else if (k === 'form') { await set({ form: v, comp: 'auto', lines: 0 }); view(); } else if (k) { await set({ [k]: v }); view(); }
  else if (b.dataset.set) { const [p, i, o] = SETS[b.dataset.set]; set({ paper: p, ink: i, orn: o }); PEN.c = i; view(); }
  else if (d === 'dup') { const f = find(sel), id = 'd' + Date.now().toString(36), o = st.edits[sel] || {}; edit(id, { ...o, src: o.src ?? f.p.id, dx: (o.dx || 0) + 40, dy: (o.dy || 0) + 40 }); sel = id; commit(); view(); }
  else if (d === 'hide') { edit(sel, { hide: true }); sel = null; commit(); view(); draw(); } else if (d === 'one') { const x = { ...st.edits }, src = x[sel]?.src; delete x[sel]; st.edits = x; if (src !== undefined) sel = null; commit(); view(); draw(); }
  else if (d === 'all') { st.edits = {}; commit(); view(); draw(); } else if (d === 'wipe') { st.strokes = []; commit(); view(); draw(); }
  else if (b.dataset.open) { const x = store.get('album', []).find(a => a.id === b.dataset.open); if (x) { st = { ...BASE, ...x.s }; await refresh(); commit(); toast('Geöffnet'); } } else if (b.dataset.del) { const a = store.get('album', []), i = a.findIndex(q => q.id === b.dataset.del); if (i < 0) return; if (b.dataset.sure) { a.splice(i, 1); store.set('album', a); view(); } else { b.dataset.sure = 1; b.innerHTML = '<span style="width:auto;border-radius:13px;padding:0 8px;font-size:13px">Löschen?</span>'; b.style.width = 'auto'; setTimeout(() => { if (b.isConnected) view(); }, 2500); } }
});

// ---------- chance ----------
const GOOD = { rows: ['kreis', 'tropfen', 'herz', 'blatt', 'flamme', 'tulpe', 'zypresse', 'birne', 'apfel', 'kuppel', 'mihrab', 'laterne', 'vase', 'khatim', 'bluete', 'raute'], mirror: ['kreis', 'tropfen', 'herz', 'tulpe', 'vase', 'falter', 'kuppel', 'laterne', 'bluete', 'apfel'], pack: ['herz', 'kreis', 'mond', 'boteh', 'vogel', 'fisch', 'falter', 'katze', 'kanne', 'schiff', 'stern', 'tropfen', 'blatt', 'apfel'], line: ['kreis', 'herz', 'tropfen', 'blatt', 'khatim', 'bluete', 'boteh', 'fisch'], auto: ['zeile', 'ring', 'rosette', 'tughra', 'siegel', 'mond', 'welle', 'siegel'] };
let lastForm = '';
$('#dice').addEventListener('click', async () => {
  let comp, form; do { comp = pickOne(['rows', 'rows', 'rows', 'mirror', 'pack', 'pack', 'line', 'auto', 'auto', 'auto']); form = pickOne(GOOD[comp]); } while (form === lastForm); lastForm = form; const [paper, ink, orn] = pickOne(SETS), area = !['auto'].includes(comp);
  let style = pickOne(STYLES).id; if (form === 'siegel' && Math.random() < .7) style = 'quadrat'; if (form === 'tughra') style = pickOne(['thuluth', 'naskh', 'ruqaa', 'nastaliq']);
  if (tab === 'pen' || tab === 'move') go('form'); await set({ style, form, comp: area ? comp : 'auto', lines: 0, kash: .3 + Math.random() * .5, dense: .45 + Math.random() * .45, seed: 1 + Math.floor(Math.random() * 1e5), paper, ink, orn, fill: Math.random() < .8, frame: area && Math.random() < .3 ? pickOne(['line', 'solid']) : 'none', trace: false }); view(); toast(`${styleOf(style).name}, ${formOf(form).name}`);
});
$('#vary').addEventListener('click', async () => { const key = () => sc.pieces.map(p => p.d.length + ':' + p.x0.toFixed(0) + ':' + p.y0.toFixed(0)).join(), was = key(); let seed = st.seed; for (let i = 0; i < 6; i++) { seed = 1 + Math.floor(Math.random() * 1e5); await set({ seed }, true); if (key() !== was) break; } if (key() === was) await set({ kash: +(.1 + Math.random() * .85).toFixed(2) }, true); commit(); view(); });

// ---------- keep and save ----------
$('#undo').innerHTML = icon('undo'); $('#redo').innerHTML = icon('redo'); $('#undo').addEventListener('click', () => back(past, next)); $('#redo').addEventListener('click', () => back(next, past));
addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || e.target.matches?.('textarea')) return; e.preventDefault(); e.shiftKey ? back(next, past) : back(past, next); });
function shot(n, bare) { const c = Object.assign(document.createElement('canvas'), { width: n, height: n }), x = c.getContext('2d'); x.scale(n / 1000, n / 1000); paint(x, sc, st, { bare }); return c; }
$('#keep').addEventListener('click', () => { const t = document.createElement('canvas'); t.width = t.height = 260; const x = t.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 260, 260); x.drawImage(shot(520), 0, 0, 260, 260); const a = store.get('album', []); a.unshift({ id: Date.now().toString(36), s: st, t: t.toDataURL('image/jpeg', .82) }); toast(store.set('album', a) ? 'In der Sammlung abgelegt' : 'Der Speicher ist voll. Bitte ältere Blätter löschen.'); if (tab === 'album') view(); });
const dlg = $('#dlg'); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
let dl; const host = () => dl ||= (window.claude?.use ? Promise.race([window.claude.use('downloads').catch(() => null), new Promise(r => setTimeout(r, 8000, null))]) : Promise.resolve(null)); host();
const blob = c => new Promise(r => c.toBlob(r, 'image/png')), fname = x => `khatt-${st.form}-${st.style}.${x}`;
async function give(data, name) {
  const d = await host(); if (d) { try { await d.save({ filename: name, data }); dlg.close(); toast('Gespeichert'); } catch (e) { if (e?.code !== 'declined') $('#dmsg').textContent = 'Das Speichern ging nicht. Das Bild oben lässt sich gedrückt halten oder mit rechts anklicken und sichern.'; } return; }
  const f = new File([data], name, { type: data.type }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); dlg.close(); } catch (e) { if (e.name !== 'AbortError') link(data, name); } return; } link(data, name);
}
function link(data, name) { const u = URL.createObjectURL(data), a = Object.assign(document.createElement('a'), { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3e4); dlg.close(); toast('Gespeichert'); }
$('#save').addEventListener('click', () => {
  dlg.innerHTML = `<h2>Bild speichern</h2><img alt="Vorschau"><button class="big" data-s="png">Als Bild (PNG, 3000 × 3000)</button><button class="big alt" data-s="clear">Ohne Papier (PNG, durchsichtig)</button><button class="big alt" data-s="svg">Für Druck und Plotter (SVG)</button><p class="note" id="dmsg" role="status"></p><button class="chip" data-s="">Schließen</button>`;
  dlg.querySelector('img').src = shot(1200).toDataURL('image/png'); dlg.showModal();
  dlg.onclick = async e => { const b = e.target.closest('[data-s]'); if (!b) return; const s = b.dataset.s; if (!s) return dlg.close(); $('#dmsg').textContent = 'Einen Moment'; if (s === 'svg') await give(new Blob([toSVG(sc, st)], { type: 'image/svg+xml' }), fname('svg')); else await give(await blob(shot(3000, s === 'clear')), fname('png')); if ($('#dmsg')?.textContent === 'Einen Moment') $('#dmsg').textContent = ''; };
});

// ---------- start ----------
async function start(d) { st = { ...BASE, ...(d?.st || store.get('state', {})) }; if (d?.tab) tab = d.tab; new ResizeObserver(size).observe(cv); size(); view(); last = snap(); bar(); await refresh(); }
window.khatt = { set, toSVG: () => toSVG(sc, st), get st() { return st; } };
window.claude?.hot?.snapshot?.(() => ({ st, tab })); if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? {});
if ('serviceWorker' in navigator && /^(https:|http:\/\/localhost)/.test(location.href) && !window.claude) navigator.serviceWorker.register('sw.js').catch(() => {});
