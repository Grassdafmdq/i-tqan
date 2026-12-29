// Farben, Papiere, Zeichnen auf Canvas und Ausgabe als SVG.
import { styleOf } from './text.js';
import { nib, rng } from './layout.js';

export const INKS = [
  { id: 'schwarz', name: 'Rußtinte', c: '#14110f' }, { id: 'gold', name: 'Gold', g: ['#8a5a12', '#f7dc8a', '#b67d1e', '#fff0b8', '#a56a14', '#e9c25c'], c: '#c08a28' },
  { id: 'silber', name: 'Silber', g: ['#6d747c', '#f4f7fa', '#98a1aa', '#ffffff', '#7b848d', '#d5dbe1'], c: '#9aa3ab' }, { id: 'weiss', name: 'Weiß', c: '#ffffff' },
  { id: 'kobalt', name: 'Kobalt', c: '#143c9c' }, { id: 'tuerkis', name: 'Türkis', c: '#0b8a8f' }, { id: 'tomate', name: 'Iznik-Rot', c: '#d8351f' }, { id: 'granat', name: 'Granat', c: '#7d1230' },
  { id: 'smaragd', name: 'Smaragd', c: '#0c6b46' }, { id: 'sepia', name: 'Sepia', c: '#5b341b' }, { id: 'violett', name: 'Violett', c: '#5a2a8a' }, { id: 'rose', name: 'Rose', c: '#e0527e' },
];
export const PAPERS = [
  { id: 'weiss', name: 'Weiß', c: '#ffffff' }, { id: 'ahar', name: 'Poliertes Papier', c: '#f3e4c0' }, { id: 'himmel', name: 'Himmel', c: '#cfe9ee' }, { id: 'rosig', name: 'Rosenblatt', c: '#f8d5d8' },
  { id: 'tuerkis', name: 'Türkis', c: '#0d7c84' }, { id: 'kobalt', name: 'Kobalt', c: '#12327f' }, { id: 'nacht', name: 'Nacht', c: '#0c0c10' }, { id: 'granat', name: 'Granat', c: '#5f0f24' }, { id: 'smaragd', name: 'Smaragd', c: '#0b4534' },
  { id: 'ebru-blau', name: 'Marmor blau', e: ['#0c3f73', '#1f8f9d', '#e8f2ee', '#0a2a55', '#d2452f'] }, { id: 'ebru-rot', name: 'Marmor rot', e: ['#7a1430', '#d8553a', '#fbe9dc', '#3a0c24', '#e7a13a'] }, { id: 'ebru-hell', name: 'Marmor hell', e: ['#f2ece0', '#cfe3e0', '#ffffff', '#e9d2c4', '#a9cdd2'] },
  { id: 'ohne', name: 'Durchsichtig', c: null },
];
/** combinations that always work: paper, ink, ornament */
export const SETS = [['weiss', 'schwarz', 'tomate'], ['ahar', 'schwarz', 'tomate'], ['ahar', 'granat', 'kobalt'], ['kobalt', 'gold', 'weiss'], ['kobalt', 'weiss', 'tomate'], ['nacht', 'gold', 'tomate'], ['nacht', 'silber', 'tuerkis'], ['smaragd', 'gold', 'weiss'], ['granat', 'gold', 'weiss'], ['tuerkis', 'weiss', 'gold'], ['weiss', 'kobalt', 'tomate'], ['weiss', 'tuerkis', 'kobalt'], ['himmel', 'kobalt', 'tomate'], ['rosig', 'granat', 'gold'], ['ebru-hell', 'schwarz', 'tomate'], ['ebru-blau', 'weiss', 'gold'], ['ebru-rot', 'weiss', 'gold'], ['weiss', 'violett', 'rose']];
export const inkOf = id => INKS.find(i => i.id === id) || INKS[0], paperOf = id => PAPERS.find(p => p.id === id) || PAPERS[0];

