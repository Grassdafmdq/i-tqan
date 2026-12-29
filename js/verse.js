// Verse page: tafsir, context, hadith, abrogation, readings.
import { S, L, deOf, ownOf, loadOwn, makeOwn, $, $$, esc, META, rows, verses, surah, sName, sMean, translate, trError, segments, explain, save } from './core.js';
import { ic, fail, wait, prose, toast, pick, arNum } from './ui.js';
import { play, recSelect, stopAudio, loopSheet } from './player.js';
import { wordTab } from './words.js';

const BOOKS = [
  ['mk', 'Kurz-Tafsir', 'Short tafsir', 'x'], ['ik', 'Ibn Kathir', 'Ibn Kathir', 'ar'], ['ike', 'Ibn Kathir (Englisch)', 'Ibn Kathir (English)', 'en'], ['qu', 'al-Qurtubi', 'al-Qurtubi', 'ar'], ['ta', 'at-Tabari', 'at-Tabari', 'ar'],
  ['ba', 'al-Baghawi', 'al-Baghawi', 'ar'], ['sa', 'as-Saʿdi', 'as-Saʿdi', 'ar'], ['ij', 'Ibn al-Dschauzi', 'Ibn al-Jawzi', 'ar'], ['ja', 'al-Dschalalain', 'al-Jalalayn', 'ar'], ['jae', 'al-Dschalalain (Englisch)', 'al-Jalalayn (English)', 'en'], ['mq', 'Maʿarif al-Qurʾan (Englisch)', 'Maʿarif al-Qurʾan (English)', 'en']];
export const bookName = k => { const b = BOOKS.find(b => b[0] === k); return L(b[1], b[2]); };
const HC = { bukhari: ['Sahih al-Buchari', 'Sahih al-Bukhari'], muslim: ['Sahih Muslim', 'Sahih Muslim'], abudawud: ['Sunan Abi Dawud', 'Sunan Abi Dawud'], tirmidhi: ['Dschamiʿ at-Tirmidhi', 'Jamiʿ at-Tirmidhi'], nasai: ['Sunan an-Nasaʾi', 'Sunan an-Nasaʾi'], ibnmajah: ['Sunan Ibn Madscha', 'Sunan Ibn Majah'], malik: ['Muwattaʾ Malik', 'Muwattaʾ Malik'] };
export const RIW = { hafs: ['Hafs ʿan ʿAsim', 'Hafs'], shouba: ['Schuʿba ʿan ʿAsim', 'Shouba'], warsh: ['Warsch ʿan Nafiʿ', 'Warsh'], qaloon: ['Qalun ʿan Nafiʿ', 'Qaloon'], doori: ['ad-Duri ʿan Abi ʿAmr', 'Doori'], soosi: ['as-Susi ʿan Abi ʿAmr', 'Soosi'], bazzi: ['al-Bazzi ʿan Ibn Kathir', 'Bazzi'], qumbul: ['Qunbul ʿan Ibn Kathir', 'Qumbul'] };
const to = () => S.set.lang === 'en' ? 'en' : 'de';
const trLabel = () => to() === 'de' ? 'Ins Deutsche übersetzen' : 'Translate to English';
export const ref = (s, a) => `${sName(s)} ${s}:${a}`;
const range = r => r.b > r.a ? L(`Verse ${r.a}–${r.b}`, `verses ${r.a}–${r.b}`) : L(`Vers ${r.a}`, `verse ${r.a}`);

