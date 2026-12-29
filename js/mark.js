// Marks the word that is being recited and keeps it in view.
// Word start times: data/ws/<reciter>.json.gz = {surah: [[ms from the start of the verse, …] per verse]}
import { json } from './core.js';

export const EXACT = ['husary', 'husary-l', 'minshawi', 'minshawi-m', 'basit', 'basit-m', 'sudais', 'afasy', 'shatri', 'rifai', 'tablawi', 'shuraim'];
export const wordFile = id => `data/ws/${id}.json`;
const LETTER = /[\u0621-\u064A\u0671-\u06D3]/;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let timer, touched = 0;
for (const k of ['wheel', 'touchstart', 'touchmove']) addEventListener(k, () => touched = Date.now(), { passive: true });

/** words of a verse element: [start node, offset, end node, offset, text]; the verse number is left out */
function words(el) {
  const nodes = []; let text = '';
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('.vnum') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  for (let n; (n = w.nextNode());) { nodes.push([n, text.length]); text += n.data; }
  const at = (p, end) => { let i = nodes.length - 1; while (i > 0 && (end ? nodes[i][1] >= p : nodes[i][1] > p)) i--; return [nodes[i][0], p - nodes[i][1]]; };
  return [...text.matchAll(/\S+/g)].filter(m => LETTER.test(m[0])).map(m => [...at(m.index), ...at(m.index + m[0].length, true), m[0]]);
}
/** without measured times: share the verse out by the length of the words */
function guess(list, len) {
  const size = list.map(t => (t.match(/[\u0621-\u064A\u0671-\u06D3\u0670]/g) || []).length + 3 * (t.match(/\u0653/g) || []).length + 1);
  const all = size.reduce((a, b) => a + b, 0), span = Math.max(len - 700, len * .8); let n = 0;
  return size.map(x => { const t = 200 + span * n / all; n += x; return t; });
}
function keep(rect, el) {
  if (!rect || Date.now() - touched < 4000 || !rect.height) return;
  let sc = el; while (sc && sc !== document.body && sc !== document.documentElement && !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
  const inner = sc && sc !== document.body && sc !== document.documentElement, box = inner ? sc.getBoundingClientRect() : null;
  const tools = document.querySelector('.tools, .tabs')?.getBoundingClientRect(), bar = document.querySelector('nav')?.getBoundingClientRect(), dock = document.querySelector('#dock:not([hidden])')?.getBoundingClientRect();
  const top = inner ? box.top : Math.max(0, tools && tools.top <= 2 ? tools.bottom : 0);
  const bottom = inner ? box.bottom : Math.min(innerHeight, bar && bar.width > bar.height ? bar.top : innerHeight, dock?.height ? dock.top : innerHeight);
  if (rect.top >= top + 8 && rect.bottom <= bottom - 8) return;
  (inner ? sc : window).scrollBy({ top: rect.top - top - (bottom - top) * .35, behavior: calm() ? 'auto' : 'smooth' });
}
export function unmark() {
  clearInterval(timer); timer = null; globalThis.CSS?.highlights?.delete('word');
  document.querySelectorAll('[data-w].said').forEach(b => b.classList.remove('said'));
}
/** follows the recording in `el` through verse s:a, which starts at t0 seconds and lasts len ms */
export async function mark(el, rec, s, a, t0 = 0, len = 0) {
  unmark(); const mine = timer = setInterval(() => {}, 1e6); // placeholder, so that a stop during loading is noticed
  let times; if (EXACT.includes(rec)) try { times = (await json(wordFile(rec)))[s]?.[a - 1]; } catch { /* offline: fall back to the estimate */ }
  if (timer !== mine) return; clearInterval(mine);
  let last = '', est;
  const tick = () => {
    const single = document.querySelector(`#lesson [data-ay="${s}:${a}"]`) || document.querySelector(`[data-ay="${s}:${a}"]`);
    const tiles = single ? [] : [...document.querySelectorAll(`[data-w^="${s}:${a}:"]`)];
    const list = single ? words(single) : tiles.flatMap(b => b.querySelector('.ar').textContent.trim().split(/\s+/).filter(t => LETTER.test(t)).map(t => [b, 0, b, 0, t]));
    if (!list.length) return;
    let T = times?.length ? times : null;
    if (!T) { const ms = len || el.duration * 1000; if (!(ms > 0)) return; T = est ||= guess(list.map(x => x[4]), ms); }
    const now = (el.currentTime - t0) * 1000; let i = -1; while (i + 1 < T.length && T[i + 1] <= now + 60) i++;
    const k = i < 0 ? -1 : Math.min(list.length - 1, Math.floor(i * list.length / T.length));
    const key = k + (single ? '' : 'w') + list.length; if (key === last && (single ? globalThis.CSS?.highlights?.has('word') : list[k]?.[0].classList.contains('said'))) return; last = key;
    globalThis.CSS?.highlights?.delete('word'); tiles.forEach(b => b.classList.remove('said'));
    if (k < 0) return;
    const [n, o, m, p] = list[k];
    if (!single) { n.classList.add('said'); keep(n.getBoundingClientRect(), n.parentElement); return; }
    const r = new Range(); r.setStart(n, o); r.setEnd(m, p);
    if (globalThis.Highlight) CSS.highlights.set('word', new Highlight(r));
    keep(r.getBoundingClientRect(), single);
  };
  timer = setInterval(tick, 50); tick();
}