const marble = {};
/** Ebru: colour drops drawn through each other */
function ebru(p) {
  if (marble[p.id]) return marble[p.id]; const N = 640, c = Object.assign(document.createElement('canvas'), { width: N, height: N }), x = c.getContext('2d'), im = x.createImageData(N, N), r = rng(p.id.length * 7 + 3), col = p.e.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  const G = Array.from({ length: 4 }, () => Float32Array.from({ length: 33 * 33 }, r)), noise = (k, u, v) => { u = ((u % 32) + 32) % 32; v = ((v % 32) + 32) % 32; const i = Math.floor(u), j = Math.floor(v), s = t => t * t * (3 - 2 * t), a = s(u - i), b = s(v - j), g = G[k]; return (g[j * 33 + i] * (1 - a) + g[j * 33 + i + 1] * a) * (1 - b) + (g[(j + 1) * 33 + i] * (1 - a) + g[(j + 1) * 33 + i + 1] * a) * b; };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N * 5, v = j / N * 5, a = noise(0, u, v) + .5 * noise(1, u * 2.1, v * 2.1), b = noise(2, u + 3 * a, v + 2 * a), w = noise(3, u + 4 * b, v * 1.4 + 3 * a) * 9 + b * 4, k = Math.floor(w), f = w - k, A = col[k % col.length], B = col[(k + 1) % col.length], t = f < .86 ? 0 : (f - .86) / .14, o = (j * N + i) * 4;
    for (let q = 0; q < 3; q++) im.data[o + q] = A[q] + (B[q] - A[q]) * t; im.data[o + 3] = 255;
  }
  x.putImageData(im, 0, 0); return marble[p.id] = c;
}
export const paperTile = (p, s = 48) => { if (!p.e) return p.c || 'repeating-conic-gradient(#cdd3d6 0 25%,#fff 0 50%) 0 0/14px 14px'; const c = Object.assign(document.createElement('canvas'), { width: s, height: s }); c.getContext('2d').drawImage(ebru(p), 0, 0, 320, 320, 0, 0, s, s); return `url(${c.toDataURL('image/jpeg', .8)}) center/cover`; };
export const inkTile = i => i.g ? `linear-gradient(135deg,${i.g.join(',')})` : i.c;

