// Install, offline storage, backup.
import { S, L, $, esc, META, save, restore, sName, surah, json } from './core.js';
import { ic, toast, sheet, closeSheet } from './ui.js';
import { rec, timed, verseUrl, surahUrl } from './reciters.js';
import { EXACT, wordFile, letterFile } from './mark.js';

const AUDIO = 'itqan-audio', DATA = 'itqan-data-1'; let ask;
export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export function startPwa() {
  navigator.serviceWorker?.register('sw.js').catch(e => console.warn('sw', e));
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
}
async function install() {
  if (ask) { ask.prompt(); await ask.userChoice; ask = null; return; }
  sheet(`<ol class="steps">${(ios ? [L('Öffnen Sie diese Seite in Safari.', 'Open this page in Safari.'), L('Tippen Sie auf „Teilen“, das Quadrat mit dem Pfeil nach oben.', 'Tap “Share”, the square with the arrow.'), L('Wählen Sie „Zum Home-Bildschirm“ und dann „Hinzufügen“.', 'Choose “Add to Home Screen”, then “Add”.')] : [L('Öffnen Sie diese Seite in Chrome.', 'Open this page in Chrome.'), L('Tippen Sie oben rechts auf das Menü mit den drei Punkten.', 'Tap the menu with the three dots at the top right.'), L('Wählen Sie „App installieren“ oder „Zum Startbildschirm hinzufügen“.', 'Choose “Install app” or “Add to Home screen”.')]).map(x => `<li>${x}</li>`).join('')}</ol>`, L('Als App installieren', 'Install as an app'));
}
/* ---------- audio offline ---------- */
const urls = (r, s) => timed(r) ? [surahUrl(r, s)] : Array.from({ length: surah(s)[4] }, (_, i) => verseUrl(r, s, i + 1));
export async function hasOffline(s) { if (!window.caches) return false; const c = await caches.open(AUDIO), r = rec(S.set.rec); for (const u of urls(r, s).reverse()) if (!await c.match(u)) return false; return true; }
export async function saveOffline(s, on) {
  navigator.storage?.persist?.().catch(() => {}); const c = await caches.open(AUDIO), r = rec(S.set.rec), l = urls(r, s); let n = 0, i = 0;
  if (timed(r)) await json('data/timing.json');
  if (EXACT.includes(r[0])) await Promise.all([json(wordFile(r[0])), json(letterFile)]);
  const work = async () => { while (i < l.length) { const u = l[i++]; if (!await c.match(u)) { const x = await fetch(u); if (!x.ok) throw Error(x.status); await c.put(u, x); } on(++n / l.length); } };
  await Promise.all(Array.from({ length: Math.min(5, l.length) }, work));
}
/* ---------- section in the settings ---------- */
const allData = () => ['data/roots.json', 'data/timing.json', ...EXACT.map(wordFile), letterFile, ...Object.entries(META.chunks).flatMap(([k, v]) => v.map((_, i) => `data/${k}/${i}.json`))].map(p => p + '.gz');
export const appSection = () => `<section><h2>${L('App auf diesem Gerät', 'App on this device')}</h2><div class="appbox">
  ${installed() ? '' : `<button class="btn red" id="pin">${L('Als App installieren', 'Install as an app')}</button>`}
  <button class="btn soft" id="pall">${L('Alle Tafsire und Hadithe offline speichern (44 MB)', 'Save all tafsir and hadith offline (44 MB)')}</button>
  <button class="btn soft" id="pdel">${L('Gespeicherte Rezitationen löschen', 'Delete saved recitations')}</button>
  <button class="btn soft" id="pout">${L('Fortschritt sichern', 'Back up progress')}</button><button class="btn soft" id="pin2">${L('Sicherung laden', 'Load backup')}</button><input type="file" id="pf" accept="application/json,.json" hidden></div>
  <p class="note" id="puse" style="margin-top:12px"></p></section>`;
export function bindApp() {
  const use = () => navigator.storage?.estimate?.().then(e => { const x = $('#puse'); if (x) x.textContent = L(`Belegter Speicher auf dem Gerät: ${Math.round((e.usage || 0) / 1e6)} MB. Koran, Übersetzung und Wort für Wort sind nach dem ersten Öffnen immer offline da. Ihr Fortschritt liegt nur auf diesem Gerät, sichern Sie ihn ab und zu.`, `Storage used on this device: ${Math.round((e.usage || 0) / 1e6)} MB. Quran, translation and word by word are always available offline after the first start. Your progress is kept on this device only, so back it up now and then.`); }).catch(() => {});
  use(); $('#pin')?.addEventListener('click', install);
  $('#pall').onclick = async e => { const b = e.currentTarget, l = allData(); let n = 0, i = 0; b.disabled = true; navigator.storage?.persist?.().catch(() => {});
    try { const c = await caches.open(DATA); await Promise.all(Array.from({ length: 5 }, async () => { while (i < l.length) { const u = new URL(l[i++], document.baseURI).href; if (!await c.match(u)) { const r = await fetch(u); if (!r.ok) throw Error(r.status); if (!await c.match(u)) await c.put(u, r); } b.textContent = `${Math.round(100 * ++n / l.length)} %`; } })); b.textContent = L('Alles ist offline gespeichert', 'Everything is saved offline'); }
    catch { b.disabled = false; b.textContent = L('Noch einmal versuchen', 'Try again'); toast(L('Das Speichern wurde unterbrochen.', 'Saving was interrupted.')); } use(); };
  $('#pdel').onclick = async () => { if (!confirm(L('Alle gespeicherten Rezitationen von diesem Gerät löschen?', 'Delete all saved recitations from this device?'))) return; await caches.delete(AUDIO); toast(L('Gelöscht', 'Deleted')); use(); };
  $('#pout').onclick = async () => { const f = new File([JSON.stringify(S)], `itqan-sicherung-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] }) && matchMedia('(pointer:coarse)').matches) return navigator.share({ files: [f] }).catch(() => {});
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); };
  $('#pin2').onclick = () => $('#pf').click();
  $('#pf').onchange = async e => { try { restore(JSON.parse(await e.target.files[0].text())); toast(L('Sicherung geladen', 'Backup loaded')); dispatchEvent(new Event('refresh')); } catch { toast(L('Diese Datei ist keine Itqan-Sicherung.', 'This file is not an Itqan backup.')); } };
}
