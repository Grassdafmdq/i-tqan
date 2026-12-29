// Lessons, recitation check and exercises (full-screen layer).
import { S, L, deOf, loadOwn, $, $$, esc, verses, sName, surah, save, award, review, done, PASS_R, PASS_Q, nextUnit, unitOpen, units, juzDone, caps, META, plan } from './core.js';
import { ic, bar, toast, pick, arNum, starPath } from './ui.js';
import { play, stopAudio, loopSheet } from './player.js';
import { compare, expected, letterHint } from './match.js';
import { listen, canListen, record } from './voice.js';

const box = () => $('#lesson');
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let mic = null, back = null;
export function close() { mic?.stop(); mic = null; stopAudio(); box().hidden = true; document.body.style.overflow = ''; $('#main').inert = $('#nav').inert = false; S.cur = null; save(); dispatchEvent(new Event('refresh')); back?.focus?.(); }
function open() { back = document.activeElement; box().hidden = false; $('#main').inert = $('#nav').inert = true; document.body.style.overflow = 'hidden'; }
function frame(p, body, foot = '') {
  mic?.stop(); mic = null; stopAudio();
  box().innerHTML = `<div class="ltop"><button class="ic" id="lx" aria-label="${L('Schließen', 'Close')}">${ic('x')}</button>${bar(p)}</div><div class="lbody"><div>${body}</div></div><div class="lfoot"><div>${foot}</div></div>`;
  $('#lx').onclick = close; return box();
}
const expl = v => pick(v.md || v.m, v.m || v.md) || pick(deOf(v), v.en);
const trans = v => pick(deOf(v), v.en);

