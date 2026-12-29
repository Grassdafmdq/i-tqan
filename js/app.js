// Views and routing.
import { S, L, deOf, ownOf, loadOwn, $, $$, esc, META, boot, connect, save, surah, sName, sMean, verses, range, json, juzOf, plan, units, done, partDone, unitOpen, partOpen, juzDone, juzOpen, curJuz, nextUnit, due, streak, today, addDays, mastered, versesTotal, PASS_R } from './core.js';
import { ic, starPath, star, bar, toast, fail, wait, pick, arNum, sheet, closeSheet } from './ui.js';
import { play, stopAudio, follow, loopSheet, recSelect, recName } from './player.js';
import { colour, wordRow, wordData, bindWords, legend } from './words.js';
import { startPwa, appSection, bindApp, hasOffline, saveOffline } from './pwa.js';
import { ALL } from './reciters.js';
import { planView, pageView, learnToday, khatmaToday } from './plan.js';
import { versePage, RIW } from './verse.js';
import { startLesson, practise, close as closeLesson } from './lesson.js';

const main = $('#main'); let sel = null, jv = null, query = '';
const NAV = [['weg', 'path', 'Lernweg', 'Path'], ['plan', 'cal', 'Plan', 'Plan'], ['lesen', 'read', 'Lesen', 'Read'], ['ueben', 'mic', 'Üben', 'Practise'], ['fortschritt', 'prog', 'Fortschritt', 'Progress']];
function nav(cur) { $('#nav').innerHTML = `<img src="icon-192.png" width="60" height="60" alt="Itqan">` + NAV.map(([id, i, de, en]) => `<a href="#${id}" ${id === cur ? 'aria-current="page"' : ''}>${ic(i)}${L(de, en)}</a>`).join(''); }
const pc = x => Math.round(x * 100) + ' %';
const vv = n => n === 1 ? L('1 Vers', '1 verse') : L(`${n} Verse`, `${n} verses`);

