// Shared drawing helpers.
import { S, L, $, esc } from './core.js';
const I = {
  path: '<path d="M12 2l2.6 3.4 4.4-.4-.4 4.4L22 12l-3.4 2.6.4 4.4-4.4-.4L12 22l-2.6-3.4-4.4.4.4-4.4L2 12l3.4-2.6L5 5l4.4.4z"/>',
  read: '<path d="M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.600 5-2 9-2V4c-4 0-7 .4-9 2zM12 6v14"/>', mic: '<rect x="9" y="2.500" width="6" height="11.500" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3.500"/>',
  prog: '<path d="M4 20V11M10 20V4M16 20v-7M21 20H2.500"/>', play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 2.500v5M16 2.500v5M8 15l2.500 2.500L16 13"/>', loop: '<path d="M4 11a7 7 0 0112-5l3 3M20 13a7 7 0 01-12 5l-3-3M19 4v5h-5M5 20v-5h5"/>', x: '<path d="M5 5l14 14M19 5L5 19"/>',
  left: '<path d="M15 4l-8 8 8 8"/>', right: '<path d="M9 4l8 8-8 8"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>', check: '<path d="M4 12.500l5 5L20 6.500"/>',
  fire: '<path d="M12 22a7 7 0 007-7c0-5-4-6-4-11-4 2-5 5-5 8-1-.6-2-2-2-3.500C6 10 5 12.500 5 15a7 7 0 007 7z"/>', gem: '<path d="M7 4h10l4 6-9 10L3 10zM3 10h18"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
};
export const ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
/** eight-pointed star; points touch at radius r */
export function starPath(x, y, r) { let d = ''; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, q = k % 2 ? r * .7654 : r; d += (k ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(3) + ' ' + (y + q * Math.sin(a)).toFixed(3); } return d + 'Z'; }
export const star = (label, fill) => `<span class="star"><svg viewBox="0 0 2 2" aria-hidden="true"><path d="${starPath(1, 1, 1)}" fill="${fill || 'var(--field)'}"/></svg><span>${label}</span></span>`;
export const bar = p => `<div class="bar" role="progressbar" aria-valuenow="${Math.round(p * 100)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p * 100}%"></i></div>`;
let tt; export function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2600); }
export const fail = () => `<p class="note" style="padding:24px 0">${L('Dieser Teil konnte nicht geladen werden. Bitte Verbindung prüfen und noch einmal öffnen.', 'This part could not be loaded. Please check your connection and open it again.')}</p>`;
export const wait = () => `<p class="mute" style="padding:24px 0">${L('Wird geladen …', 'Loading …')}</p>`;
export const arNum = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
export const pick = (de, en) => (S.set.lang === 'en' ? en || de : de || en);
/** commentary text: editor's footnotes [[…]] small, page marks dropped */
export const prose = t => esc(t.replace(/\(p-[^)]*\)/g, '')).replace(/\[\[([\s\S]*?)\]\]/g, '<span class="fn">[$1]</span>');
/* bottom sheet */
let back;
export function sheet(html, title) {
  const e = $('#sheet'); if (e.hidden) back = document.activeElement;
  e.innerHTML = `<div class="sh" role="dialog" aria-modal="true" aria-label="${title}"><div class="sht"><h2>${title}</h2><button class="ic" aria-label="${L('Schließen', 'Close')}">${ic('x')}</button></div>${html}</div>`; e.hidden = false; document.body.style.overflow = 'hidden';
  e.onclick = x => { if (x.target === e || x.target.closest('a')) closeSheet(); }; $('.sht button', e).onclick = closeSheet; $('.sht button', e).focus(); return e;
}
export function closeSheet() { const e = $('#sheet'); if (e.hidden) return false; e.hidden = true; e.innerHTML = ''; if ($('#lesson').hidden) document.body.style.overflow = ''; if (back?.isConnected) back.focus({ preventScroll: true }); return true; }
