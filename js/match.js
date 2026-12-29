// Compares spoken (recognised) Arabic with the Quran text, word by word.
export function norm(t) {
  return t.normalize('NFC').replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff\u0640\u200b-\u200f\ufeff]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/[ىے]/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '');
}
export const words = t => norm(t).split(/[^\u0621-\u064a]+/).filter(Boolean);
// Opening letters are spoken by name.
const LET = { الم: 'الف لام ميم', المص: 'الف لام ميم صاد', الر: 'الف لام را', المر: 'الف لام ميم را', كهيعص: 'كاف ها يا عين صاد', طه: 'طه', طسم: 'طا سين ميم', طس: 'طا سين', يس: 'يا سين', ص: 'صاد', حم: 'حا ميم', عسق: 'عين سين قاف', ق: 'قاف', ن: 'نون' };
export const expected = rows => rows.flatMap(v => v.r.split('|').map((w, i) => ({ v: v.a, i, w: w.replace(/ /g, ''), alt: i === 0 && v.a <= 2 && LET[w] ? LET[w].replace(/ /g, '') : null })));
function lev(a, b) {
  const p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let d = p[0]; p[0] = i; for (let j = 1; j <= b.length; j++) { const t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; } }
  return p[b.length];
}
const soft = w => w.replace(/(?!^)ا/g, '');       // long a is often spelled differently
const sim1 = (a, b) => a === b ? 1 : Math.max(1 - lev(a, b) / Math.max(a.length, b.length), soft(a) === soft(b) && soft(a).length > 1 ? .97 : 0);
const sim = (e, h) => Math.max(sim1(e.w, h), e.alt ? sim1(e.alt, h) : 0);
const OPEN = ['اعوذبالله', 'بسماللهالرحمنالرحيم'];
/** drop a spoken isti'adha / basmala when the passage itself does not start with it */
export function trimOpening(h, exp) {
  const first = exp.slice(0, 4).map(e => e.w).join('');
  const i = h.findIndex((w, k) => w === 'الرجيم' && k < 7); if (i > -1 && h[0].startsWith('اعوذ')) h = h.slice(i + 1);
  if (sim1(h.slice(0, 4).join(''), OPEN[1]) > .85 && sim1(first, OPEN[1]) < .85) h = h.slice(4);
  return h;
}
/**
 * Global alignment. live = the rest of the passage may still be unsaid.
 * Returns {marks:[{state:'ok'|'near'|'wrong'|'missing'|'open', heard}], extra:[...], reach}
 */