/** renders source text in segments, each with its own translation */
export function textBlock(el, text, lang, { first = 3 } = {}) {
  const segs = segments(text); let shown = 0;
  el.innerHTML = '<div class="segs"></div><p style="padding-top:12px"></p>'; const box = $('.segs', el), more = $('p', el);
  const need = lang !== to();
  async function tr(d, i, b) {
    b.disabled = true; let t = $('.t', d); if (!t) { t = document.createElement('div'); t.className = 't'; t.lang = to(); d.append(t); }
    t.textContent = L('Claude übersetzt …', 'Claude is translating …');
    try { t.textContent = await translate(segs[i], to(), x => t.textContent = x); b.remove(); }
    catch (e) { t.textContent = trError(e); b.disabled = false; throw e; }
  }
  function add(n) {
    for (const end = Math.min(segs.length, shown + n); shown < end; shown++) {
      const d = document.createElement('div'), i = shown; d.className = 'seg';
      d.innerHTML = `<div class="o ${lang === 'ar' ? 'arp' : ''}" lang="${lang}">${prose(segs[i])}</div>${need ? `<button class="link" style="justify-self:start">${trLabel()}</button>` : ''}`;
      const b = $('button', d); if (b) b.onclick = () => tr(d, i, b).catch(() => {}); box.append(d);
    }
    more.innerHTML = shown < segs.length ? `<button class="btn soft">${L('Weiterlesen', 'Read on')} (${segs.length - shown})</button>` : '';
    const m = $('button', more); if (m) m.onclick = () => add(5);
  }
  add(first);
  return { all: async () => { for (const [i, d] of $$('.seg', box).entries()) { const b = $(':scope>button', d); if (b) await tr(d, i, b); } }, need };
}
const block = (host, text, lang, o) => { const d = document.createElement('div'); host.append(d); return textBlock(d, text, lang, o); };

