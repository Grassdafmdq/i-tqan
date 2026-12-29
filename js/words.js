// Word by word, tajweed colours, word sheet with root and grammar.
import { S, L, $, $$, esc, META, range, json, sName, surah, explain, trError } from './core.js';
import { sheet, wait, fail } from './ui.js';

/* ---------- tajweed ---------- */
// code -> [css class, name de, name en, explanation de, explanation en]
const T = {
  g: ['tg', 'Ghunna', 'Ghunnah', 'Nūn oder Mīm mit Schadda: zwei Zählzeiten durch die Nase klingen lassen.', 'Nun or mim with shaddah: hold the nasal sound for two counts.'],
  a: ['tg', 'Idghām mit Ghunna', 'Idgham with ghunnah', 'Nūn sākin oder Tanwīn geht vor ي ن م و in den nächsten Buchstaben über, mit Nasenklang.', 'Nun sakinah or tanwin merges into ي ن م و with a nasal sound.'],
  w: ['tg', 'Idghām schafawī', 'Idgham shafawi', 'Mīm sākin geht in ein folgendes Mīm über, mit Nasenklang.', 'Mim sakinah merges into a following mim with a nasal sound.'],
  f: ['tf', 'Ichfāʾ', 'Ikhfa', 'Nūn sākin oder Tanwīn wird verborgen: nur andeuten und zwei Zählzeiten durch die Nase halten.', 'Nun sakinah or tanwin is hidden: only hint at it, with a nasal sound of two counts.'],
  c: ['tf', 'Ichfāʾ schafawī', 'Ikhfa shafawi', 'Mīm sākin vor ب: Lippen nur leicht schließen, mit Nasenklang.', 'Mim sakinah before ب: close the lips only lightly, with a nasal sound.'],
  i: ['ti', 'Iqlāb', 'Iqlab', 'Nūn sākin oder Tanwīn vor ب wird zu einem Mīm mit Nasenklang.', 'Nun sakinah or tanwin before ب turns into a nasal mim.'],
  q: ['tq', 'Qalqala', 'Qalqalah', 'ق ط ب ج د ohne Vokal oder beim Anhalten: kurz nachfedern lassen.', 'ق ط ب ج د without a vowel or when stopping: a short echoing bounce.'],
  n: ['tn', 'Natürliche Dehnung', 'Natural madd', 'Zwei Zählzeiten lang dehnen.', 'Lengthen for two counts.'],
  p: ['tp', 'Dehnung beim Anhalten', 'Madd when stopping', 'Zwei, vier oder sechs Zählzeiten, wenn man hier anhält.', 'Two, four or six counts when you stop here.'],
  o: ['to', 'Dehnung vor Hamza', 'Madd before hamzah', 'Vier bis fünf Zählzeiten dehnen.', 'Lengthen for four to five counts.'],
  m: ['tm', 'Notwendige Dehnung', 'Necessary madd', 'Immer sechs Zählzeiten dehnen.', 'Always lengthen for six counts.'],
  h: ['ts', 'Verbindungs-Hamza', 'Hamzat al-wasl', 'Wird beim Weiterlesen nicht gesprochen.', 'Not pronounced when reading on.'],
  s: ['ts', 'Stummer Buchstabe', 'Silent letter', 'Wird geschrieben, aber nicht gesprochen.', 'Written but not pronounced.'],
  l: ['ts', 'Sonnen-Lām', 'Solar lam', 'Das Lām geht im nächsten Buchstaben auf.', 'The lam merges into the next letter.'],
  u: ['ts', 'Idghām ohne Ghunna', 'Idgham without ghunnah', 'Nūn sākin oder Tanwīn geht vor ل oder ر ohne Nasenklang über.', 'Nun sakinah or tanwin merges into ل or ر without a nasal sound.'],
  d: ['ts', 'Idghām verwandter Laute', 'Idgham of related sounds', 'Der Buchstabe geht in den nächsten mit gleicher Artikulationsstelle über.', 'The letter merges into the next one from the same point of articulation.'],
  b: ['ts', 'Idghām naher Laute', 'Idgham of close sounds', 'Der Buchstabe geht in den nächsten, ähnlich gebildeten über.', 'The letter merges into the next, similarly formed one.']
};
const GROUPS = [['tg', 'Nasenklang', 'Nasal', '2 Zählzeiten', '2 counts'], ['tf', 'Verborgen', 'Hidden', 'Ichfāʾ', 'ikhfa'], ['ti', 'Wird zu Mīm', 'Becomes mim', 'Iqlāb', 'iqlab'], ['tq', 'Nachfedern', 'Echo', 'Qalqala', 'qalqalah'], ['tn', 'Dehnen 2', 'Lengthen 2', 'natürlich', 'natural'], ['tp', 'Dehnen 2, 4 oder 6', 'Lengthen 2, 4 or 6', 'beim Anhalten', 'when stopping'], ['to', 'Dehnen 4 bis 5', 'Lengthen 4 to 5', 'vor Hamza', 'before hamzah'], ['tm', 'Dehnen 6', 'Lengthen 6', 'notwendig', 'necessary'], ['ts', 'Nicht gesprochen', 'Not pronounced', 'geht auf oder ist stumm', 'merged or silent']];
export const legend = () => `<details class="legend"><summary>${L('Was bedeuten die Tadschwid-Farben?', 'What do the tajweed colours mean?')}</summary><ul>${GROUPS.map(g => `<li><b class="${g[0]}" lang="ar">●</b><span>${L(g[1], g[2])} <span class="mute">${L(g[3], g[4])}</span></span></li>`).join('')}</ul><p class="note">${L('Eine Zählzeit dauert etwa so lang, wie man einen Finger beugt. Tippen Sie bei „Wort für Wort“ auf ein Wort, um seine Regeln zu lesen.', 'One count lasts about as long as folding a finger. With “Word by word” on, tap a word to read its rules.')}</p></details>`;
const spans = t => (t || '').split(' ').filter(Boolean).map(x => { const m = x.match(/^(\d+)([a-z])(\d+)$/); return [+m[1], +m[1] + +m[3], m[2]]; });
/** verse text (or the part from..to of it) with coloured rules */
export function colour(u, t, from = 0, to = u.length) {
  let o = '', p = from;
  for (const [a, b, c] of spans(t)) { const x = Math.max(a, from), y = Math.min(b, to); if (x >= y || x < p) continue; o += esc(u.slice(p, x)) + `<span class="${T[c][0]}">${esc(u.slice(x, y))}</span>`; p = y; }
  return o + esc(u.slice(p, to));
}