/* ---------- 1 understand ---------- */
export async function startLesson(u, step) {
  open(); frame(0, `<p class="center">${L('Wird geladen …', 'Loading …')}</p>`);
  let vs; try { await loadOwn(u.s); vs = await verses(u.s, u.a, u.b); } catch { toast(L('Lektion konnte nicht geladen werden.', 'Lesson could not be loaded.')); return close(); }
  const all = await verses(u.s).catch(() => vs), ctx = { u, vs, all, q: null };
  const steps = [i => learn(ctx, 0), () => quiz(ctx), () => order(ctx, 0), () => recite({ ...u, vs, title: L('Vorsagen', 'Recite'), onDone: r => result(ctx, r), p: .8 })];
  ctx.go = k => { S.cur = { id: u.id, j: u.j, k }; save(); steps[k](); }; ctx.go(step ?? 0);
}
function learn(c, i) {
  const v = c.vs[i], n = c.vs.length;
  const f = frame(.4 * i / n, `<div class="card"><p class="mute center" style="text-align:center">${esc(sName(c.u.s))} · ${L('Vers', 'Verse')} ${v.a}</p><div class="ar" lang="ar" data-ay="${v.s}:${v.a}">${esc(v.u)}</div><p class="center" style="color:var(--turq);font-style:italic">${esc(v.la)}</p><p class="center" style="font-size:20px">${esc(deOf(v))}</p><p class="center mute">${esc(v.en)}</p>
    <div class="taf"><b>${L('Tafsir', 'Tafsir')}</b>${esc(expl(v))}</div><div class="chips" style="justify-content:center">${META.audio?.includes(c.u.s) ? `<button class="chip" id="pl"><span style="display:inline-grid;width:20px">${ic('play')}</span>${L('Anhören', 'Listen')}</button><button class="chip" id="lu"><span style="display:inline-grid;width:20px">${ic('loop')}</span>${L('Hör-Schleife', 'Listening loop')}</button>` : ''}<button class="chip" id="sk">${L('Kann ich schon: gleich vorsagen', 'I know it: recite now')}</button><button class="chip" id="rc">${L('Mich selbst aufnehmen', 'Record myself')}</button></div><div id="ra" class="center"></div></div>`,
    `<button class="btn soft" id="b" ${i ? '' : 'disabled'}>${L('Zurück', 'Back')}</button><button class="btn" id="n">${L('Weiter', 'Next')}</button>`);
  $('#b').onclick = () => learn(c, i - 1); $('#sk').onclick = () => c.go(3); $('#n').onclick = () => i + 1 < n ? learn(c, i + 1) : c.go(1); $('#n').focus();
  const pl = $('#pl'); if (pl) { pl.onclick = () => play(v.s, v.a, pl); $('#lu').onclick = () => loopSheet(v.s, v.a, v.a); }
  let stop; $('#rc').onclick = async e => {
    const b = e.currentTarget;
    if (stop) { const url = await stop(); stop = null; b.textContent = L('Noch einmal aufnehmen', 'Record again'); $('#ra').innerHTML = `<audio controls src="${url}"></audio>`; return; }
    try { stop = await record(); b.textContent = L('Aufnahme beenden', 'Stop recording'); } catch { b.remove(); toast(L('Die Aufnahme ist in dieser Ansicht nicht verfügbar.', 'Recording is not available in this view.')); }
  };
}
/* ---------- 2 tafsir questions ---------- */
function makeQuiz(vs, pool, n) {
  const uniq = (v, f) => shuffle(pool.filter(x => x.a !== v.a && f(x) !== f(v)).filter((x, i, a) => a.findIndex(y => f(y) === f(x)) === i)).slice(0, 2);
  return shuffle(vs).slice(0, n).map((v, i) => {
    const kind = i % 2 ? 1 : 0, f = kind ? x => x.u : expl, o = shuffle([v, ...uniq(v, f)]);
    return { v, kind, o, f };
  }).filter(q => q.o.length > 1);
}
export function quiz(c) {
  const qs = makeQuiz(c.vs, c.all.length > 3 ? c.all.filter(x => Math.abs(x.a - c.vs[0].a) < 25) : c.all, Math.min(6, Math.max(3, c.vs.length))); let i = 0, ok = 0;
  const end = () => { c.q = qs.length ? Math.round(100 * ok / qs.length) : 100; S.right += ok; if (ok) award(ok * 5);
    if (c.u) { const x = S.u[c.u.id] ??= {}; x.q = Math.max(x.q || 0, c.q); x.t = Date.now(); save(); }
    frame(c.free ? 1 : .55, `<div class="card center"><p class="big">${ok}/${qs.length}</p><h2>${c.q >= PASS_Q ? L('Den Sinn haben Sie verstanden', 'You understood the meaning') : L('Der Tafsir sitzt noch nicht', 'The tafsir needs another look')}</h2><p>${c.q >= PASS_Q ? L(`+${ok * 5} Punkte`, `+${ok * 5} points`) : L(`Für diese Lektion brauchen Sie mindestens ${PASS_Q} %.`, `You need at least ${PASS_Q}% for this lesson.`)}</p></div>`,
      `<button class="btn soft" id="r">${L('Noch einmal', 'Again')}</button><button class="btn" id="n">${c.free ? L('Fertig', 'Done') : L('Weiter zum Einprägen', 'On to memorising')}</button>`);
    $('#r').onclick = () => quiz(c); $('#n').onclick = c.free ? close : () => c.go(2); };
  const ask = () => {
    if (i >= qs.length) return end(); const q = qs[i], v = q.v;
    frame((c.free ? 1 : .15) * i / qs.length + (c.free ? 0 : .4), `<div class="card"><h2>${q.kind ? L('Zu welchem Vers gehört diese Erklärung?', 'Which verse does this explanation belong to?') : L('Welche Erklärung gehört zu diesem Vers?', 'Which explanation belongs to this verse?')}</h2>${q.kind ? `<div class="taf">${esc(expl(v))}</div>` : `<div class="ar" lang="ar">${esc(v.u)}</div>`}<div class="opts">${q.o.map((o, k) => `<button class="opt" data-k="${k}">${q.kind ? `<span class="ar" style="display:block;font-size:26px">${esc(o.u)}</span>` : esc(expl(o))}</button>`).join('')}</div><p id="fb" role="status"></p></div>`, `<span class="mute">${i + 1} / ${qs.length}</span><button class="btn" id="n" disabled>${L('Weiter', 'Next')}</button>`);
    $$('.opt').forEach(b => b.onclick = () => { const o = q.o[b.dataset.k], good = o === v; if (good) ok++; $$('.opt').forEach((x, k) => { x.disabled = true; if (q.o[k] === v) x.classList.add('ok'); }); if (!good) b.classList.add('no'); $('#fb').textContent = `${good ? L('Richtig.', 'Correct.') : L('Nicht ganz.', 'Not quite.')} ${L('Vers', 'Verse')} ${v.a}: ${trans(v)}`; const n = $('#n'); n.disabled = false; n.focus(); });
    $('#n').onclick = () => { i++; ask(); };
  }; ask();
}
/* ---------- 3 word chain ---------- */
export function order(c, i) {
  const vs = c.vs, v = vs[i]; if (!v) return c.free ? finishFree(vs.length * 3) : c.go(3);
  const w = v.u.split(' '), max = 14, from = Math.max(0, w.length - max), part = w.slice(from); let k = 0, slips = 0;
  frame(c.free ? i / vs.length : .55 + .25 * i / vs.length, `<div class="card"><h2>${L('Setzen Sie den Vers zusammen', 'Put the verse together')}</h2><p class="mute">${esc(trans(v))}</p><div class="ar slot" lang="ar" style="min-height:2.4em">${esc(w.slice(0, from).join(' '))} <span id="sl"></span></div><div class="tiles">${shuffle(part.map((x, n) => [x, n])).map(([x, n]) => `<button data-n="${n}">${esc(x)}</button>`).join('')}</div></div>`,
    `<button class="link" id="h">${L('Nächstes Wort zeigen', 'Show next word')}</button><button class="btn" id="n" disabled>${L('Weiter', 'Next')}</button>`);
  const tap = b => { if (b.textContent === part[k]) { $('#sl').textContent += (k ? ' ' : '') + part[k]; b.style.visibility = 'hidden'; b.disabled = true; if (++k === part.length) { award(Math.max(1, 4 - slips)); const n = $('#n'); n.disabled = false; n.focus(); $('#h').disabled = true; } } else { slips++; b.style.background = 'var(--redf)'; setTimeout(() => b.style.background = '', 350); } };
  $$('.tiles button').forEach(b => b.onclick = () => tap(b));
  $('#h').onclick = () => { slips++; const b = $$('.tiles button').find(x => !x.disabled && x.textContent === part[k]); if (b) tap(b); };
  $('#n').onclick = () => order(c, i + 1);
}
export function follow(c, i = 0, ok = 0) {        // which verse comes next?
  const vs = c.vs; if (i >= Math.min(8, vs.length - 1)) return finishFree(ok * 5, `${ok}/${i}`);
  const v = vs[i], n = vs[i + 1], o = shuffle([n, ...shuffle(c.all.filter(x => x.u !== n.u && x.a !== v.a)).slice(0, 2)]);
  frame(i / Math.min(8, vs.length - 1), `<div class="card"><h2>${L('Wie geht es weiter?', 'What comes next?')}</h2><div class="ar" lang="ar">${esc(v.u)}</div><div class="opts">${o.map((x, k) => `<button class="opt" data-k="${k}"><span class="ar" style="display:block;font-size:26px">${esc(x.u)}</span></button>`).join('')}</div></div>`, `<span class="mute">${i + 1}</span><button class="btn" id="n" disabled>${L('Weiter', 'Next')}</button>`);
  let g = 0; $$('.opt').forEach(b => b.onclick = () => { g = o[b.dataset.k] === n; $$('.opt').forEach((x, k) => { x.disabled = true; if (o[k] === n) x.classList.add('ok'); }); if (!g) b.classList.add('no'); $('#n').disabled = false; $('#n').focus(); });
  $('#n').onclick = () => follow(c, i + 1, ok + (g ? 1 : 0));
}
function finishFree(p, big) { if (p) award(p); frame(1, `<div class="card center"><p class="big">${big || '+' + p}</p><h2>${L('Übung beendet', 'Exercise finished')}</h2><p>+${p} ${L('Punkte', 'points')}</p></div>`, `<span></span><button class="btn" id="n">${L('Fertig', 'Done')}</button>`); $('#n').onclick = close; }