const paths = new Map(), P2 = d => { let p = paths.get(d); if (!p) { if (paths.size > 3000) paths.clear(); paths.set(d, p = new Path2D(d)); } return p; };
export const pathOf = P2;
function brush(c, i) { if (!i.g) return i.c; const g = c.createLinearGradient(80, 60, 920, 940); i.g.forEach((h, k) => g.addColorStop(k / (i.g.length - 1), h)); return g; }
export const edited = (sc, st) => { const out = []; for (const p of sc.pieces) { const e = st.edits?.[p.id]; if (!e?.hide) out.push({ p, e, id: String(p.id) }); } for (const [id, e] of Object.entries(st.edits || {})) if (e.src !== undefined && !e.hide) { const p = sc.pieces.find(q => String(q.id) === String(e.src)); if (p) out.push({ p, e, id }); } return out; };
export const mid = p => [(p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2];
export function place(c, p, e) { if (!e) return; const [x, y] = mid(p); c.translate(x + (e.dx || 0), y + (e.dy || 0)); c.rotate((e.r || 0) * Math.PI / 180); c.scale(e.s || 1, e.s || 1); c.translate(-x, -y); }
/** transforms of one pen stroke under the chosen symmetry: [angle, mirrored] */
export const copies = sym => { if (!sym || sym === '0') return [[0, 0]]; if (sym === 'm') return [[0, 0], [0, 1]]; const n = parseInt(sym), out = []; for (let i = 0; i < n; i++) { out.push([360 * i / n, 0]); if (/m/.test(sym)) out.push([360 * i / n, 1]); } return out; };
const drawn = new WeakMap(), strokePath = s => { let d = drawn.get(s); if (!d || d.n !== s.p.length) drawn.set(s, d = { n: s.p.length, d: nib(s.p, s.w, s.a) }); return d.d; };
export function drawStroke(c, s) { const i = inkOf(s.c); for (const [a, m] of copies(s.sym)) { c.save(); c.fillStyle = c.strokeStyle = brush(c, i); c.translate(500, 500); c.rotate(a * Math.PI / 180); if (m) c.scale(-1, 1); c.translate(-500, -500); const p = new Path2D(strokePath(s)); c.lineWidth = 1.6; c.lineJoin = 'round'; c.fill(p); c.stroke(p); c.restore(); } }

const bold = (st, p) => ((styleOf(st.style).bold || 0) + (st.weight || 0) * .055) * p.em;
/** everything in 1000 units; the caller has set the scale */
export function paint(c, sc, st, o = {}) {
  const paper = paperOf(st.paper); if (!o.bare && paper.e) c.drawImage(ebru(paper), 0, 0, 1000, 1000); else if (!o.bare && paper.c) { c.fillStyle = paper.c; c.fillRect(0, 0, 1000, 1000); }
  if (!st.trace || o.ghost) {
    const ink = inkOf(st.ink), solid = st.frame === 'solid' && sc.shape, line = st.frame === 'line' && sc.shape, orn = inkOf(st.orn); if (o.ghost) c.globalAlpha = .16; c.lineJoin = 'round';
    const layer = f => { const k = c.canvas, t = Object.assign(document.createElement('canvas'), { width: k.width, height: k.height }), x = t.getContext('2d'); x.setTransform(c.getTransform()); x.lineJoin = 'round'; f(x); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(t, 0, 0); c.restore(); };
    const text = (x, fill, own) => { for (const { p, e } of edited(sc, st)) { x.save(); place(x, p, e); x.fillStyle = x.strokeStyle = own && e?.c ? brush(x, inkOf(e.c)) : fill; const q = P2(p.d), w = bold(st, p); x.fill(q); if (w > .1) { x.lineWidth = w; x.stroke(q); } x.restore(); } x.fillStyle = fill; for (const d of sc.deco) if (d.k !== 'orn') x.fill(P2(d.d)); };
    const S = sc.shape && P2(sc.shape);
    if (line) layer(x => { x.strokeStyle = brush(x, ink); x.lineWidth = 48; x.stroke(S); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 37; x.stroke(S); x.fill(S); });
    if (solid) layer(x => { x.fillStyle = x.strokeStyle = brush(x, ink); x.lineWidth = 48; x.stroke(S); x.fill(S); x.globalCompositeOperation = 'destination-out'; text(x, '#000'); });
    else text(c, brush(c, ink), true);
    c.fillStyle = brush(c, orn); for (const d of sc.deco) if (d.k === 'orn') c.fill(P2(d.d)); c.globalAlpha = 1;
  }
  for (const s of st.strokes || []) drawStroke(c, s);
}

export function toSVG(sc, st) {
  const paper = paperOf(st.paper), used = new Set(), col = id => { const i = inkOf(id); if (!i.g) return i.c; used.add(id); return `url(#${id})`; };
  const tf = (p, e) => { if (!e) return ''; const [x, y] = mid(p); return ` transform="translate(${(x + (e.dx || 0)).toFixed(1)} ${(y + (e.dy || 0)).toFixed(1)}) rotate(${(e.r || 0).toFixed(1)}) scale(${(e.s || 1).toFixed(3)}) translate(${(-x).toFixed(1)} ${(-y).toFixed(1)})"`; };
  let b = ''; if (paper.e) b += `<image width="1000" height="1000" href="${ebru(paper).toDataURL('image/jpeg', .85)}"/>`; else if (paper.c) b += `<rect width="1000" height="1000" fill="${paper.c}"/>`;
  let mask = ''; if (!st.trace) {
    const solid = st.frame === 'solid' && sc.shape, line = st.frame === 'line' && sc.shape, ink = col(st.ink);
    const text = (f, own) => `<g fill="${f}" stroke="${f}" stroke-linejoin="round">` + edited(sc, st).map(({ p, e }) => { const k = own && e?.c ? ` fill="${col(e.c)}" stroke="${col(e.c)}"` : ''; return `<path stroke-width="${bold(st, p).toFixed(2)}"${k}${tf(p, e)} d="${p.d}"/>`; }).join('') + sc.deco.filter(d => d.k !== 'orn').map(d => `<path stroke="none" d="${d.d}"/>`).join('') + '</g>';
    if (line) { mask += `<mask id="k" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000"><rect width="1000" height="1000" fill="#fff"/><path d="${sc.shape}" stroke="#000" stroke-width="37" stroke-linejoin="round"/></mask>`; b += `<path mask="url(#k)" d="${sc.shape}" fill="none" stroke="${ink}" stroke-width="48" stroke-linejoin="round"/>`; }
    if (solid) { mask += `<mask id="k" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="1000"><path d="${sc.shape}" fill="#fff" stroke="#fff" stroke-width="48" stroke-linejoin="round"/>${text('#000')}</mask>`; b += `<rect width="1000" height="1000" fill="${ink}" mask="url(#k)"/>`; } else b += text(ink, true);
    b += `<g fill="${col(st.orn)}">` + sc.deco.filter(d => d.k === 'orn').map(d => `<path d="${d.d}"/>`).join('') + '</g>';
  }
  for (const s of st.strokes || []) { const f = col(s.c); for (const [a, m] of copies(s.sym)) b += `<path fill="${f}" stroke="${f}" stroke-width="1.6" stroke-linejoin="round" transform="translate(500 500) rotate(${a})${m ? ' scale(-1 1)' : ''} translate(-500 -500)" d="${strokePath(s)}"/>`; }
  const defs = [...used].map(id => { const g = inkOf(id).g; return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="80" y1="60" x2="920" y2="940">${g.map((h, k) => `<stop offset="${(k / (g.length - 1)).toFixed(2)}" stop-color="${h}"/>`).join('')}</linearGradient>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000"><defs>${defs}${mask}</defs>${b}</svg>`;
}
