// Recitation: reciters, single verses, whole surahs, listening loop.
import { S, L, $, $$, esc, save, sName, surah, json } from './core.js';
import { ic, toast, sheet, closeSheet } from './ui.js';
import { GROUPS, rec, timed, verseUrl, surahUrl } from './reciters.js';
import { mark, unmark } from './mark.js';

export const recName = (id = S.set.rec) => rec(id)[1];
export const recSelect = (id = 'rc') => `<select id="${id}" aria-label="${L('Rezitator', 'Reciter')}">${GROUPS.map(g => `<optgroup label="${L(g[0], g[1])}">${g[2].map(r => `<option value="${r[0]}" ${r === rec(S.set.rec) ? 'selected' : ''}>${esc(r[1])}</option>`).join('')}</optgroup>`).join('')}</select>`;

let au, btn, run = 0, pre;
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const say = (el, src, rate = 1) => new Promise((ok, no) => { el.onended = ok; el.onerror = no; el.src = src; el.playbackRate = rate; el.play().catch(no); });
/** plays one verse and resolves with its length in ms; with `flow` a surah file keeps running into the next verse */
async function one(el, s, a, rate = 1, flow = false) {
  const r = rec(S.set.rec);
  if (!timed(r)) {
    if (a < surah(s)[4]) { pre = new Audio(); pre.preload = 'auto'; pre.src = verseUrl(r, s, a + 1); }
    const done = say(el, verseUrl(r, s, a), rate); mark(el, r[0], s, a); await done; return el.duration / rate * 1000;
  }
  const T = (await json('data/timing.json'))[r[0]][s], t0 = T[a * 2 - 2] / 1000, t1 = T[a * 2 - 1] / 1000, src = surahUrl(r, s); if (el !== au) return 0;
  mark(el, r[0], s, a, t0, (t1 - t0) * 1000);
  await new Promise((ok, no) => {
    let id; const end = e => { clearInterval(id); e ? no(e) : ok(); };
    const go = () => { if (el !== au) return end(); if (Math.abs(el.currentTime - t0) > (flow && a > 1 ? 1.5 : .05) || el.ended) el.currentTime = t0; el.playbackRate = rate; el.play().catch(e => el === au && end(e));
      id = setInterval(() => { if (el !== au) end(); else if (el.ended || (!el.seeking && el.currentTime >= t1 && el.currentTime < t1 + 30)) { if (!flow) el.pause(); end(); } }, 40); };
    el.onended = null; el.onerror = () => el === au && end(Error('audio'));
    if (el.dataset.f === src) go(); else { el.dataset.f = src; el.src = src; el.onloadedmetadata = () => { el.onloadedmetadata = null; go(); }; el.load(); }
  });
  return (t1 - t0) / rate * 1000;
}
function media(s) { if (!navigator.mediaSession) return; try { navigator.mediaSession.metadata = new MediaMetadata({ title: sName(s), artist: recName(), album: 'Itqan', artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] }); for (const k of ['pause', 'stop']) navigator.mediaSession.setActionHandler(k, () => { stopAudio(); follow(0); }); } catch {} }
const lost = () => toast(navigator.onLine ? L('Die Aufnahme lässt sich nicht abspielen.', 'The recording cannot be played.') : L('Ohne Internet laufen nur gespeicherte Suren.', 'Without internet only saved surahs play.'));
/** plays verses a..to of surah s; `on(verse)` runs at each verse and with 0 at the end */
export async function play(s, a, b, to = a, on) {
  if (btn === b) { stopAudio(); return; } stopAudio();
  const my = ++run, el = au = new Audio(SILENT); btn = b; b.on = on; media(s); b.querySelector('svg').outerHTML = ic('stop'); b.setAttribute('aria-pressed', 'true');
  el.play().catch(() => {}); // unlocks the element inside the tap, before the file has arrived
  try { for (let v = a; v <= to; v++) { on?.(v); await one(el, s, v, 1, v < to); if (my !== run) return; } stopAudio(); }
  catch { if (my === run) { stopAudio(); lost(); } }
}
export function stopAudio() {
  run++; au?.pause(); unmark(); const b = btn; au = btn = null; $('#dock').hidden = true; document.body.classList.remove('dock');
  if (b) { const x = b.querySelector('svg'); if (x) x.outerHTML = ic('play'); b.removeAttribute('aria-pressed'); b.on?.(0); }
}
/** marks and centres the verse that is being recited */
export function follow(v) { $('.vs.now')?.classList.remove('now'); const e = v && $('#v' + v); if (e) { e.classList.add('now'); e.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }

/* ---------- listening loop ---------- */
const opt = (v, list) => list.map(([x, t]) => `<option value="${x}" ${x === v ? 'selected' : ''}>${t}</option>`).join('');
export function loopSheet(s, a = 1, b = Math.min(surah(s)[4], 5)) {
  const N = surah(s)[4], o = S.set.loop, num = v => Array.from({ length: N }, (_, i) => `<option ${i + 1 === v ? 'selected' : ''}>${i + 1}</option>`).join('');
  const m = sheet(`<p class="mute">${L(`${esc(sName(s))}: hören, in der Pause nachsprechen, bis es sitzt.`, `${esc(sName(s))}: listen, repeat in the pause, until it sticks.`)}</p>
  <div class="grid"><label>${L('Von Vers', 'From verse')}<select id="la">${num(a)}</select></label><label>${L('Bis Vers', 'To verse')}<select id="lb">${num(b)}</select></label></div>
  <div class="grid"><label>${L('Jeden Vers', 'Each verse')}<select id="le">${opt(o.each, [1, 2, 3, 5, 7, 10].map(n => [n, n + L(' Mal', '×')]))}</select></label><label>${L('Den ganzen Abschnitt', 'Whole passage')}<select id="ll">${opt(o.all, [...[1, 2, 3, 5, 10].map(n => [n, n + L(' Mal', '×')]), [0, L('ohne Ende', 'endless')]])}</select></label></div>
  <div class="grid"><label>${L('Pause zum Nachsprechen', 'Pause to repeat')}<select id="lg">${opt(o.gap, [[0, L('keine', 'none')], [1, L('so lang wie der Vers', 'as long as the verse')], [1.5, L('etwas länger', 'a little longer')], [2, L('doppelt so lang', 'twice as long')]])}</select></label><label>${L('Tempo', 'Speed')}<select id="lr">${opt(o.rate, [[.75, L('langsam', 'slow')], [1, 'normal'], [1.25, L('schneller', 'faster')]])}</select></label></div>
  <label>${L('Rezitator', 'Reciter')}${recSelect('lc')}</label><button class="btn red" id="lo">${L('Hör-Schleife starten', 'Start listening loop')}</button>`, L('Hör-Schleife', 'Listening loop'));
  const f = id => +$('#' + id, m).value;
  $('#la', m).onchange = () => { if (f('lb') < f('la')) $('#lb', m).value = f('la'); }; $('#lb', m).onchange = () => { if (f('la') > f('lb')) $('#la', m).value = f('lb'); };
  $('#lc', m).onchange = e => { S.set.rec = e.target.value; save(); const r = $('#rc'); if (r) r.value = S.set.rec; };
  $('#lo', m).onclick = () => { S.set.loop = { each: f('le'), all: f('ll'), gap: f('lg'), rate: f('lr') }; save(); const A = f('la'), B = f('lb'); closeSheet(); loop(s, A, B); };
}
export async function loop(s, a, b) {
  stopAudio(); const my = ++run, o = S.set.loop, el = au = new Audio(SILENT), d = $('#dock'); let paused = false, wake; el.play().catch(() => {});
  d.innerHTML = `<div><button class="ic" id="dp" aria-label="${L('Pause', 'Pause')}">${ic('pause')}</button><div><b id="dt"></b><span id="ds"></span><div class="bar"><i id="db" style="width:0"></i></div></div><button class="ic" id="dx" aria-label="${L('Beenden', 'Stop')}">${ic('x')}</button></div>`; d.hidden = false; document.body.classList.add('dock');
  $('#dx').onclick = () => { stopAudio(); follow(0); };
  $('#dp').onclick = e => { paused = !paused; e.currentTarget.innerHTML = ic(paused ? 'play' : 'pause'); e.currentTarget.setAttribute('aria-label', paused ? L('Weiter', 'Resume') : 'Pause'); if (paused) el.pause(); else { if (el.src && !el.ended) el.play().catch(() => {}); wake?.(); } };
  const total = (b - a + 1) * o.each * (o.all || 1); let n = 0;
  const wait = ms => new Promise(r => { let left = ms, t0; const go = () => { t0 = Date.now(); const id = setInterval(() => { if (my !== run) { clearInterval(id); r(); } else if (paused) { clearInterval(id); left -= Date.now() - t0; wake = go; } else if (Date.now() - t0 >= left) { clearInterval(id); r(); } }, 60); }; go(); });
  try {
    for (let k = 1; !o.all || k <= o.all; k++) for (let v = a; v <= b; v++) { follow(v);
      for (let i = 1; i <= o.each; i++) {
        $('#dt').textContent = `${sName(s)} ${s}:${v}`; $('#ds').textContent = L(`Zuhören, ${i} von ${o.each}`, `Listen, ${i} of ${o.each}`) + (o.all !== 1 ? L(`, Runde ${k}`, `, round ${k}`) : ''); d.classList.remove('you');
        const len = await one(el, s, v, o.rate); if (my !== run) return; unmark();
        if (o.gap) { $('#ds').textContent = L('Jetzt Sie: nachsprechen', 'Your turn: repeat'); d.classList.add('you'); await wait(len * o.gap + 400); if (my !== run) return; }
        $('#db').style.width = 100 * (++n % total || (o.all ? total : 0)) / total + '%';
      } }
    stopAudio(); follow(0); toast(L('Hör-Schleife beendet', 'Loop finished'));
  } catch { if (my === run) { stopAudio(); follow(0); lost(); } }
}