/* ---------- 4 recite ---------- */
export function recite(o) {
  open(); const { vs } = o, exp = expected(vs); let text = o.typed || '', peeks = new Set(), last = compare(exp, '', true), shown = !!o.show;
  const f = frame(o.p ?? 0, `<div class="card"><h2 class="center">${esc(sName(vs[0].s))} ${vs[0].a}–${vs.at(-1).a} ${L('auswendig vorsagen', 'from memory')}</h2>
    <div class="ar rec" lang="ar" id="rt"></div><p class="center mute" id="st" role="status"></p><button class="mic" id="mi" aria-label="${L('Mikrofon starten', 'Start microphone')}">${ic('mic')}</button>
    <details id="ty"><summary>${L('Ohne Mikrofon: eintippen oder selbst prüfen', 'No microphone: type or check yourself')}</summary><div class="card"><textarea id="tx" class="arp" rows="3" dir="rtl" lang="ar" aria-label="${L('Vers auf Arabisch', 'Verse in Arabic')}" placeholder="${L('Arabisch tippen, Vokalzeichen sind nicht nötig', 'Type in Arabic, vowel marks are not needed')}"></textarea><button class="btn soft" id="se">${L('Laut aufsagen und selbst Wort für Wort prüfen', 'Recite aloud and check word by word yourself')}</button></div></details></div>`,
    `<span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn soft" id="pk">${ic('eye')}${L('Wort zeigen', 'Show word')}</button></span><button class="btn" id="ok">${L('Auswerten', 'Check')}</button>`);
  const rt = $('#rt'), st = $('#st'), mi = $('#mi'), tx = $('#tx'); tx.value = text;
  const U = vs.map(v => v.u.split(' ')); let n = 0;
  rt.innerHTML = vs.map((v, i) => U[i].map(w => `<span class="w hid" data-i="${n++}">${esc(w)}</span>`).join(' ') + ` <span class="vnum">${arNum(v.a)}</span>`).join(' ');
  const W = $$('.w', rt);
  const draw = () => W.forEach((e, i) => { const m = last.marks[i]?.state, cur = i === last.reach; e.className = 'w ' + (m === 'ok' ? 'ok' : m === 'near' ? 'near' : m === 'open' ? (peeks.has(i) || shown ? '' : 'hid') : m || 'hid') + (cur ? ' cur' : ''); });
  const say = t => st.textContent = t;
  const hear = t => { text = t; last = compare(exp, t, true); draw(); if (last.reach === exp.length && last.pct >= 90) { say(L('Alles gehört. Tippen Sie auf Auswerten.', 'All heard. Tap Check.')); } };
  const WHY = { denied: L('Das Mikrofon ist hier nicht freigegeben. Tippen Sie den Vers ein oder prüfen Sie sich selbst.', 'The microphone is not allowed here. Type the verse or check yourself.'), nomic: L('Kein Mikrofon gefunden.', 'No microphone found.'), network: L('Die Spracherkennung ist nicht erreichbar.', 'Speech recognition cannot be reached.'), hidden: L('Angehalten, weil die Ansicht gewechselt wurde.', 'Stopped because the view changed.') };
  const setMic = on => { mi.classList.toggle('on', on); mi.setAttribute('aria-label', on ? L('Mikrofon beenden', 'Stop microphone') : L('Mikrofon starten', 'Start microphone')); };
  const fallback = () => { mi.hidden = !canListen(); if (mi.hidden) { $('#ty').open = true; } };
  say(L('Tippen Sie auf das Mikrofon und sagen Sie die Verse auswendig vor.', 'Tap the microphone and recite the verses from memory.'));
  if (!canListen()) { caps.ready.then(() => { if (!mi.isConnected) return; fallback(); if (mi.hidden) say(L('In dieser Ansicht gibt es keine Spracherkennung. In Chrome, Edge oder Safari im Browser funktioniert sie.', 'This view has no speech recognition. It works in Chrome, Edge or Safari in the browser.')); }); }
  let on = false, base = '';
  mi.onclick = () => {
    if (on) { mic?.stop(); return; }
    on = true; setMic(true); say(L('Ich höre zu …', 'Listening …')); base = text;
    mic = listen({ onText: t => mi.isConnected && hear(base + ' ' + t), onEnd: why => { on = false; mic = null; if (!mi.isConnected) return; setMic(false); fallback(); say(WHY[why] || (why === 'done' ? L('Pause. Weiter vorsagen oder auswerten.', 'Paused. Continue or check.') : L('Die Aufnahme wurde beendet. Bitte noch einmal starten.', 'Listening ended. Please start again.'))); } });
  };
  tx.oninput = () => hear(tx.value);
  $('#pk').onclick = () => { peeks.add(last.reach); draw(); };
  $('#se').onclick = () => selfCheck(o, exp, U);
  $('#ok').onclick = () => { if (!text.trim()) return say(L('Es wurde noch nichts vorgesagt.', 'Nothing has been recited yet.')); mic?.stop(); const r = compare(exp, text, false); r.pct = Math.max(0, r.pct - Math.round(100 * peeks.size / exp.length)); r.exp = exp; r.U = U.flat(); r.peeks = peeks.size; o.onDone(r); };
  draw(); self.itqanTyped = () => text;
}
function selfCheck(o, exp, U) {
  const F = U.flat(), bad = new Set(); let n = 0;
  frame(o.p ?? 0, `<div class="card"><h2 class="center">${L('Tippen Sie jedes Wort an, das falsch war oder fehlte', 'Tap every word that was wrong or missing')}</h2><div class="ar rec" lang="ar">${o.vs.map((v, i) => U[i].map(w => `<button class="w" style="font:inherit" data-i="${n++}" aria-pressed="false">${esc(w)}</button>`).join(' ') + ` <span class="vnum">${arNum(v.a)}</span>`).join(' ')}</div><p class="note center">${L('Seien Sie ehrlich mit sich, dann hilft es am meisten.', 'Be honest with yourself; that helps most.')}</p></div>`, `<button class="btn soft" id="b">${L('Zurück', 'Back')}</button><button class="btn" id="n">${L('Auswerten', 'Check')}</button>`);
  $$('.w').forEach(b => b.onclick = () => { const i = +b.dataset.i; bad.has(i) ? bad.delete(i) : bad.add(i); b.classList.toggle('wrong', bad.has(i)); b.setAttribute('aria-pressed', bad.has(i)); });
  $('#b').onclick = () => recite(o); $('#n').onclick = () => o.onDone({ marks: exp.map((_, i) => ({ state: bad.has(i) ? 'missing' : 'ok' })), extra: [], pct: Math.round(100 * (exp.length - bad.size) / exp.length), exp, U: F, self: true, peeks: 0 });
}
export function report(r, vs) {
  let n = 0; const errs = r.marks.map((m, i) => ({ ...m, i })).filter(m => m.state !== 'ok'); const cnt = vs.map(v => v.u.split(' ').length);
  return `<div class="ar rec" lang="ar">${vs.map((v, k) => Array.from({ length: cnt[k] }, () => { const i = n++; return `<span class="w ${r.marks[i].state}">${esc(r.U[i])}</span>`; }).join(' ') + ` <span class="vnum">${arNum(v.a)}</span>`).join(' ')}</div>
  ${errs.length ? `<div>${errs.slice(0, 8).map(m => { const h = letterHint(r.exp[m.i].w, m.heard, S.set.lang); return `<div class="err"><span class="ar">${esc(r.U[m.i])}</span><span>${m.heard ? `${L('Gehört', 'Heard')}: <span lang="ar" dir="rtl">${esc(m.heard)}</span>` : r.self ? L('Von Ihnen markiert', 'Marked by you') : L('Ausgelassen oder nicht erkannt', 'Left out or not recognised')}${h ? `<br><b lang="ar">${h.want}</b> ${L('statt', 'not')} <b lang="ar">${h.got}</b>. ${esc(h.tip)}` : ''}</span></div>`; }).join('')}${errs.length > 8 ? `<p class="mute">+ ${errs.length - 8}</p>` : ''}</div>` : ''}
  ${r.extra.length ? `<p class="mute">${L('Zusätzlich gehört', 'Also heard')}: <span lang="ar" dir="rtl">${esc(r.extra.slice(0, 12).join(' '))}</span></p>` : ''}
  ${r.self ? '' : `<p class="note">${L('Geprüft werden die Wörter und erkennbare Buchstabenverwechslungen. Tadschwid, Dehnungen und feine Aussprache kann die Spracherkennung nicht sicher beurteilen; dafür braucht es ein geschultes Ohr.', 'Words and recognisable letter mix-ups are checked. Tajwid, lengthening and fine pronunciation cannot be judged reliably by speech recognition; that needs a trained ear.')}</p>`}`;
}
const points = (r, n) => Math.round(r.pct / 100 * Math.min(60, 10 + n * 1.2)) + (r.pct === 100 && !r.peeks && !r.self ? 10 : 0);
function result(c, r) {
  const u = c.u, was = done(u), jd = juzDone(u.j) === 1, p = points(r, r.exp.length); award(p); if (r.pct === 100 && !r.self) S.peekless++;
  review(u.id, r.pct); const q = S.u[u.id].q || 0, now = done(u); if (now && !was) award(20); save();
  const nx = nextUnit(u.j), juz = !jd && juzDone(u.j) === 1;
  const head = juz ? L(`Dschuz ${u.j} ist geschafft. Dschuz ${u.j - 1} ist jetzt offen.`, `Juz ${u.j} is complete. Juz ${u.j - 1} is now open.`) : now && !was ? L('Lektion gemeistert', 'Lesson mastered') : r.pct >= PASS_R ? L('Gut vorgesagt', 'Well recited') : L('Fast. Noch einmal üben', 'Almost. Practise once more');
  frame(1, `<div class="card"><div class="center card"><svg viewBox="0 0 2 2" width="96" height="96" aria-hidden="true"><path d="${starPath(1, 1, 1)}" fill="var(${now ? '--turqf' : '--field'})"/></svg><p class="big">${r.pct} %</p><h2>${esc(head)}</h2><p>+${p + (now && !was ? 20 : 0)} ${L('Punkte', 'points')}</p>${r.pct >= PASS_R && q < PASS_Q ? `<p>${L('Zum Freischalten fehlen noch die Tafsir-Fragen.', 'The tafsir questions are still needed to unlock the next part.')}</p>` : r.pct < PASS_R ? `<p>${L(`Ab ${PASS_R} % wird der nächste Abschnitt frei.`, `The next part opens at ${PASS_R}%.`)}</p>` : ''}</div>${report(r, c.vs)}</div>`,
    `<button class="btn soft" id="r">${L('Noch einmal vorsagen', 'Recite again')}</button>${r.pct >= PASS_R && q < PASS_Q ? `<button class="btn red" id="n">${L('Zu den Tafsir-Fragen', 'To the tafsir questions')}</button>` : now && nx ? `<button class="btn red" id="n">${L('Nächste Lektion', 'Next lesson')}: ${esc(sName(nx.s))} ${nx.a}–${nx.b}</button>` : `<button class="btn" id="n">${L('Fertig', 'Done')}</button>`}`);
  $('#r').onclick = () => c.go(3); $('#n').onclick = r.pct >= PASS_R && q < PASS_Q ? () => c.go(1) : now && nx ? () => startLesson(nx) : close;
}
/** free practice or a due review */
export async function practise({ s, a, b, mode = 'recite', id, show }) {
  open(); frame(0, `<p class="center">${L('Wird geladen …', 'Loading …')}</p>`);
  let vs, all; try { vs = await verses(s, a, b); all = await verses(s); } catch { toast(L('Konnte nicht geladen werden.', 'Could not be loaded.')); return close(); }
  const c = { vs, all, free: true }, whole = a === 1 && b === surah(s)[4];
  if (mode === 'quiz') return quiz(c); if (mode === 'order') return order(c, 0); if (mode === 'next') return follow(c);
  const go = () => recite({ vs, show, p: .1, onDone: r => {
    const p = points(r, r.exp.length); award(p); if (r.pct === 100 && !r.self) S.peekless++; if (id) review(id, r.pct); if (whole) S.w[s] = Math.max(S.w[s] || 0, r.pct); save();
    frame(1, `<div class="card"><div class="center card"><p class="big">${r.pct} %</p><h2>${r.pct >= 95 ? L('Sehr sicher vorgesagt', 'Recited with confidence') : r.pct >= PASS_R ? L('Gut vorgesagt', 'Well recited') : L('Weiter üben lohnt sich', 'Keep practising')}</h2><p>+${p} ${L('Punkte', 'points')}</p>${id ? `<p>${L('Nächste Wiederholung', 'Next review')}: ${new Date(S.u[id].due + 'T12:00').toLocaleDateString(S.set.lang, { day: 'numeric', month: 'long' })}</p>` : ''}</div>${report(r, vs)}</div>`, `<button class="btn soft" id="r">${L('Noch einmal', 'Again')}</button><button class="btn" id="n">${L('Fertig', 'Done')}</button>`);
    $('#r').onclick = go; $('#n').onclick = close;
  } }); go();
}