/* ---------- words ---------- */
/** positions of the words in the verse text; an entry may cover two written words */
function cut(u, w) {
  const tok = [...u.matchAll(/\S+/g)].map(m => [m.index, m.index + m[0].length]); let i = 0;
  return w.map(x => { const n = x[5] || 1, a = tok[i][0], b = tok[i + n - 1][1]; i += n; return [a, b]; });
}
const gloss = x => S.set.lang === 'en' ? x[0] : x[1] || x[0];
export function wordRow(v, W, t, font = '') {
  const c = cut(v.u, W.w);
  return `<div class="wbw" lang="ar" dir="rtl">${W.w.map((x, i) => `<button data-w="${v.s}:${v.a}:${i}"><span class="ar" ${font}>${t ? colour(v.u, t, ...c[i]) : esc(v.u.slice(...c[i]))}</span><span class="gl ${S.set.lang === 'de' && !x[1] ? 'mute' : ''}" dir="ltr" lang="${S.set.lang === 'en' || !x[1] ? 'en' : 'de'}">${esc(gloss(x))}</span></button>`).join('')}<span class="vnum" style="font-family:Hafs;align-self:center">${String(v.a).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d])}</span></div>`;
}
const G = { V: ['Verb', 'Verb'], N: ['Nomen', 'Noun'], PN: ['Eigenname', 'Proper noun'], ADJ: ['Adjektiv', 'Adjective'], PRON: ['Fürwort', 'Pronoun'], DEM: ['Hinweisendes Fürwort', 'Demonstrative'], REL: ['Bezügliches Fürwort', 'Relative pronoun'], P: ['Partikel', 'Particle'],
  perf: ['Vergangenheit', 'perfect'], impf: ['Gegenwart oder Zukunft', 'imperfect'], impv: ['Befehlsform', 'imperative'], pass: ['Passiv', 'passive'], subj: ['Konjunktiv', 'subjunctive'], jus: ['Jussiv', 'jussive'], ap: ['aktives Partizip', 'active participle'], pp: ['passives Partizip', 'passive participle'], vn: ['Verbalnomen', 'verbal noun'], nom: ['Nominativ', 'nominative'], gen: ['Genitiv', 'genitive'], acc: ['Akkusativ', 'accusative'] };