/* ---------- path: the mosaic ---------- */
function mosaic(j) {
  const P = plan(j), cols = P.length > 24 ? 7 : P.length > 12 ? 5 : P.length > 6 ? 4 : Math.max(2, P.length > 4 ? 3 : P.length), R = Math.ceil(P.length / cols);
  let t = '', full = '';
  for (let y = -1; y <= R; y++) for (let x = -1; x <= cols; x++) full += `<path d="${starPath(x + .5, y + .5, .5)}"/>`;
  P.forEach((p, i) => {
    const x = i % cols + .5, y = Math.floor(i / cols) + .5, d = partDone(p), open = partOpen(j, p), act = open && d < 1, on = sel === p.s, crown = (S.w[p.s] || 0) >= 95;
    const c = d === 1 ? '#2fcfc6' : act ? '#e1402c' : open ? '#fff' : '#2a4cc0';
    t += `<g role="button" tabindex="0" data-s="${p.s}" aria-label="${esc(sName(p.s))}, ${pc(d)}${open ? '' : ', ' + L('noch gesperrt', 'still locked')}">
    <path class="st ${act ? 'pulse' : ''}" d="${starPath(x, y, .47)}" fill="${c}" ${on ? 'stroke="#fff" stroke-width=".045"' : ''}/>
    ${d === 1 ? `<path d="${starPath(x, y, .33)}" fill="none" stroke="#0f2a82" stroke-width=".018"/>` : ''}${crown ? `<path d="${starPath(x, y - .27, .06)}" fill="#e1402c"/>` : ''}
    ${d > 0 && d < 1 ? `<circle cx="${x}" cy="${y}" r=".27" fill="none" stroke="rgba(255,255,255,.35)" stroke-width=".04"/><circle cx="${x}" cy="${y}" r=".27" fill="none" stroke="#fff" stroke-width=".04" pathLength="100" stroke-dasharray="${d * 100} 100" transform="rotate(-90 ${x} ${y})"/>` : ''}
    <text x="${x}" y="${y + .085}" font-size=".24" fill="${d === 1 ? '#062a4a' : open ? '#fff' : '#b9c9ff'}">${p.s}</text></g>`;
  });
  return `<svg class="mosaic" viewBox="-.12 -.12 ${cols + .24} ${R + .24}" role="group" aria-label="${L('Suren als Mosaik', 'Surahs as a mosaic')}"><g fill="#17348f">${full}</g>${t}</svg>`;
}
function planLine() {
  const p = learnToday(), k = khatmaToday(), row = (t, x) => `<a class="row pl" href="#plan"><span>${t}</span><b>${x.fin ? ic('check') : `${Math.min(x.now, x.quota)} / ${x.quota}`}</b></a>`;
  return `<div style="margin-top:14px">${p ? row(L('Neue Abschnitte', 'New parts'), p) : ''}${k ? row(L('Khatma-Seiten', 'Khatma pages'), k) : ''}${p && k ? '' : `<a class="link" style="display:inline-flex;align-items:center" href="#plan">${p ? L('Khatma-Plan erstellen', 'Create a khatma plan') : k ? L('Tagesplan erstellen', 'Create a daily plan') : L('Tagesplan oder Khatma erstellen', 'Create a daily or khatma plan')}</a>`}</div>`;
}
function home() {
  const cj = curJuz(); jv ??= S.cur?.j || cj; const P = plan(jv), nx = nextUnit(jv), open = juzOpen(jv), dn = juzDone(jv), D = due(), st = streak(), td = S.log[today()] || 0;
  if (!P.some(p => p.s === sel)) sel = nx?.s ?? P[0].s; const p = P.find(p => p.s === sel), u = nx && open ? nx : null;
  const jn = jv === 30 ? 'Dschuz ʿAmma' : `Dschuz ${jv}`, je = jv === 30 ? 'Juz Amma' : `Juz ${jv}`;
  main.innerHTML = `<div class="hero"><div class="in"><div><div class="stat"><span title="${L('Punkte', 'Points')}">${ic('gem')}<b>${S.pts.toLocaleString(S.set.lang)}</b> ${L('Punkte', 'points')}</span><span>${ic('fire')}<b>${st}</b> ${st === 1 ? L('Tag in Folge', 'day streak') : L('Tage in Folge', 'day streak')}</span></div>
  <h1>${L(jn, je)}</h1><p>${!open ? L(`Wird frei, sobald Dschuz ${jv + 1} gemeistert ist.`, `Opens once juz ${jv + 1} is mastered.`) : dn === 1 ? L('Dieses Mosaik ist vollständig. Halten Sie es mit Wiederholungen frisch.', 'This mosaic is complete. Keep it fresh with reviews.') : L('Jeder Stern ist eine Sure. Sagen Sie sie auswendig vor und verstehen Sie den Tafsir, dann füllt er sich und die nächste wird frei.', 'Each star is a surah. Recite it from memory and understand its tafsir; then it fills and the next one opens.')}</p>
  ${bar(dn)}<p class="small" style="margin-top:8px">${units(jv).filter(done).length} ${L('von', 'of')} ${units(jv).length} ${L('Lektionen gemeistert', 'lessons mastered')}</p>
  ${u ? `<button class="btn red" id="go">${S.cur ? L('Fortsetzen', 'Continue') : dn ? L('Weiterlernen', 'Keep learning') : L('Beginnen', 'Start')}: ${esc(sName((S.cur ? +S.cur.id.split(':')[0] : u.s)))}</button>` : !open ? `<button class="btn white" id="bk">${L(`Zu Dschuz ${cj}`, `To juz ${cj}`)}</button>` : ''}</div>${mosaic(jv)}</div></div>
  <div class="juzrow"><div class="chips scroll" role="group" aria-label="${L('Dschuz wählen', 'Choose juz')}" style="flex-wrap:nowrap">${Array.from({ length: 30 }, (_, i) => 30 - i).map(j => `<button class="chip" data-j="${j}" aria-pressed="${j === jv}">${juzOpen(j) ? (juzDone(j) === 1 ? ic('check') : '') : ic('lock')}${j === 30 ? L('30 ʿAmma', '30 Amma') : j}</button>`).join('')}</div></div>
  <div class="wrap two"><section><div class="head"><div><h2>${esc(sName(sel))}</h2><p class="mute">${esc(sMean(sel))} · ${vv(p.b - p.a + 1)}</p></div><span class="arn" lang="ar">${esc(surah(sel)[1])}</span></div>
  <ul class="rows">${p.units.map((x, i) => { const s = S.u[x.id], o = unitOpen(x); return `<li><button class="row" data-u="${x.id}" ${o ? '' : 'disabled'}>${star(done(x) ? '✓' : i + 1, done(x) ? 'var(--turqf)' : o ? 'var(--redf)' : 'var(--mute)')}<span><b style="font-weight:500">${x.a === x.b ? L('Vers', 'Verse') + ' ' + x.a : L('Verse', 'Verses') + ` ${x.a}–${x.b}`}</b><br><span class="mute small">${s ? `${L('Vorsagen', 'Recitation')} ${s.r || 0} % · Tafsir ${s.q || 0} %` : o ? L('Verstehen, Fragen, Einprägen, Vorsagen', 'Understand, questions, memorise, recite') : L('Erst den vorherigen Abschnitt meistern', 'Master the previous part first')}</span></span><span style="width:22px">${o ? ic('right') : ic('lock')}</span></button></li>`; }).join('')}</ul>
  <div class="chips" style="margin-top:18px"><a class="chip" href="#sure-${sel}">${L('Lesen und nachschlagen', 'Read and look up')}</a>${partDone(p) === 1 ? `<button class="chip" id="wh">${L('Ganze Sure vorsagen', 'Recite the whole surah')}${S.w[sel] ? ` (${S.w[sel]} %)` : ''}</button>` : ''}</div></section>
  <aside class="panel"><h2>${L('Heute', 'Today')}</h2><p style="margin-bottom:8px"><b>${td}</b> ${L(`von ${S.set.goal} Punkten`, `of ${S.set.goal} points`)}</p>${bar(Math.min(1, td / S.set.goal))}${planLine()}
  <h2 style="margin:26px 0 6px">${L('Wiederholen', 'Review')}</h2>${D.length ? `<ul class="rows">${D.slice(0, 5).map(d => `<li><button class="row" style="grid-template-columns:minmax(0,1fr) auto" data-r="${d.id}"><span><b style="font-weight:500">${esc(sName(d.s))}</b> ${d.a}–${d.b}<br><span class="mute small">${L('zuletzt', 'last')} ${d.x.r} %</span></span><span style="width:22px">${ic('right')}</span></button></li>`).join('')}</ul>` : `<p class="mute">${Object.keys(S.u).length ? L('Heute ist nichts fällig. Gelernte Abschnitte kommen in wachsenden Abständen zurück.', 'Nothing is due today. Learned parts come back at growing intervals.') : L('Was Sie lernen, kommt hier nach einem Tag zum ersten Mal wieder.', 'What you learn will first come back here after a day.')}</p>`}</aside></div>`;
  $('#go')?.addEventListener('click', () => { const c = S.cur && units(S.cur.j).find(x => x.id === S.cur.id); c ? startLesson(c, S.cur.k) : startLesson(u); });
  $('#bk')?.addEventListener('click', () => { jv = cj; home(); }); $('#wh')?.addEventListener('click', () => practise({ s: sel, a: 1, b: surah(sel)[4] }));
  $$('[data-j]').forEach(b => b.onclick = () => { jv = +b.dataset.j; sel = null; const x = b.parentElement.scrollLeft; home(); $('.juzrow .chips').scrollLeft = x; });
  $$('.mosaic [data-s]').forEach(g => { const f = () => { sel = +g.dataset.s; const y = scrollY; home(); scrollTo(0, y); if (innerWidth < 821) $('.two').scrollIntoView({ behavior: 'smooth' }); else $(`.mosaic [data-s="${sel}"]`).focus({ preventScroll: true }); }; g.onclick = f; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; });
  $$('[data-u]').forEach(b => b.onclick = () => startLesson(p.units.find(x => x.id === b.dataset.u)));
  $$('[data-r]').forEach(b => b.onclick = () => { const d = D.find(x => x.id === b.dataset.r); practise({ s: d.s, a: d.a, b: d.b, id: d.id }); });
}

