// Fills the letters with colour while they are recited, and keeps the place in view.
// data/wt/<reciter>.json.gz = {surah: [[start,end, start,end, …] per verse]}, one pair per word, ms from the start of the verse.
// data/wt/letters.json.gz   = {reciter: {"2:1": [start,end, …]}}, the single letters of "Alif Lam Mim".
import { json } from './core.js';

export const EXACT = ['husary', 'husary-l', 'minshawi', 'minshawi-m', 'basit', 'basit-m', 'sudais', 'afasy', 'shatri', 'rifai', 'tablawi', 'shuraim', 'luhaidan'];
export const wordFile = id => `data/wt/${id}.json`;
export const letterFile = 'data/wt/letters.json';
const LETTER = /[\u0621-\u064A\u0671-\u06D3]/;
/** surahs that open with single letters (42 has them in two verses) */
const OPEN = new Set([2, 3, 7, 10, 11, 12, 13, 14, 15, 19, 20, 26, 27, 28, 29, 30, 31, 32, 36, 38, 40, 41, 42, 43, 44, 45, 46, 50, 68]);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let frame = 0, turn = 0, touched = 0;
for (const k of ['wheel', 'touchstart', 'touchmove']) addEventListener(k, () => touched = Date.now(), { passive: true });
const clamp = x => Math.max(0, Math.min(1, x));