function grammar(g) {
  return g.split(' ').map(x => { if (G[x]) return L(...G[x]); if (/^f\d+$/.test(x)) return L(`Stamm ${x.slice(1)}`, `form ${x.slice(1)}`);
    const m = x.match(/^([123])?([MF])?([SDP])?$/); if (!m) return '';
    return [m[1] && L(`${m[1]}. Person`, ['', '1st', '2nd', '3rd'][m[1]] + ' person'), m[2] && L(m[2] === 'M' ? 'männlich' : 'weiblich', m[2] === 'M' ? 'masculine' : 'feminine'), m[3] && L({ S: 'Einzahl', D: 'Zweizahl', P: 'Mehrzahl' }[m[3]], { S: 'singular', D: 'dual', P: 'plural' }[m[3]])].filter(Boolean).join(' '); }).filter(Boolean).join(', ');
}
/** sheet for one word: meaning, root, grammar, rules, other verses with the root */
export function wordSheet(v, W, t, i) {
  const x = W.w[i], c = cut(v.u, W.w)[i], rules = [...new Set(spans(t).filter(([a, b]) => a < c[1] && b > c[0]).map(r => r[2]))];
  const m = sheet(`<div class="ar" lang="ar" style="text-align:center;font-size:46px">${colour(v.u, t, ...c)}</div><p style="text-align:center;font-size:20px;font-weight:500">${esc(gloss(x))}</p>${S.set.lang === 'de' && x[1] ? `<p class="mute" style="text-align:center" lang="en">${esc(x[0])}</p>` : ''}
  ${S.set.lang === 'de' && !x[1] ? `<p class="note" style="text-align:center">${L('Für diesen Dschuz liegt die Wortbedeutung bisher auf Englisch vor.', '')}</p>` : ''}
  <dl class="dl">${x[2] ? `<dt>${L('Wurzel', 'Root')}</dt><dd lang="ar" dir="rtl">${esc([...x[2]].join(' '))}</dd>` : ''}${x[3] ? `<dt>${L('Grundform', 'Lemma')}</dt><dd lang="ar" dir="rtl">${esc(x[3])}</dd>` : ''}<dt>${L('Grammatik', 'Grammar')}</dt><dd>${esc(grammar(x[4]))}</dd></dl>
  ${rules.length ? `<h3>Tadschwid</h3><ul class="rules">${rules.map(r => `<li><b class="${T[r][0]}">${L(T[r][1], T[r][2])}</b> ${L(T[r][3], T[r][4])}</li>`).join('')}</ul>` : ''}
  <button class="btn soft" id="wx">${L('Wort im Zusammenhang erklären', 'Explain the word in context')}</button><div id="wo" style="white-space:pre-line"></div>${x[2] ? `<div id="wr"><button class="link">${L('Wo die Wurzel noch vorkommt', 'Other verses with this root')}</button></div>` : ''}`, L('Wort', 'Word'));
  $('#wx', m).onclick = async e => { const b = e.currentTarget, o = $('#wo', m); b.disabled = true; o.textContent = L('Claude erklärt …', 'Claude is explaining …');
    try { await explain(`Erkläre ein Wort aus dem Koran für Lernende. Antworte auf ${L('Deutsch', 'Englisch')}, höchstens 80 Wörter, ohne Überschriften und ohne Markdown. Nenne zuerst die treffende Bedeutung an dieser Stelle, dann die Grundbedeutung der Wurzel und warum das Wort hier passt.\nVers ${v.s}:${v.a}: ${v.u}\nWort: ${v.u.slice(...c)} (englische Glosse: ${x[0]}; Wurzel: ${x[2] || 'keine'}; Grundform: ${x[3]})\nKurz-Tafsir: ${v.m || ''}`, y => o.textContent = y); b.remove(); } catch (er) { o.textContent = trError(er); b.disabled = false; } };
  const r = $('#wr button', m); if (r) r.onclick = async () => { const d = $('#wr', m); d.innerHTML = wait(); try { const l = (await json('data/roots.json'))[x[2]] || []; let n = 0;
    const more = () => { n += 40; d.innerHTML = `<h3>${L(`${l.length} Verse mit dieser Wurzel`, `${l.length} verses with this root`)}</h3><p class="refs">${l.slice(0, n).map(k => `<a href="#vers-${k.replace(':', '-')}">${k}</a>`).join(' ')}</p>${l.length > n ? `<button class="link">${L('Mehr zeigen', 'Show more')}</button>` : ''}`; const b = $('button', d); if (b) b.onclick = more; }; more(); } catch { d.innerHTML = fail(); } };
}
/** loads words and rules of verses and binds taps on words inside el */
export async function wordData(s, a, b, words = S.set.wbw, rules = S.set.tj) {
  const [w, t] = await Promise.all([words ? range('w', s, a, b) : [], words || rules ? range('t', s, a, b) : []]);
  return { W: new Map(w.map(r => [r.a, r])), T: new Map(t.map(r => [r.a, r.t])) };
}
export function bindWords(el, vs, D) { const by = new Map(vs.map(v => [`${v.s}:${v.a}`, v])); $$('[data-w]', el).forEach(b => b.onclick = () => { const [s, a, i] = b.dataset.w.split(':'), v = by.get(`${s}:${a}`), d = D.get ? D.get(+s) : D; wordSheet(v, d.W.get(+a), d.T.get(+a), +i); }); }
/** tab on the verse page */
export async function wordTab(el, s, a, v) {
  const D = await wordData(s, a, a, true); el.innerHTML = `<div class="src"><h2>${L('Wort für Wort', 'Word by word')}</h2></div><p class="note">${L('Tippen Sie auf ein Wort für Wurzel, Grammatik und Tadschwid.', 'Tap a word for root, grammar and tajweed.')}</p><div style="padding:18px 0">${wordRow(v, D.W.get(a), D.T.get(a))}</div>${legend()}<p class="note" style="padding-top:14px">${L('Deutsche Wortbedeutungen gibt es für al-Fatiha und die Dschuzʾ 29 und 30, übersetzt von Claude; sonst erscheint die englische Fassung von quran.com. Grammatik: Quranic Arabic Corpus.', 'English meanings: quran.com. Grammar: Quranic Arabic Corpus.')}</p>`;
  bindWords(el, [v], D);
}