/* ---------- read ---------- */
const surahRow = s => `<li><a class="row" href="#sure-${s}">${star(s)}<span><b style="font-weight:500">${esc(sName(s))}</b><br><span class="mute small">${esc(sMean(s))} · ${vv(surah(s)[4])} · ${surah(s)[5] ? L('medinensisch', 'Medinan') : L('mekkanisch', 'Meccan')}</span></span><span class="arn" lang="ar">${esc(surah(s)[1])}</span></a></li>`;
const plain = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'ʿʾ’\-\s]/g, '');
let job = 0;
function readView() {
  main.innerHTML = `<div class="wrap"><h1 style="margin-bottom:18px">${L('Koran lesen', 'Read the Quran')}</h1><input type="search" id="q" value="${esc(query)}" placeholder="${L('Sure, Vers wie 2:255 oder ein Wort', 'Surah, verse like 2:255 or a word')}" aria-label="${L('Suchen', 'Search')}"><div id="res" style="margin-top:20px"></div></div>`;
  const q = $('#q'), res = $('#res');
  const run = async () => {
    query = q.value.trim(); const my = ++job, m = query.match(/^(\d{1,3})\s*[:., ]\s*(\d{1,3})$/);
    if (m && surah(+m[1]) && +m[2] >= 1 && +m[2] <= surah(+m[1])[4]) { res.innerHTML = `<a class="btn" href="#vers-${+m[1]}-${+m[2]}">${esc(sName(+m[1]))} ${+m[1]}:${+m[2]} ${L('öffnen', 'open')}</a>`; return; }
    const k = plain(query), hit = META.surahs.map((_, i) => i + 1).filter(s => !query || String(s) === query || [0, 2, 3].some(i => plain(surah(s)[i]).includes(k)) || surah(s)[1].includes(query));
    res.innerHTML = `<ul class="rows">${hit.map(surahRow).join('')}</ul><div id="ft"></div>`;
    if (query.length < 3 || /^\d+$/.test(query)) return;
    const ft = $('#ft'); ft.innerHTML = `<p class="mute" style="padding:20px 0">${L('Durchsuche alle Verse …', 'Searching all verses …')}</p>`; await new Promise(r => setTimeout(r, 350)); if (my !== job) return;
    try {
      const { norm } = await import('./match.js'), ar = /[\u0600-\u06ff]/.test(query), n = ar ? norm(query) : query.toLowerCase(), out = []; let c = 0;
      await Promise.all(META.chunks.q.map((_, i) => json(`data/q/${i}.json`).then(rs => { if (my !== job) return; c++; const b = $('.mute', ft); if (b && ft.childElementCount === 1) b.textContent = `${L('Durchsuche alle Verse', 'Searching all verses')} ${pc(c / META.chunks.q.length)}`; for (const r of rs) if (ar ? r.r.replace(/\|/g, ' ').includes(n) : r.de.toLowerCase().includes(n) || r.cl?.toLowerCase().includes(n) || r.en.toLowerCase().includes(n)) out.push(r); })));
      if (my !== job) return; out.sort((a, b) => a.s - b.s || a.a - b.a);
      ft.innerHTML = `<h2 style="margin:28px 0 8px">${out.length} ${L('Fundstellen in Versen', 'matches in verses')}</h2>` + out.slice(0, 80).map(r => `<div class="vs"><a class="num" href="#vers-${r.s}-${r.a}">${esc(sName(r.s))} ${r.s}:${r.a}</a><div class="ar" lang="ar" style="font-size:26px">${esc(r.u)}</div><p class="de">${esc(pick(deOf(r), r.en))}</p></div>`).join('') + (out.length > 80 ? `<p class="note" style="padding-top:14px">${L('Die ersten 80 werden gezeigt.', 'The first 80 are shown.')}</p>` : '');
    } catch { ft.innerHTML = fail(); }
  }; q.oninput = run; run();
}
async function surahView(s, a) {
  main.innerHTML = `<div class="wrap">${wait()}</div>`; const set = S.set, riw = set.riw;
  let vs, D, alt = new Map(); const hafs = riw === 'hafs', tj = hafs && set.tj, wb = hafs && set.wbw; try { await loadOwn(s); vs = await verses(s); D = await wordData(s, 1, surah(s)[4], wb, tj); if (riw !== 'hafs') for (const r of await range('qr', s, 1, surah(s)[4])) { const x = r.r.find(x => x[0] === riw); if (x) alt.set(r.a, x[1]); } } catch { main.innerHTML = `<div class="wrap">${fail()}</div>`; return; }
  const font = `style="font-family:${RIW[riw][1]},Hafs,serif"`, au = META.audio?.includes(s) && hafs, open = vs.filter(v => !ownOf(v)), own = set.de && set.tr !== 'be';
  const text = v => tj ? colour(v.u, D.T.get(v.a)) : esc(alt.get(v.a) || v.u);
  const tag = (v, t, n, c = '') => `<a class="${c}" href="#vers-${s}-${v.a}" data-tab="${t}"><i></i>${n}</a>`;
  main.innerHTML = `<div class="wrap"><div class="head"><div><a class="link" href="#lesen">${L('Alle Suren', 'All surahs')}</a><h1>${esc(sName(s))}</h1><p class="mute">${esc(sMean(s))} · ${vv(surah(s)[4])} · ${surah(s)[5] ? L('medinensisch', 'Medinan') : L('mekkanisch', 'Meccan')} · ${L('Dschuz', 'Juz')} ${juzOf(s, 1)}</p></div><span class="arn" lang="ar" style="font-size:48px">${esc(surah(s)[1])}</span></div>
  <div class="tools"><div class="chips scroll">${au ? `<button class="chip" id="al"><span style="display:inline-grid;width:20px;vertical-align:middle">${ic('play')}</span> ${L('Sure anhören', 'Listen to surah')}</button><button class="chip" id="lu"><span style="display:inline-grid;width:20px">${ic('loop')}</span>${L('Hör-Schleife', 'Listening loop')}</button>${recSelect()}<button class="chip" id="of" hidden></button>` : ''}<button class="chip" id="pr">${L('Sure vorsagen', 'Recite surah')}</button>${[['de', 'Deutsch', 'German'], ['en', 'Englisch', 'English'], ['la', 'Umschrift', 'Transliteration'], ['wbw', 'Wort für Wort', 'Word by word'], ['tj', 'Tadschwid-Farben', 'Tajweed colours']].map(([k, d, e]) => `<button class="chip" data-k="${k}" aria-pressed="${!!set[k]}" ${!hafs && (k === 'tj' || k === 'wbw') ? `disabled title="${L('Nur in der Lesart Hafs', 'Only in the Hafs reading')}"` : ''}>${L(d, e)}</button>`).join('')}<button class="chip" id="z" aria-label="${L('Schriftgröße', 'Text size')}">${L('Größe', 'Size')} ${Math.round(set.size * 100)} %</button><select id="rw" aria-label="${L('Lesart', 'Reading')}" style="width:auto;flex:none;min-height:44px;padding:6px 12px">${Object.entries(RIW).map(([k, n]) => `<option value="${k}" ${k === riw ? 'selected' : ''}>${esc(n[0])}</option>`).join('')}</select></div></div>
  ${set.de ? `<div class="trbar"><label>${L('Deutsche Fassung', 'German version')}<select id="tv"><option value="cl" ${own ? 'selected' : ''}>${L('Eigene Übersetzung (Claude)', 'Own translation (Claude)')}</option><option value="be" ${own ? '' : 'selected'}>Bubenheim & Elyas</option></select></label>${own && open.length ? `<div id="ow"><p class="note">${open.length === vs.length ? L('Für diese Sure gibt es noch keine eigene Übersetzung. Bis dahin steht hier Bubenheim & Elyas.', 'There is no own translation for this surah yet. Until then Bubenheim & Elyas is shown.') : L(`${vs.length - open.length} von ${vs.length} Versen neu übersetzt.`, `${vs.length - open.length} of ${vs.length} verses translated anew.`)}</p></div>` : ''}</div>` : ''}${tj ? legend() : ''}${!au && hafs ? `<p class="note" style="padding-top:10px">${L('Ton gibt es bisher für al-Fatiha und die Dschuz 29 und 30.', 'Audio is available so far for al-Fatiha and juz 29 and 30.')}</p>` : ''}
  ${riw !== 'hafs' ? `<p class="note">${L('Verszählung nach Hafs. Übersetzungen folgen der Lesart Hafs.', 'Verse numbering follows Hafs. Translations follow the Hafs reading.')}</p>` : ''}${s !== 1 && s !== 9 ? `<div class="ar bas" lang="ar">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>` : ''}
  ${vs.map(v => `<article class="vs" id="v${v.a}">${wb ? wordRow(v, D.W.get(v.a), tj ? D.T.get(v.a) : '') : `<div class="ar" lang="ar" data-ay="${s}:${v.a}" ${font}>${text(v)} <span class="vnum" style="font-family:Hafs">${arNum(v.a)}</span></div>`}${set.la ? `<p class="la" lang="ar-Latn">${esc(v.la)}</p>` : ''}${set.de ? `<p class="de" lang="de">${esc(deOf(v))}${own && open.length && open.length < vs.length && !ownOf(v) ? ' <span class="mute small">(Bubenheim & Elyas)</span>' : ''}</p>` : ''}${set.en ? `<p class="en" lang="en">${esc(v.en)}</p>` : ''}
  <div class="vtop"><div class="tags"><a class="num" href="#vers-${s}-${v.a}" data-tab="tafsir">${s}:${v.a} Tafsir</a>${v.x[0] ? tag(v, 'kontext', L('Anlass', 'Occasion')) : ''}${v.x[1] ? tag(v, 'hadith', `${v.x[1]} ${v.x[1] > 1 ? L('Hadithe', 'hadiths') : 'Hadith'}`) : ''}${v.x[2] ? tag(v, 'naskh', L('Abrogation', 'Abrogation'), 'n') : ''}${v.x[3] ? tag(v, 'lesarten', L('Lesarten', 'Readings')) : ''}</div>${au ? `<button class="ic" data-p="${v.a}" aria-label="${L('Anhören', 'Listen')} ${v.a}">${ic('play')}</button>` : ''}</div></article>`).join('')}
  <div class="vtop" style="padding-top:22px">${s > 1 ? `<a class="btn soft" href="#sure-${s - 1}">${esc(sName(s - 1))}</a>` : '<span></span>'}${s < 114 ? `<a class="btn soft" href="#sure-${s + 1}">${esc(sName(s + 1))}</a>` : ''}</div></div>`;
  const re = () => { stopAudio(); const y = scrollY, x = $('.tools .chips').scrollLeft; save(); return surahView(s).then(() => { scrollTo(0, y); $('.tools .chips').scrollLeft = x; }); };
  $$('[data-k]').forEach(b => b.onclick = () => { set[b.dataset.k] = !set[b.dataset.k]; re(); });
  $('#z').onclick = () => { set.size = set.size >= 1.6 ? .8 : +(set.size + .2).toFixed(1); size(); re(); }; $('#rw').onchange = e => { set.riw = e.target.value; re(); };
  $('#pr').onclick = () => practise({ s, a: 1, b: surah(s)[4] }); $$('[data-tab]').forEach(l => l.onclick = () => { set.tab = l.dataset.tab; save(); }); $$('[data-p]').forEach(b => b.onclick = () => play(s, +b.dataset.p, b));
  const al = $('#al'); if (al) al.onclick = () => play(s, 1, al, surah(s)[4], follow);
  $('#lu')?.addEventListener('click', () => loopSheet(s)); $('#rc')?.addEventListener('change', e => { stopAudio(); follow(0); set.rec = e.target.value; save(); toast(recName()); });
  const off = async () => { const b = $('#of'); if (!b || !window.caches) return; const h = await hasOffline(s); if (!b.isConnected) return; b.hidden = false; b.disabled = h; b.innerHTML = h ? `<span style="display:inline-grid;width:20px">${ic('check')}</span>${L('Offline da', 'Saved offline')}` : L('Offline speichern', 'Save offline'); };
  off(); $('#rc')?.addEventListener('change', off);
  $('#of')?.addEventListener('click', async e => { const b = e.currentTarget; b.disabled = true; b.textContent = L('Lädt …', 'Loading …'); try { await saveOffline(s, x => b.textContent = pc(x)); } catch (x) { console.warn(x); toast(L('Das Speichern hat nicht geklappt. Bitte mit Internet noch einmal versuchen.', 'Saving failed. Please try again with internet.')); } off(); });
  $('#tv')?.addEventListener('change', e => { set.tr = e.target.value; re(); }); if (wb) bindWords(main, vs, D);
  if (a) $('#v' + a)?.scrollIntoView();
}