/** the coloured copy that lies exactly over a verse */
function layer(host, s, a) {
  let l = host.querySelector(':scope > .kfill'); if (l) return l;
  l = document.createElement('span'); l.className = 'kfill'; l.setAttribute('aria-hidden', 'true');
  for (const n of host.childNodes) l.append(n.cloneNode(true));
  l._s = s; l._a = a; host.classList.add('kon'); host.append(l); return l;
}
const drop = l => { l.parentElement?.classList.remove('kon'); l.remove(); };
const layers = (s, a) => {
  const one = document.querySelector(`#lesson [data-ay="${s}:${a}"]`) || document.querySelector(`[data-ay="${s}:${a}"]`);
  return (one ? [one] : [...document.querySelectorAll(`[data-w^="${s}:${a}:"] .ar`)]).map(h => layer(h, s, a));
};
/** words of a layer as {l, text, range(from, to)}; the verse number is left out */
function words(l) {
  const nodes = []; let text = '';
  const w = document.createTreeWalker(l, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('.vnum') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  for (let n; (n = w.nextNode());) { nodes.push([n, text.length]); text += n.data; }
  const at = (p, end) => { let i = nodes.length - 1; while (i > 0 && (end ? nodes[i][1] >= p : nodes[i][1] > p)) i--; return [nodes[i][0], p - nodes[i][1]]; };
  const range = (from, to) => { const r = new Range(); r.setStart(...at(from)); r.setEnd(...at(to, true)); return r; };
  return [...text.matchAll(/\S+/g)].filter(m => LETTER.test(m[0])).map(m => ({ l, text: m[0], from: m.index, to: m.index + m[0].length, range }));
}
/** without measured times: share the verse out by the length of the words */
function guess(list, len) {
  const size = list.map(x => (x.text.match(/[\u0621-\u064A\u0671-\u06D3\u0670]/g) || []).length + 3 * (x.text.match(/\u0653/g) || []).length + 1);
  const all = size.reduce((a, b) => a + b, 0), span = Math.max(len - 700, len * .8); let n = 0;
  return size.flatMap(x => [200 + span * n / all, 200 + span * (n += x) / all]);
}
/** gives every written word (or opening letter) its time; T holds one pair per recited word */
function timeline(list, T, s, a, letters) {
  const n = T.length / 2, m = list.length;
  const parts = list.map((w, k) => {
    const p = k * n / m, q = (k + 1) * n / m, i = Math.min(n - 1, Math.floor(p)), j = Math.max(0, Math.ceil(q) - 1);
    return { ...w, s: T[2 * i] + (p - i) * (T[2 * i + 1] - T[2 * i]), e: T[2 * j] + (q - j) * (T[2 * j + 1] - T[2 * j]) };
  });
  if (!(a === 1 && OPEN.has(s)) && !(s === 42 && a === 2)) return parts;
  const w = parts[0], at = [...w.text.matchAll(/[\u0621-\u063A\u0641-\u064A\u06CC]/g)].map(x => x.index);
  // how long each letter name is held: alif is short, most others are drawn out
  const size = at.map(i => w.text[i] === '\u0627' ? .6 : 'لمصقكسنع'.includes(w.text[i]) ? 5 : 2), all = size.reduce((x, y) => x + y, 0); let sum = 0;
  const measured = letters?.length === at.length * 2;
  return [...at.map((i, k) => ({ l: w.l, range: w.range, from: w.from + i, to: k + 1 < at.length ? w.from + at[k + 1] : w.to,
    s: measured ? letters[2 * k] : w.s + (w.e - w.s) * sum / all, e: measured ? letters[2 * k + 1] : w.s + (w.e - w.s) * (sum += size[k]) / all })), ...parts.slice(1)];
}
/** boxes of a word relative to its layer, one for each line it is on */
function boxes(part) {
  const l = part.l, o = l.getBoundingClientRect(), css = getComputedStyle(l), font = parseFloat(css.fontSize);
  let lh = parseFloat(css.lineHeight) || font * 2; if (lh < 8) lh *= font;
  const lines = [];
  for (const r of part.range(part.from, part.to).getClientRects()) {
    if (!r.width) continue; const y = (r.top + r.bottom) / 2 - o.top; let b = lines.find(b => Math.abs(b.y - y) < lh / 2);
    if (!b) lines.push(b = { y, x0: 1e9, x1: -1e9, top: r.top - o.top, bottom: r.bottom - o.top });
    b.x0 = Math.min(b.x0, r.left - o.left); b.x1 = Math.max(b.x1, r.right - o.left);
  }
  return lines.map(b => ({ x0: b.x0 - 1, x1: b.x1 + 1, y0: Math.max(b.top - font * .2, b.y - lh * .52), y1: Math.min(b.bottom + font * .33, b.y + lh * .56) }));
}
/** clip path that shows the recited share of a layer, right to left */
function paint(l, parts, now) {
  let d = '';
  for (const p of parts) {
    const f = clamp((now - p.s) / Math.max(1, p.e - p.s)); if (!f) continue;
    let left = f * p.box.reduce((n, b) => n + b.x1 - b.x0, 0);
    for (const b of p.box) { const w = Math.min(left, b.x1 - b.x0); if (w <= 0) break; left -= w; d += `M${(b.x1 - w).toFixed(1)} ${b.y0.toFixed(1)}H${b.x1.toFixed(1)}V${b.y1.toFixed(1)}H${(b.x1 - w).toFixed(1)}Z`; }
  }
  const v = d ? `path('${d}')` : 'inset(0 0 100% 0)'; if (l._clip !== v) l.style.clipPath = l._clip = v;
}
function keep(rect, el) {
  if (Date.now() - touched < 4000 || !rect.height) return;
  let sc = el; while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
  const inner = sc && sc !== document.body, box = inner ? sc.getBoundingClientRect() : null;
  const tools = document.querySelector('.tools, .tabs')?.getBoundingClientRect(), bar = document.querySelector('nav')?.getBoundingClientRect(), dock = document.querySelector('#dock:not([hidden])')?.getBoundingClientRect();
  const top = inner ? box.top : Math.max(0, tools && tools.top <= 2 ? tools.bottom : 0);
  const bottom = inner ? box.bottom : Math.min(innerHeight, bar && bar.width > bar.height ? bar.top : innerHeight, dock?.height ? dock.top : innerHeight);
  if (rect.top >= top + 8 && rect.bottom <= bottom - 8) return;
  (inner ? sc : window).scrollBy({ top: rect.top - top - (bottom - top) * .35, behavior: calm() ? 'auto' : 'smooth' });
}
export function unmark() { turn++; cancelAnimationFrame(frame); document.querySelectorAll('.kfill').forEach(drop); }
/** follows the recording in `el` through verse s:a, which runs from t0 to t1 seconds (t1 = 0: to the end of the file) */
export async function mark(el, rec, s, a, t0 = 0, t1 = 0) {
  const mine = ++turn; cancelAnimationFrame(frame);
  // what has been recited stays coloured; this verse and later ones start empty again
  document.querySelectorAll('.kfill').forEach(l => { if (l._s === s && l._a < a) l.style.clipPath = 'none'; else drop(l); });
  let times, letters;
  if (EXACT.includes(rec)) try { [times, letters] = await Promise.all([json(wordFile(rec)).then(d => d[s]?.[a - 1]), json(letterFile).then(d => d[rec]?.[`${s}:${a}`])]); } catch { /* offline: fall back to the estimate */ }
  if (turn !== mine) return;
  let ls = [], parts = null, width = 0, seen = -1, stamp = 0, at = '';
  const build = () => {
    ls = layers(s, a); if (!ls.length) return false;
    const list = ls.flatMap(words); if (!list.length) return false;
    let T = times?.length ? times : null;
    if (!T) { const len = t1 ? (t1 - t0) * 1000 : el.duration * 1000; if (!(len > 0)) return false; T = guess(list, len); }
    parts = timeline(list, T, s, a, letters); parts.forEach(p => p.box = boxes(p)); width = ls[0].offsetWidth; return true;
  };
  const tick = () => {
    if (turn !== mine) return; frame = requestAnimationFrame(tick);
    if (!parts || !ls[0].isConnected || ls[0].offsetWidth !== width) { if (!build()) return; }
    // the player reports its position in steps: move on evenly in between
    let t = el.currentTime; const clock = performance.now();
    if (t !== seen) { seen = t; stamp = clock; } else if (!el.paused && !el.seeking && el.readyState > 2) t += Math.min((clock - stamp) / 1000, .25) * el.playbackRate;
    const now = el.ended || (t1 && !el.seeking && t >= t1) ? 1e9 : (t - t0) * 1000;
    for (const l of ls) paint(l, parts.filter(p => p.l === l), now);
    let i = -1; while (i + 1 < parts.length && parts[i + 1].s <= now) i++;
    const p = parts[i]; if (!p?.box.length || now > 1e8) return;
    const b = p.box[p.box.length > 1 && now > (p.s + p.e) / 2 ? p.box.length - 1 : 0], key = i + ':' + Math.round(b.y0);
    if (key === at) return; at = key; const o = p.l.getBoundingClientRect();
    keep({ top: o.top + b.y0, bottom: o.top + b.y1, height: b.y1 - b.y0 }, p.l.parentElement);
  };
  document.fonts.ready.then(() => { if (turn === mine) parts = null; });
  tick();
}