export function compare(exp, heardText, live) {
  const h = trimOpening(words(heardText), exp), n = exp.length, m = h.length, I = 1e9;
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(I)), P = Array.from({ length: n + 1 }, () => Array(m + 1));
  D[0][0] = 0;
  const put = (i, j, c, p) => { if (c < D[i][j] - 1e-9) { D[i][j] = c; P[i][j] = p; } };
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const c = D[i][j]; if (c >= I) continue;
    if (j < m) put(i, j + 1, c + .8, ['x', 0, 1]);
    if (i < n) put(i + 1, j, c + 1, ['m', 1, 0]);
    if (i < n) for (let z = 1; z <= 5 && j + z <= m; z++) {        // one Quran word heard as several (or spelled letters)
      if (z > 3 && !exp[i].alt) break;
      const s = sim(exp[i], h.slice(j, j + z).join('')); if (s >= .34) put(i + 1, j + z, c + (1 - s) + (z > 1 ? .02 : 0), ['s', 1, z, s]);
    }
    for (let y = 2; y <= 3 && i + y <= n && j < m; y++) {            // several Quran words heard as one
      const s = sim1(exp.slice(i, i + y).map(e => e.w).join(''), h[j]); if (s >= .75) put(i + y, j + 1, c + (1 - s) + .02, ['s', y, 1, s]);
    }
  }
  let i = n;
  if (live) { let b = I; for (let k = 0; k <= n; k++) if (D[k][m] < b - 1e-9) { b = D[k][m]; i = k; } }
  const reach = i, marks = Array.from({ length: n }, (_, k) => ({ state: k >= reach ? 'open' : 'missing' })), extra = []; let j = m;
  while (i || j) {
    const [t, a, b, s] = P[i][j];
    if (t === 'x') extra.unshift(h[j - 1]);
    if (t === 's') for (let k = i - a; k < i; k++) {
      const heard = h.slice(j - b, j).join(' '), swap = a === 1 && s < .97 && letterHint(exp[k].w, heard);   // one consonant swapped is a mistake, even in a long word
      marks[k] = { state: s >= .8 && !swap ? 'ok' : s >= .55 || swap ? 'near' : 'wrong', heard, s };
    }
    i -= a; j -= b;
  }
  const val = { ok: 1, near: .5 }, pts = marks.reduce((x, k) => x + (val[k.state] || 0), 0);
  const pct = n ? Math.max(0, Math.round(100 * (pts - Math.min(extra.length, n) * .15) / n)) : 0;
  return { marks, extra, reach, pct };
}
// Letters that learners mix up, with a hint where the sound is made.
const H = {
  ح: ['ḥāʾ: mitten in der Kehle, scharf gehaucht, ohne Stimme', 'ḥāʾ: middle of the throat, sharp breath, voiceless'], ه: ['hāʾ: ganz unten in der Kehle, leicht wie deutsches h', 'hāʾ: bottom of the throat, light like English h'],
  خ: ['chāʾ: oben in der Kehle, wie „ach“', 'khāʾ: top of the throat, like “loch”'], ع: ['ʿain: mitten in der Kehle, gepresst und stimmhaft', 'ʿayn: middle of the throat, squeezed and voiced'],
  غ: ['ghain: oben in der Kehle, wie ein weiches Zäpfchen-r', 'ghayn: top of the throat, like a soft French r'], ق: ['qāf: hinterster Zungenrücken am Zäpfchen, dunkel', 'qāf: back of the tongue at the uvula, heavy'],
  ك: ['kāf: etwas weiter vorn als qāf, hell mit Hauch', 'kāf: a little further forward than qāf, light with breath'], ص: ['ṣād: wie s, aber Zungenrücken angehoben, dunkel', 'ṣād: like s with the tongue raised, heavy'],
  س: ['sīn: helles, flaches s', 'sīn: light, flat s'], ض: ['ḍād: Zungenrand an die oberen Backenzähne, dunkel', 'ḍād: side of the tongue on the upper molars, heavy'], د: ['dāl: helles d an den oberen Zahnwurzeln', 'dāl: light d at the upper gums'],
  ط: ['ṭāʾ: dunkles t, Zungenrücken angehoben', 'ṭāʾ: heavy t with the tongue raised'], ت: ['tāʾ: helles t mit leichtem Hauch', 'tāʾ: light t with slight breath'], ظ: ['ẓāʾ: Zungenspitze zwischen die Zähne, dunkel', 'ẓāʾ: tongue tip between the teeth, heavy'],
  ذ: ['dhāl: wie englisch „this“', 'dhāl: as in “this”'], ز: ['zāy: summendes, stimmhaftes s', 'zāy: buzzing z'], ث: ['thāʾ: wie englisch „think“', 'thāʾ: as in “think”'], ش: ['schīn: breites sch', 'shīn: broad sh'],
  ر: ['rāʾ: Zungenspitze tippt kurz an', 'rāʾ: a short tap of the tongue tip'], ل: ['lām: Zungenspitze am oberen Zahndamm', 'lām: tongue tip at the upper gum ridge'], ن: ['nūn: Zungenspitze am Zahndamm, Klang durch die Nase', 'nūn: tongue tip at the gum ridge, sound through the nose'],
};
export function letterHint(exp, heard, lang) {
  const a = exp, b = (heard || '').replace(/ /g, ''); if (!b || Math.abs(a.length - b.length) > 1) return null;
  if (a.length === b.length) for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && H[a[i]]) return { want: a[i], got: b[i], tip: H[a[i]][lang === 'en' ? 1 : 0] };
  return null;
}