/* ---------- practise ---------- */
const MODES = [['recite', 'Auswendig vorsagen', 'Recite from memory', 'Die App hört zu und markiert jedes Wort.', 'The app listens and marks every word.'], ['show', 'Mit Text vorsagen', 'Recite with text', 'Zum Einstieg: Der Vers bleibt sichtbar.', 'To begin with: the verse stays visible.'], ['next', 'Nächster Vers', 'Next verse', 'Welcher Vers folgt?', 'Which verse follows?'], ['order', 'Wortkette', 'Word chain', 'Setzen Sie die Wörter in die richtige Folge.', 'Put the words in the right order.'], ['quiz', 'Tafsir-Fragen', 'Tafsir questions', 'Ordnen Sie Vers und Erklärung einander zu.', 'Match verse and explanation.']];
function practiceView() {
  const p = S.pr ??= { s: 112, a: 1, b: 4, m: 'recite' }, N = surah(p.s)[4], opt = (n, v) => Array.from({ length: n }, (_, i) => `<option ${i + 1 === v ? 'selected' : ''}>${i + 1}</option>`).join('');
  main.innerHTML = `<div class="wrap"><h1 style="margin-bottom:10px">${L('Frei üben', 'Free practice')}</h1><p class="mute" style="max-width:60ch;margin-bottom:26px">${L('Eine ganze Sure oder nur ein Teil davon, unabhängig vom Lernweg.', 'A whole surah or just part of it, independent of the path.')}</p>
  <div class="two"><section><div class="grid" style="margin-bottom:22px"><label>${L('Sure', 'Surah')}<select id="ps">${META.surahs.map((x, i) => `<option value="${i + 1}" ${i + 1 === p.s ? 'selected' : ''}>${i + 1}. ${esc(x[0])}</option>`).join('')}</select></label><label>${L('Von Vers', 'From verse')}<select id="pa">${opt(N, p.a)}</select></label><label>${L('Bis Vers', 'To verse')}<select id="pb">${opt(N, p.b)}</select></label></div>
  <div class="opts" role="radiogroup" aria-label="${L('Übungsart', 'Exercise')}">${MODES.map(m => `<button class="opt" role="radio" aria-checked="${m[0] === p.m}" data-m="${m[0]}" ${m[0] === p.m ? 'style="border-color:var(--field);background:var(--tint)"' : ''}><b style="font-weight:600">${L(m[1], m[2])}</b><br><span class="mute">${L(m[3], m[4])}</span></button>`).join('')}</div><button class="btn red" id="st" style="margin-top:22px;min-width:200px">${L('Übung starten', 'Start exercise')}</button></section>
  <aside class="panel" id="pv"></aside></div></div>`;
  $('#ps').onchange = e => { p.s = +e.target.value; p.a = 1; p.b = Math.min(surah(p.s)[4], 7); save(); practiceView(); };
  $('#pa').onchange = e => { p.a = +e.target.value; p.b = Math.max(p.a, p.b); save(); practiceView(); }; $('#pb').onchange = e => { p.b = +e.target.value; p.a = Math.min(p.a, p.b); save(); practiceView(); };
  $$('[data-m]').forEach(b => b.onclick = () => { p.m = b.dataset.m; save(); practiceView(); });
  $('#st').onclick = () => p.m === 'next' && p.a === p.b ? toast(L('Wählen Sie dafür mindestens zwei Verse.', 'Choose at least two verses for this.')) : practise({ s: p.s, a: p.a, b: p.b, mode: p.m === 'show' ? 'recite' : p.m, show: p.m === 'show' });
  verses(p.s, p.a, Math.min(p.b, p.a + 7)).then(v => { const e = $('#pv'); if (e) e.innerHTML = `<h2>${esc(sName(p.s))} ${p.a}–${p.b}</h2><div class="ar" lang="ar" style="font-size:26px">${v.map(x => esc(x.u) + ` <span class="vnum">${arNum(x.a)}</span>`).join(' ')}${p.b > p.a + 7 ? ' …' : ''}</div>`; }).catch(() => {});
}