async function tafsir(el, s, a, v) {
  const k = S.set.book || 'mk';
  el.innerHTML = `<div class="chips scroll" role="group" aria-label="Tafsir" style="padding-top:20px">${BOOKS.map(b => `<button class="chip" data-b="${b[0]}" aria-pressed="${b[0] === k}">${esc(L(b[1], b[2]))}</button>`).join('')}</div><div id="tx">${wait()}</div>`;
  $$('[data-b]', el).forEach(b => b.onclick = () => { S.set.book = b.dataset.b; save(); tafsir(el, s, a, v); });
  $('[aria-pressed=true]', el).scrollIntoView({ block: 'nearest', inline: 'center' });
  const x = $('#tx', el);
  try {
    if (k === 'mk') {
      const ar = (await rows('mka', s, a))[0]; x.innerHTML = `<div class="src"><h2>${L('Kurz erklärt', 'In short')}</h2><span class="mute small">al-Muchtasar fi t-Tafsir</span></div>`;
      if (v.md && to() === 'de') { const p = document.createElement('div'); p.className = 'seg'; p.innerHTML = `<p style="font-size:19px;max-width:62ch">${esc(v.md)}</p><p class="note">Deutsche Fassung von Claude aus der englischen Ausgabe, nicht redaktionell geprüft.</p>`; x.append(p); }
      if (v.m) block(x, v.m, 'en'); if (ar) block(x, ar.t, 'ar'); return;
    }
    const r = await rows(k, s, a), lang = BOOKS.find(b => b[0] === k)[3];
    if (!r.length) { x.innerHTML = `<p class="note" style="padding:24px 0">${L('Dieses Werk hat zu diesem Vers keinen eigenen Eintrag.', 'This work has no separate entry for this verse.')}</p>`; return; }
    x.innerHTML = '';
    for (const g of r) {
      const h = document.createElement('div'); h.className = 'src'; h.innerHTML = `<h2>${esc(bookName(k))}, ${range(g)}</h2>`; x.append(h);
      const t = block(x, g.t, lang);
      if (t.need) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = L('Sichtbaren Text übersetzen', 'Translate visible text'); b.onclick = async () => { b.disabled = true; await t.all().catch(() => {}); b.disabled = false; }; h.append(b); }
    }
    if (lang !== to()) x.insertAdjacentHTML('beforeend', `<p class="note" style="padding-top:14px">${L('Übersetzungen erstellt Claude beim Antippen. Sie helfen beim Verstehen, sind aber keine geprüfte Ausgabe; maßgeblich ist der Originaltext.', 'Claude makes the translations when you tap. They help understanding but are not a reviewed edition; the original text decides.')}</p>`);
  } catch { x.innerHTML = fail(); }
}
async function context(el, s, a) {
  const [en, ar] = await Promise.all([rows('wae', s, a), rows('wa', s, a)]);
  el.innerHTML = `<div class="src"><h2>${L('Anlass der Offenbarung', 'Occasion of revelation')}</h2><span class="mute small">al-Wahidi, Asbab an-Nuzul</span></div>`;
  if (!en.length && !ar.length) { el.insertAdjacentHTML('beforeend', `<p style="max-width:62ch">${L(`Al-Wahidi überliefert zu diesem Vers keinen besonderen Anlass. ${sName(s)} gilt als ${surah(s)[5] ? 'medinensische' : 'mekkanische'} Sure.`, `Al-Wahidi reports no particular occasion for this verse. ${sName(s)} is counted as a ${surah(s)[5] ? 'Medinan' : 'Meccan'} surah.`)}</p><p style="padding-top:18px"><button class="btn soft">${L('Im Tafsir von Ibn Kathir nachlesen', 'Look it up in Ibn Kathir')}</button></p>`); $('button', el).onclick = () => { S.set.book = to() === 'en' ? 'ike' : 'ik'; save(); $('[data-t=tafsir]').click(); }; return; }
  for (const g of en) block(el, g.t, 'en'); 
  for (const g of ar) { const d = document.createElement('details'); d.innerHTML = `<summary>${L('Arabischer Originaltext', 'Arabic original')}</summary>`; if (!en.length) d.open = true; el.append(d); block(d, g.t, 'ar'); }
}
async function hadith(el, s, a, v) {
  const r = await rows('hd', s, a);
  el.innerHTML = `<div class="src"><h2>${r.length ? L(`${r.length} ${r.length === 1 ? 'Hadith' : 'Hadithe'} zu diesem Vers`, `${r.length} hadith${r.length === 1 ? '' : 's'} on this verse`) : L('Kein direkter Hadith gefunden', 'No direct hadith found')}</h2></div><p class="note">${r.length ? L('Diese Überlieferungen zitieren den Vers oder nennen ihn ausdrücklich. Als schwach eingestufte sind ausgelassen.', 'These narrations quote the verse or name it. Those graded weak are left out.') : L('In den sieben durchsuchten Sammlungen zitiert keine als gesund oder gut eingestufte Überlieferung diesen Vers. Ibn Kathir führt in seinem Tafsir oft weitere an.', 'In the seven collections searched, no narration graded sound or good quotes this verse. Ibn Kathir often cites more in his tafsir.')}</p>`;
  if (!r.length) { el.insertAdjacentHTML('beforeend', `<p style="padding-top:16px"><button class="btn soft">Ibn Kathir</button></p>`); $('button', el).onclick = () => { S.set.book = to() === 'en' ? 'ike' : 'ik'; save(); $('[data-t=tafsir]').click(); }; }
  for (const h of r) {
    const d = document.createElement('article'); d.className = 'hd';
    d.innerHTML = `<div class="meta"><b>${esc(L(...HC[h.c]))}, Nr. ${h.n}</b><span class="mute small">${esc(h.bk)}</span></div>${h.g ? `<span class="mute small">${L('Einstufung', 'Grading')}: ${esc(h.g)}</span>` : ''}<div class="b"></div><details><summary>${L('Arabischer Text', 'Arabic text')}</summary><div class="arp">${esc(h.ar)}</div></details><div class="cx"><button class="link">${L('Kontext erklären', 'Explain the context')}</button></div>`;
    el.append(d); block($('.b', d), h.e, 'en', { first: 9 });
    $('.cx button', d).onclick = async e => {
      const c = $('.cx', d); c.innerHTML = `<div class="taf">${L('Claude liest die Quellen …', 'Claude is reading the sources …')}</div>`; const out = $('.taf', c);
      try {
        const [w, k] = await Promise.all([rows('wae', s, a), rows('ike', s, a)]);
        const t = await explain(`Explain in ${to() === 'de' ? 'German' : 'English'}, in 4 to 7 plain sentences, the context of the hadith below and how it relates to Quran ${s}:${a}. Use ONLY the sources given. If they do not say when or why something happened, say so. No rulings, no opinion of your own. Name the source for each point (al-Wahidi, Ibn Kathir or the hadith itself). No headings, no markdown.\n\nVERSE: ${v.en}\n\nHADITH (${h.c} ${h.n}): ${h.e.slice(0, 5000)}\n\nAL-WAHIDI: ${w.map(x => x.t).join('\n').slice(0, 5000) || 'no entry'}\n\nIBN KATHIR: ${k.map(x => x.t).join('\n').slice(0, 9000) || 'no entry'}`, x => out.textContent = x);
        out.textContent = t; c.insertAdjacentHTML('beforeend', `<p class="note" style="padding-top:6px">${L('Zusammenfassung von Claude aus Hadith, al-Wahidi und Ibn Kathir.', 'Summary by Claude from the hadith, al-Wahidi and Ibn Kathir.')}</p>`);
      } catch (e) { out.textContent = trError(e); }
    };
  }
}
const ST = { w: ['Von den meisten Gelehrten als Abrogation anerkannt', 'Accepted as abrogation by most scholars'], s: ['Unter Gelehrten umstritten: Viele sehen keinen Widerspruch oder nur eine Einschränkung', 'Disputed among scholars: many see no conflict, or only a restriction'], x: ['Schwache Ansicht, von at-Tabari und anderen zurückgewiesen', 'Weak view, rejected by at-Tabari and others'] };
async function naskh(el, s, a) {
  const key = `${s}:${a}`, from = META.naskh.filter(c => c.f === key), tos = META.naskh.filter(c => c.t.includes(key)), ex = await rows('nx', s, a);
  const card = async k => { const [x, y] = k.split(':').map(Number), v = (await verses(x, y, y))[0]; return `<a href="#vers-${x}-${y}"><b>${esc(ref(x, y))}</b><div class="ar" style="font-size:22px;line-height:1.9;max-height:9em;overflow:hidden">${esc(v.u)}</div><p>${esc(pick(deOf(v), v.en))}</p></a>`; };
  const ev = c => { const b = [...new Set(Object.values(c.ev).flat())]; return b.length ? `<p class="small">${L('Dieser Zusammenhang wird genannt bei', 'This link is mentioned by')}: ${b.map(bookName).map(esc).join(', ')}</p>` : ''; };
  let h = '';
  for (const c of from) h += `<div class="nk from"><h2>${L('Dieser Vers wird als abrogiert genannt', 'This verse is named as abrogated')}</h2><p>${L(...ST[c.st])}.</p><div class="pair">${(await Promise.all(c.t.map(card))).join('')}</div>${ev(c)}</div>`;
  if (tos.length) h += `<div class="nk"><h2>${L('Dieser Vers wird als abrogierend genannt für', 'This verse is named as abrogating')}</h2><div class="pair">${(await Promise.all(tos.slice(0, 24).map(async c => (await card(c.f)).replace('</a>', `<p class="small mute">${L(...ST[c.st])}</p></a>`)))).join('')}</div></div>`;
  if (!h) h = `<div class="nk"><h2>${ex.length ? L('Kein fester Eintrag, aber Naskh wird im Tafsir erwähnt', 'No fixed entry, but the tafsir mentions abrogation') : L('Keine Abrogation überliefert', 'No abrogation reported')}</h2><p style="max-width:62ch">${ex.length ? L('Die Stellen unten sprechen über Abrogation (Naskh). Sie können sich auch auf einen Nachbarvers oder einen anderen Text beziehen.', 'The passages below discuss abrogation (naskh). They may also refer to a neighbouring verse or another text.') : L('In den acht durchsuchten Tafsir-Ausgaben steht zu diesem Vers kein Hinweis auf Abrogation (Naskh).', 'The eight tafsir editions searched mention no abrogation (naskh) for this verse.')}</p></div>`;
  el.innerHTML = `<div style="padding-top:22px">${h}</div>`;
  if (ex.length) el.insertAdjacentHTML('beforeend', `<h2 style="margin-top:28px">${L('Belegstellen', 'Passages')}</h2>`);
  for (const g of ex) { const d = document.createElement('div'); d.innerHTML = `<div class="src"><h3>${esc(bookName(g.k))}</h3><span class="mute small">${range(g)}</span></div>`; el.append(d); g.x.forEach(t => block(d, t, ['ike', 'mq'].includes(g.k) ? 'en' : 'ar')); }
  el.insertAdjacentHTML('beforeend', `<p class="note" style="padding-top:18px">${L('Ob und wie weit ein Vers abrogiert ist, wird unter Gelehrten diskutiert. Leiten Sie daraus keine eigenen Rechtsurteile ab, sondern fragen Sie Fachleute.', 'Whether and how far a verse is abrogated is debated among scholars. Do not derive rulings from this; ask someone qualified.')}</p>`);
}
async function qiraat(el, s, a, v) {
  const [q, n] = await Promise.all([rows('qr', s, a), rows('qn', s, a)]), r = q[0]?.r || [], by = new Map();
  for (const [k, t, d, u] of r) by.set(k, { t: t.split(' '), d, u });
  const same = Object.keys(RIW).filter(k => k !== 'hafs' && !by.has(k));
  const farsh = [...by.values()].some(x => x.u.includes(0));
  el.innerHTML = `<div class="src"><h2>${farsh ? L('Hier weichen Lesarten im Wort ab', 'Readings differ in a word here') : by.size ? L('Nur Unterschiede in der Aussprache', 'Differences in pronunciation only') : L('Alle acht Überlieferungen stimmen überein', 'All eight transmissions agree')}</h2></div>
  <div class="rw"><h3>${RIW.hafs[0]}</h3><div class="ar">${esc(v.u)}</div>${same.length ? `<p class="mute small">${L('Ebenso', 'Likewise')}: ${same.map(k => esc(RIW[k][0])).join(', ')}</p>` : ''}</div>
  ${[...by].map(([k, x]) => `<div class="rw"><h3>${esc(RIW[k][0])}</h3><div class="ar" style="font-family:${RIW[k][1]},Hafs,serif">${x.t.map((w, i) => { const j = x.d.indexOf(i); return j < 0 ? esc(w) : `<span class="${x.u[j] ? 'hs' : 'hl'}">${esc(w)}</span>`; }).join(' ')}</div></div>`).join('')}
  <p class="note" style="padding-top:14px">${L('Rot unterstrichen: abweichende Wortform. Türkis: Unterschied in Aussprache oder Schreibung, etwa bei Hamza, Dehnung oder Neigung des Vokals. Die Einteilung ist automatisch erstellt. Texte: König-Fahd-Komplex, Medina.', 'Underlined in red: different word form. Turquoise: difference in pronunciation or spelling, such as hamza, lengthening or vowel inclination. The split was made automatically. Texts: King Fahd Complex, Medina.')}</p>`;
  if (n.length) { el.insertAdjacentHTML('beforeend', `<div class="src"><h2>${L('Anmerkungen zu den Lesarten', 'Notes on the readings')}</h2><span class="mute small">al-Mausuʿa al-Qurʾaniyya</span></div>`); n.forEach(g => block(el, g.t, 'ar')); }
}
const TABS = { tafsir: ['Tafsir', 'Tafsir', tafsir], woerter: ['Wort für Wort', 'Word by word', wordTab], kontext: ['Kontext', 'Context', context], hadith: ['Hadith', 'Hadith', hadith], naskh: ['Abrogation', 'Abrogation', naskh], lesarten: ['Lesarten', 'Readings', qiraat] };
export async function versePage(m, s, a, tab) {
  m.innerHTML = `<div class="wrap">${wait()}</div>`;
  await loadOwn(s); const v = (await verses(s, a, a))[0], N = surah(s)[4], x = v.x; tab ||= S.set.tab || 'tafsir';
  const cnt = { hadith: x[1] || '', kontext: '', naskh: x[2] ? '!' : '', lesarten: x[3] || '' };
  const go = d => a + d >= 1 && a + d <= N ? `#vers-${s}-${a + d}` : a + d < 1 ? (s > 1 ? `#vers-${s - 1}-${surah(s - 1)[4]}` : '') : s < 114 ? `#vers-${s + 1}-1` : '';
  const nav = (d, i, t) => go(d) ? `<a class="ic" href="${go(d)}" aria-label="${t}">${ic(i)}</a>` : '<span class="ic"></span>';
  m.innerHTML = `<div class="vhero"><div class="in"><div class="vtop"><a class="btn white" style="min-height:44px" href="#sure-${s}">${ic('left')}${esc(sName(s))}</a><span style="display:flex;align-items:center">${nav(-1, 'left', L('Vorheriger Vers', 'Previous verse'))}<b>${L('Vers', 'Verse')} ${s}:${a}</b>${nav(1, 'right', L('Nächster Vers', 'Next verse'))}</span></div>
  <div class="ar" lang="ar" data-ay="${s}:${a}">${esc(v.u)} <span class="vnum" style="color:#5ee3da">${arNum(a)}</span></div>${META.audio?.includes(s) ? `<div class="vplay"><button class="btn white" id="pl">${ic('play')}${L('Anhören', 'Listen')}</button>${recSelect()}<button class="btn white" id="lu">${ic('loop')}${L('Schleife', 'Loop')}</button></div>` : ''}<div class="tr"><div id="vde"></div><div><p lang="en">${esc(v.en)}</p><p class="by">Saheeh International</p></div></div></div></div>
  <div class="tabs"><div role="tablist">${Object.entries(TABS).map(([k, t]) => `<button role="tab" data-t="${k}" aria-selected="${k === tab}">${L(t[0], t[1])}${cnt[k] ? ` <span style="color:var(--red)">${cnt[k]}</span>` : ''}</button>`).join('')}</div></div><div class="wrap" id="tb" style="padding-top:0"></div>`;
  $('#pl', m)?.addEventListener('click', e => play(s, a, e.currentTarget)); $('#lu', m)?.addEventListener('click', () => loopSheet(s, a, a)); $('#rc', m)?.addEventListener('change', e => { stopAudio(); S.set.rec = e.target.value; save(); });
  const german = () => { const o = ownOf(v), mine = o && S.set.tr !== 'be', d = $('#vde', m);
    d.innerHTML = `<p lang="de">${esc(deOf(v))}</p><p class="by">${mine ? L('Eigene Übersetzung von Claude', 'Own translation by Claude') : 'Bubenheim & Elyas'}</p><button class="link" id="vt">${mine ? L('Fassung von Bubenheim & Elyas', 'Show Bubenheim & Elyas') : o ? L('Eigene Übersetzung zeigen', 'Show own translation') : L('Mit Kontext neu übersetzen', 'Translate anew with context')}</button>`;
    $('#vt', d).onclick = async e => { if (o) { S.set.tr = mine ? 'be' : 'cl'; save(); return german(); } const b = e.currentTarget; b.disabled = true; b.textContent = L('Claude übersetzt …', 'Claude is translating …');
      try { await makeOwn(s, [a]); S.set.tr = 'cl'; save(); german(); } catch (x) { if (x?.code !== "handoff") console.error(x); toast(trError(x)); german(); } }; };
  german();
  const show = async k => { S.set.tab = k; save(); $$('[data-t]', m).forEach(b => b.setAttribute('aria-selected', b.dataset.t === k)); const t = $('#tb', m), d = document.createElement('div'); t.replaceChildren(d); d.innerHTML = wait(); try { await TABS[k][2](d, s, a, v); } catch (e) { console.error(e); d.innerHTML = fail(); } };
  $$('[data-t]', m).forEach(b => b.onclick = () => show(b.dataset.t)); await show(tab);
}
