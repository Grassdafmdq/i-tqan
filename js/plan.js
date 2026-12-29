// Daily learning plan, Khatma plan, reading by mushaf page.
import { S, L, deOf, $, $$, esc, META, save, sName, surah, sMean, verses, units, done, juzOf, curJuz, due, today, addDays, loadOwn, streak } from './core.js';
import { ic, bar, toast, wait, fail, arNum } from './ui.js';
import { startLesson, practise } from './lesson.js';
import { colour, wordRow, wordData, bindWords, legend } from './words.js';

const gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const day = d => new Date(d + 'T12:00').toLocaleDateString(S.set.lang === 'en' ? 'en-GB' : 'de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
const PAGES = 604;

/* ---------- learning plan: juz 30 down to lp.j, finished by lp.end ---------- */
const span = j => { const o = []; for (let k = 30; k >= j; k--) o.push(...units(k)); return o; };
/** today's share; it is fixed when the day begins so that it does not grow while learning */
export function learnToday() {
  const p = S.lp; if (!p) return null; const all = span(p.j), n = all.filter(done).length;
  if (p.d !== today()) { p.d = today(); p.n0 = n; p.t = Date.now(); save(); }
  const left = Math.max(1, gap(today(), p.end) + 1), quota = Math.ceil((all.length - p.n0) / left);
  return { all, n, left, quota, now: Math.max(0, n - p.n0), late: today() > p.end, fin: n === all.length, next: all.find(u => !done(u)) };
}
export function khatmaToday() {
  const k = S.kh; if (!k) return null;
  if (k.d !== today()) { k.d = today(); k.p0 = k.p; k.t = Date.now(); save(); }
  const left = Math.max(1, gap(today(), k.end) + 1), quota = Math.ceil((PAGES - k.p0) / left), full = gap(k.start, k.end) + 1, should = Math.round(PAGES * Math.min(1, gap(k.start, today()) / full));
  return { left, quota, now: k.p - k.p0, diff: k.p0 - should, fin: k.p >= PAGES };
}
const n1 = (n, a, b, c, d) => L(n === 1 ? `1 ${a}` : `${n} ${b}`, n === 1 ? `1 ${c}` : `${n} ${d}`);
const opts = (l, v) => l.map(([x, t]) => `<option value="${x}" ${x === v ? 'selected' : ''}>${t}</option>`).join('');
const DAYS = () => [[30, L('30 Tage', '30 days')], [60, L('60 Tage', '60 days')], [90, L('3 Monate', '3 months')], [180, L('6 Monate', '6 months')], [365, L('1 Jahr', '1 year')], [730, L('2 Jahre', '2 years')], [0, L('Eigenes Datum', 'Own date')]];
const dateField = (id, def) => `<label>${L('Dauer', 'Duration')}<select id="${id}">${opts(DAYS(), def)}</select></label><label id="${id}w" hidden>${L('Fertig bis', 'Finished by')}<input type="date" id="${id}d" min="${addDays(1)}" value="${addDays(def)}"></label>`;
const bindDate = id => $('#' + id).onchange = e => $(`#${id}w`).hidden = +e.target.value !== 0;
const readDate = id => +$('#' + id).value ? addDays(+$('#' + id).value - 1) : $(`#${id}d`).value > today() ? $(`#${id}d`).value : null;

export function planView(m, edit) {
  const P = learnToday(), K = khatmaToday(), D = due(), k = S.kh, again = e => { const y = scrollY; planView(m, e); scrollTo(0, y); };
  const jt = j => L(`Dschuz ${j}`, `Juz ${j}`), week = Array.from({ length: 7 }, (_, i) => addDays(i - 6));
  const learnForm = () => `<p>${L('Wählen Sie ein Ziel. Die App teilt den Stoff auf die Tage auf und rechnet neu, wenn ein Tag ausfällt.', 'Choose a goal. The app spreads the material over the days and recalculates when you miss one.')}</p>
    <div class="grid" style="margin:18px 0"><label>${L('Auswendig lernen', 'Memorise')}<select id="lj">${opts([30, 29, 28, 27, 26, 25, 20, 15, 10, 5, 1].map(j => [j, j === 30 ? L('Dschuz ʿAmma', 'Juz Amma') : j === 1 ? L('den ganzen Koran', 'the whole Quran') : L(`Dschuz 30 bis ${j}`, `Juz 30 to ${j}`)]), S.lp?.j ?? 30)}</select></label>${dateField('ld', 90)}</div><p class="note" id="lp" style="margin-bottom:16px"></p>
    <div class="chips"><button class="btn red" id="ls">${L('Tagesplan erstellen', 'Create daily plan')}</button>${S.lp ? `<button class="btn soft" data-back>${L('Abbrechen', 'Cancel')}</button>` : ''}</div>`;
  const learn = () => P.fin ? `<h3>${L('Ziel erreicht. Alles sitzt.', 'Goal reached. It all sits.')}</h3><p style="margin:8px 0 16px">${L('Halten Sie es mit den täglichen Wiederholungen frisch oder setzen Sie ein neues Ziel.', 'Keep it fresh with the daily reviews or set a new goal.')}</p><button class="btn soft" id="le">${L('Neues Ziel', 'New goal')}</button>`
    : `<p class="pbig"><b>${Math.min(P.now, P.quota)}</b> ${L('von', 'of')} ${P.quota}</p><p>${L(P.quota === 1 ? 'neuer Abschnitt heute' : 'neue Abschnitte heute', P.quota === 1 ? 'new part today' : 'new parts today')}</p>${bar(Math.min(1, P.now / P.quota))}
    <div class="chips" style="margin:18px 0">${P.now < P.quota ? `<button class="btn red" id="lg">${L('Weiterlernen', 'Learn')}: ${esc(sName(P.next.s))} ${P.next.a}–${P.next.b}</button>` : `<button class="btn soft" id="lg">${L('Heute geschafft. Noch einen Abschnitt?', 'Done for today. One more part?')}</button>`}</div>
    <p class="note">${P.late ? L('Das Zieldatum ist vorbei. Setzen Sie es neu, dann wird der Rest wieder aufgeteilt.', 'The target date has passed. Set a new one and the rest is spread again.') : L(`${S.lp.j === 30 ? 'Dschuz ʿAmma' : S.lp.j === 1 ? 'Der ganze Koran' : `Dschuz 30 bis ${S.lp.j}`} bis zum ${day(S.lp.end)}: ${P.n} von ${P.all.length} Abschnitten gelernt, noch ${n1(P.left, 'Tag', 'Tage', 'day', 'days')}.`, `${S.lp.j === 1 ? 'The whole Quran' : S.lp.j === 30 ? 'Juz Amma' : `Juz 30 to ${S.lp.j}`} by ${day(S.lp.end)}: ${P.n} of ${P.all.length} parts learned, ${n1(P.left, 'Tag', 'Tage', 'day', 'days')} left.`)}</p><button class="link" id="le">${L('Ziel ändern', 'Change goal')}</button>`;
  const khForm = () => `<p>${L('Den ganzen Koran einmal lesen, Seite für Seite wie im Mushaf von Medina mit 604 Seiten.', 'Read the whole Quran once, page by page as in the Medina mushaf with 604 pages.')}</p><div class="grid" style="margin:18px 0">${dateField('kd', 30)}<label>${L('Beginnen auf Seite', 'Start on page')}<input type="number" inputmode="numeric" id="kp" min="1" max="604" value="${k && k.p < PAGES ? k.p + 1 : 1}"></label></div><p class="note" id="kn" style="margin-bottom:16px"></p>
    <div class="chips"><button class="btn red" id="ks">${L('Khatma beginnen', 'Start khatma')}</button>${k ? `<button class="btn soft" data-back>${L('Abbrechen', 'Cancel')}</button>` : ''}</div>`;
  const kh = () => K.fin ? `<h3>${L('Khatma vollendet. Möge Allah es annehmen.', 'Khatma complete. May Allah accept it.')}</h3><p style="margin:8px 0 16px">${L(`${k.r || 1}. Durchgang abgeschlossen.`, `Round ${k.r || 1} finished.`)}</p><button class="btn red" id="ke">${L('Neue Khatma beginnen', 'Start a new khatma')}</button>`
    : `<p class="pbig"><b>${Math.min(K.now, K.quota)}</b> ${L('von', 'of')} ${K.quota}</p><p>${L(K.quota === 1 ? 'Seite heute' : 'Seiten heute', K.quota === 1 ? 'page today' : 'pages today')}</p>${bar(Math.min(1, K.now / K.quota))}
    <div class="chips" style="margin:18px 0"><a class="btn ${K.now < K.quota ? 'red' : 'soft'}" href="#seite-${k.p + 1}">${K.now < K.quota ? L('Weiterlesen ab Seite', 'Read on from page') : L('Heute geschafft. Weiter mit Seite', 'Done for today. Continue with page')} ${k.p + 1}</a></div>
    <p class="note">${L(`${k.p} von ${PAGES} Seiten gelesen, Ziel ${day(k.end)}.`, `${k.p} of ${PAGES} pages read, goal ${day(k.end)}.`)} ${K.diff <= -1 ? L(`Sie liegen ${n1(-K.diff, 'Seite', 'Seiten', '', '')} zurück; der Tagesanteil ist schon angepasst.`, `You are ${n1(-K.diff, '', '', 'page', 'pages')} behind; the daily share is already adjusted.`) : K.diff > 0 ? L(`Sie liegen ${n1(K.diff, 'Seite', 'Seiten', '', '')} vorn.`, `You are ${n1(K.diff, '', '', 'page', 'pages')} ahead.`) : L('Sie liegen im Plan.', 'You are on schedule.')}</p><button class="link" id="ke">${L('Plan ändern', 'Change plan')}</button>`;
  m.innerHTML = `<div class="wrap"><h1 style="margin-bottom:26px">${L('Ihr Plan', 'Your plan')}</h1><div class="plans"><section class="pcard"><h2>${L('Tagesplan zum Auswendiglernen', 'Daily memorising plan')}</h2>${P && edit !== 'l' ? learn() : learnForm()}</section><section class="pcard"><h2>${L('Khatma-Plan', 'Khatma plan')}</h2>${K && edit !== 'k' ? kh() : khForm()}</section></div>
  <section style="margin-top:44px"><h2>${L('Heute wiederholen', 'Review today')}</h2>${D.length ? `<ul class="rows">${D.map(d => `<li><button class="row" style="grid-template-columns:minmax(0,1fr) auto" data-r="${d.id}"><span><b style="font-weight:500">${esc(sName(d.s))}</b> ${d.a}–${d.b}<br><span class="mute small">${L('zuletzt', 'last')} ${d.x.r} %</span></span><span style="width:22px">${ic('right')}</span></button></li>`).join('')}</ul>` : `<p class="mute">${L('Heute ist nichts fällig.', 'Nothing is due today.')}</p>`}</section>
  <section><h2>${L('Diese Woche', 'This week')}</h2><div class="week">${week.map(d => `<div class="${S.log[d] ? 'on' : ''}"><i>${S.log[d] ? ic('check') : ''}</i>${new Date(d + 'T12:00').toLocaleDateString(S.set.lang, { weekday: 'short' })}</div>`).join('')}</div><p class="note" style="margin-top:12px">${L('Ein Haken steht für einen Tag, an dem Sie gelernt oder gelesen haben.', 'A tick marks a day on which you learned or read.')}</p></section></div>`;
  $$('[data-back]').forEach(b => b.onclick = () => again());
  $$('[data-r]').forEach(b => b.onclick = () => { const d = D.find(x => x.id === b.dataset.r); practise({ s: d.s, a: d.a, b: d.b, id: d.id }); });
  $('#le')?.addEventListener('click', () => again('l')); $('#ke')?.addEventListener('click', () => again('k'));
  $('#lg')?.addEventListener('click', () => startLesson(P.next));
  if ($('#ls')) {
    const calc = () => { const e = readDate('ld'), all = span(+$('#lj').value), r = all.filter(u => !done(u)), v = r.reduce((n, u) => n + u.b - u.a + 1, 0); if (!e) return $('#lp').textContent = ''; const d = gap(today(), e) + 1;
      $('#lp').textContent = L(`Noch ${v} Verse in ${n1(r.length, 'Abschnitt', 'Abschnitten', '', '')}. Das sind etwa ${(v / d).toLocaleString('de', { maximumFractionDigits: 1 })} Verse am Tag, dazu die Wiederholungen.`, `${v} verses in ${n1(r.length, '', '', 'part', 'parts')} to go. That is about ${(v / d).toLocaleString('en', { maximumFractionDigits: 1 })} verses a day, plus reviews.`); };
    bindDate('ld'); for (const i of ['lj', 'ld', 'ldd']) $('#' + i).addEventListener('change', calc); calc();
    $('#ls').onclick = () => { const end = readDate('ld'); if (!end) return toast(L('Bitte ein Datum in der Zukunft wählen.', 'Please choose a date in the future.')); S.lp = { t: Date.now(), j: +$('#lj').value, start: today(), end }; save(); again(); };
  }
  if ($('#ks')) {
    const from = () => Math.min(PAGES, Math.max(1, Math.round(+$('#kp').value) || 1)), calc = () => { const e = readDate('kd'); if (!e) return $('#kn').textContent = ''; const q = Math.ceil((PAGES - from() + 1) / (gap(today(), e) + 1)); $('#kn').textContent = L(`Das sind ${n1(q, 'Seite', 'Seiten', '', '')} am Tag${q >= 5 ? `, zum Beispiel ${Math.ceil(q / 5)} nach jedem Gebet` : ''}.`, `That is ${n1(q, '', '', 'page', 'pages')} a day${q >= 5 ? `, for example ${Math.ceil(q / 5)} after each prayer` : ''}.`); };
    bindDate('kd'); for (const i of ['kd', 'kdd', 'kp']) $('#' + i).addEventListener('input', calc); calc();
    $('#ks').onclick = () => { const end = readDate('kd'); if (!end) return toast(L('Bitte ein Datum in der Zukunft wählen.', 'Please choose a date in the future.')); const p = from() - 1; S.kh = { t: Date.now(), start: today(), end, p, d: today(), p0: p, r: (k?.r || 1) + (k?.p >= PAGES ? 1 : 0) };
      // when starting in the middle, the schedule counts only the remaining pages
      if (p) S.kh.start = addDays(-Math.round((gap(today(), end) + 1) * p / (PAGES - p || 1))); save(); again(); };
  }
}

/* ---------- one mushaf page ---------- */
export async function pageView(m, n) {
  m.innerHTML = `<div class="wrap">${wait()}</div>`; const [s0, a0] = META.pages[n - 1], e = META.pages[n] || [115, 1], set = S.set, parts = [];
  for (let s = s0; s <= Math.min(114, e[0]); s++) { const a = s === s0 ? a0 : 1, b = s === e[0] ? e[1] - 1 : surah(s)[4]; if (b >= a) parts.push([s, a, b]); }
  let data, D = new Map(); try { data = await Promise.all(parts.map(async p => { await loadOwn(p[0]); D.set(p[0], await wordData(...p)); return verses(...p); })); } catch { m.innerHTML = `<div class="wrap">${fail()}</div>`; return; }
  const vs = data.flat(), kh = S.kh && S.kh.p < PAGES && S.kh.p + 1 === n;
  const ar = v => { const d = D.get(v.s); return set.wbw ? wordRow(v, d.W.get(v.a), set.tj ? d.T.get(v.a) : '') : (set.tj ? colour(v.u, d.T.get(v.a)) : esc(v.u)) + ` <a class="vnum" href="#vers-${v.s}-${v.a}">${arNum(v.a)}</a> `; };
  const wrap = l => set.wbw ? l.map(ar).join('') : `<div class="ar mush" lang="ar">${l.map(ar).join('')}</div>`;
  m.innerHTML = `<div class="wrap"><div class="head"><div><a class="link" href="#plan">${L('Khatma-Plan', 'Khatma plan')}</a><h1>${L('Seite', 'Page')} ${n}</h1><p class="mute">${parts.map(p => esc(sName(p[0]))).join(', ')} · ${L('Dschuz', 'Juz')} ${juzOf(s0, a0)}</p></div></div>
  <div class="tools"><div class="chips scroll">${[['tj', 'Tadschwid-Farben', 'Tajweed colours'], ['wbw', 'Wort für Wort', 'Word by word'], ['de', 'Deutsch', 'German'], ['en', 'Englisch', 'English']].map(([k, d, x]) => `<button class="chip" data-k="${k}" aria-pressed="${!!set[k]}">${L(d, x)}</button>`).join('')}</div></div>${set.tj ? legend() : ''}
  ${data.map((l, i) => { const [s, a] = parts[i]; return `${a === 1 ? `<div class="ptitle"><b>${esc(sName(s))}</b><span class="arn" lang="ar">${esc(surah(s)[1])}</span></div>${s !== 1 && s !== 9 ? '<div class="ar bas" lang="ar">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>' : ''}` : ''}${wrap(l)}`; }).join('')}
  ${set.de || set.en ? `<div class="ptr">${vs.map(v => `<div><a class="num" href="#vers-${v.s}-${v.a}">${v.s}:${v.a}</a><div>${set.de ? `<p lang="de">${esc(deOf(v))}</p>` : ''}${set.en ? `<p class="mute" lang="en">${esc(v.en)}</p>` : ''}</div></div>`).join('')}</div>` : ''}
  <div class="pfoot">${n > 1 ? `<a class="btn soft" href="#seite-${n - 1}">${L('Zurück', 'Back')}</a>` : '<span></span>'}${kh ? `<button class="btn red" id="pg">${ic('check')}${n < PAGES ? L('Gelesen, weiter', 'Read, next') : L('Gelesen, Khatma beenden', 'Read, finish khatma')}</button>` : n < PAGES ? `<a class="btn" href="#seite-${n + 1}">${L('Nächste Seite', 'Next page')}</a>` : ''}</div></div>`;
  bindWords(m, vs, D);
  $$('[data-k]', m).forEach(b => b.onclick = () => { set[b.dataset.k] = !set[b.dataset.k]; save(); const y = scrollY; pageView(m, n).then(() => scrollTo(0, y)); });
  const pg = $('#pg'); if (pg) pg.onclick = () => { khatmaToday(); S.kh.p = n; S.kh.t = Date.now(); S.log[today()] ||= 1; save(); const k = khatmaToday(); if (k.now === k.quota && !k.fin) toast(L('Tagesziel gelesen', 'Daily share read')); location.hash = n < PAGES ? `seite-${n + 1}` : 'plan'; };
}