/* ---------- progress ---------- */
const LEVEL = n => { let l = 1; while (n >= 60 * l * l) l++; return l; };
function progressView() {
  const m = mastered(), sm = new Set(Array.from({ length: 30 }, (_, i) => 30 - i).filter(j => juzDone(j)).flatMap(j => plan(j).filter(p => p.a === 1 && p.b === surah(p.s)[4] && partDone(p) === 1).map(p => p.s))).size, lv = LEVEL(S.pts), days = Array.from({ length: 14 }, (_, i) => addDays(i - 13)), mx = Math.max(S.set.goal, ...days.map(d => S.log[d] || 0));
  const B = [[L('Erste Lektion', 'First lesson'), Object.keys(S.u).some(k => done({ id: k }))], [L('Al-Fatiha gemeistert', 'Al-Fatiha mastered'), done({ id: '1:1-7' })], [L('Fehlerfrei vorgesagt', 'Flawless recitation'), S.peekless > 0], [L('7 Tage in Folge', '7 days in a row'), streak() >= 7], [L('50 Tafsir-Fragen', '50 tafsir questions'), S.right >= 50], [L('100 Verse', '100 verses'), m >= 100], [L('Ganze Sure am Stück', 'Whole surah in one go'), Object.values(S.w).some(x => x >= 95)], [L('Dschuz ʿAmma', 'Juz Amma'), juzDone(30) === 1]];
  main.innerHTML = `<div class="wrap"><h1 style="margin-bottom:26px">${L('Ihr Fortschritt', 'Your progress')}</h1>
  <section class="figs"><div><b>${S.pts.toLocaleString(S.set.lang)}</b>${L('Punkte, Stufe', 'points, level')} ${lv}</div><div><b>${m}</b>${L('Verse gemeistert von', 'verses mastered of')} ${versesTotal.toLocaleString(S.set.lang)}</div><div><b>${sm}</b>${L('Suren gemeistert', 'surahs mastered')}</div><div><b>${streak()}</b>${L('Tage in Folge', 'days in a row')}</div></section>
  <section><h2>${L('Punkte der letzten 14 Tage', 'Points in the last 14 days')}</h2><div class="days">${days.map(d => `<div title="${d}: ${S.log[d] || 0}"><i style="height:${100 * (S.log[d] || 0) / mx}%"></i>${+d.slice(8)}</div>`).join('')}</div></section>
  <section><h2>${L('Auszeichnungen', 'Badges')}</h2><div class="bad">${B.map(([t, o]) => `<div class="${o ? '' : 'off'}"><svg viewBox="0 0 2 2" aria-hidden="true"><path d="${starPath(1, 1, 1)}" fill="var(${o ? '--redf' : '--mute'})"/><path d="${starPath(1, 1, .62)}" fill="none" stroke="#fff" stroke-width=".07"/></svg>${esc(t)}<span class="mute small">${o ? L('erreicht', 'earned') : L('noch offen', 'not yet')}</span></div>`).join('')}</div></section>
  <section><h2>${L('Einstellungen', 'Settings')}</h2><div class="grid"><label>${L('Sprache der App', 'App language')}<select id="sl"><option value="de" ${S.set.lang === 'de' ? 'selected' : ''}>Deutsch</option><option value="en" ${S.set.lang === 'en' ? 'selected' : ''}>English</option></select></label><label>${L('Tagesziel', 'Daily goal')}<select id="sg">${[30, 60, 100, 150].map(g => `<option value="${g}" ${g === S.set.goal ? 'selected' : ''}>${g} ${L('Punkte', 'points')}</option>`).join('')}</select></label><label>${L('Rezitator', 'Reciter')}${recSelect()}</label><label>${L('Deutsche Fassung', 'German version')}<select id="tv"><option value="cl">${L('Eigene Übersetzung (Claude)', 'Own translation (Claude)')}</option><option value="be" ${S.set.tr === 'be' ? 'selected' : ''}>Bubenheim & Elyas</option></select></label></div></section>
  ${appSection()}
  <section><h2>${L('Quellen', 'Sources')}</h2><div class="note" style="display:grid;gap:10px"><p>${L('Korantext in acht Überlieferungen: König-Fahd-Komplex, Medina. Deutsch: Frank Bubenheim und Nadeem Elyas, daneben eine eigene Übersetzung von Claude für al-Fatiha und die Dschuz 29 und 30, von keinem Gelehrten geprüft. Englisch: Saheeh International.', 'Quran text in eight transmissions: King Fahd Complex, Medina. German: Frank Bubenheim and Nadeem Elyas, plus an own translation by Claude for al-Fatiha and juz 29 and 30, not reviewed by a scholar. English: Saheeh International.')}</p><p>${L('Tafsir: Ibn Kathir, al-Qurtubi, at-Tabari, al-Baghawi, as-Saʿdi, Ibn al-Dschauzi, al-Dschalalain, Maʿarif al-Qurʾan und al-Muchtasar. Offenbarungsanlässe: al-Wahidi.', 'Tafsir: Ibn Kathir, al-Qurtubi, at-Tabari, al-Baghawi, as-Saʿdi, Ibn al-Jawzi, al-Jalalayn, Maʿarif al-Qurʾan and al-Mukhtasar. Occasions of revelation: al-Wahidi.')}</p><p>${L('Hadith: al-Buchari, Muslim, Abu Dawud, at-Tirmidhi, an-Nasaʾi, Ibn Madscha und Malik. Die Zuordnung zu den Versen erfolgt automatisch über Zitate im arabischen Text und Versangaben.', 'Hadith: al-Bukhari, Muslim, Abu Dawud, at-Tirmidhi, an-Nasaʾi, Ibn Majah and Malik. They are linked to verses automatically through quotations in the Arabic text and verse references.')}</p><p>${L('Datensätze: quran-api und hadith-api von fawazahmed0 sowie tafsir_api von spa5k auf GitHub.', 'Datasets: quran-api and hadith-api by fawazahmed0 and tafsir_api by spa5k on GitHub.')}${L('Wort-Zeitmarken: cpfair/quran-align (CC BY 4.0), für al-Luhaidan selbst berechnet.', 'Word timings: cpfair/quran-align (CC BY 4.0), computed for al-Luhaidan.')} ${L('Rezitationen: everyayah.com, dazu mp3quran.net für ' + ALL.filter(r => r[3]).map(r => r[1]).join(', ') + '.', 'Recitations: everyayah.com, plus mp3quran.net for ' + ALL.filter(r => r[3]).map(r => r[1]).join(', ') + '.')}</p><p>${L('Wort für Wort: quran.com und Quranic Arabic Corpus (Kais Dukes), deutsche Wortbedeutungen von Claude. Tadschwid: Datensatz von alquran.cloud, automatisch auf den Medina-Text übertragen. Seiten: Mushaf von Medina.', 'Word by word: quran.com and the Quranic Arabic Corpus (Kais Dukes). Tajweed: alquran.cloud dataset, mapped automatically onto the Medina text. Pages: Medina mushaf.')}</p></div></section></div>`;
  bindApp(); $('#sl').onchange = e => { S.set.lang = e.target.value; save(); route(); }; $('#rc').onchange = e => { S.set.rec = e.target.value; save(); toast(L('Gespeichert', 'Saved')); }; $('#tv').onchange = e => { S.set.tr = e.target.value; save(); toast(L('Gespeichert', 'Saved')); }; $('#sg').onchange = e => { S.set.goal = +e.target.value; save(); toast(L('Gespeichert', 'Saved')); };
}

/* ---------- routing ---------- */
const size = () => document.documentElement.style.setProperty('--z', S.set.size);
export function route() {
  stopAudio(); closeSheet(); document.documentElement.lang = S.set.lang; const h = location.hash.slice(1) || 'weg', m = h.match(/^(sure|vers)-(\d+)(?:-(\d+))?$/); let cur = h;
  if (m && surah(+m[2])) { cur = 'lesen'; nav(cur); scrollTo(0, 0); const a = Math.min(+m[3] || 1, surah(+m[2])[4]); return m[1] === 'sure' ? surahView(+m[2], +m[3]) : versePage(main, +m[2], a).catch(() => main.innerHTML = `<div class="wrap">${fail()}</div>`); }
  const pg = h.match(/^seite-(\d+)$/); if (pg && +pg[1] >= 1 && +pg[1] <= 604) { nav('plan'); scrollTo(0, 0); return pageView(main, +pg[1]); }
  nav(NAV.some(n => n[0] === h) ? h : 'weg'); scrollTo(0, 0); ({ lesen: readView, ueben: practiceView, fortschritt: progressView, plan: () => planView(main) }[h] || home)();
}
addEventListener('handoff', e => {
  const m = sheet(`<p>${L('Diese App kann Claude nicht selbst fragen. Tippen Sie auf den Knopf: Der fertige Auftrag wird kopiert und Claude öffnet sich. Dort fügen Sie ihn in das Chatfenster ein.', 'This app cannot ask Claude itself. Tap the button: the finished request is copied and Claude opens. Paste it into the chat there.')}</p><p><a class="btn red" id="hc" href="https://claude.ai/new" target="_blank" rel="noopener">${L('Kopieren und Claude öffnen', 'Copy and open Claude')}</a></p>`, L('Mit Claude fragen', 'Ask Claude'));
  $('#hc', m).addEventListener('click', () => { navigator.clipboard?.writeText(e.detail).catch(() => toast(L('Das Kopieren wurde vom Browser nicht erlaubt.', 'The browser did not allow copying.'))); });
});
addEventListener('hashchange', () => { if (!$('#lesson').hidden) closeLesson(); route(); });
addEventListener('refresh', () => { jv = null; sel = null; route(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !closeSheet() && !$('#lesson').hidden) closeLesson(); });
try {
  await boot(); size(); route(); startPwa();
  connect(() => { if ($('#lesson').hidden && ['', '#weg', '#fortschritt', '#plan'].includes(location.hash)) route(); });
} catch (e) { console.error(e); main.innerHTML = `<div class="wrap">${fail()}</div>`; }
