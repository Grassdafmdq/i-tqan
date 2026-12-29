// Microphone to Arabic text: browser recognition first, Claude dictation second.
import { caps } from './core.js';
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let blocked = false;
export const canListen = () => (!!SR && !blocked) || !!caps.dictation;
export function listen({ onText, onEnd }) {
  let fin = '', live = true, rec, off = [], fast = 0;
  const finish = why => { if (!live) return; live = false; off.forEach(f => f()); onEnd(why, fin); };
  const viaDictation = () => {
    const d = caps.dictation; if (!d) return finish('denied');
    off = [d.onPartial(({ text }) => onText(fin + ' ' + text)), d.onFinal(({ text }) => { fin += text; onText(fin); }), d.onState(({ state, reason }) => { if (state === 'idle') finish(reason === 'stopped' || reason === 'viewer_stopped' ? 'done' : reason === 'not_granted' ? 'denied' : reason); })];
    d.start({ language: 'ar' }).catch(e => finish(e?.code === 'not_granted' ? 'denied' : e?.code || 'error'));
  };
  if (SR && !blocked) {
    const go = () => {
      rec = new SR(); rec.lang = 'ar-SA'; rec.continuous = true; rec.interimResults = true; const base = fin, t0 = Date.now(); let part = '';
      rec.onresult = e => { let f = '', p = ''; for (const r of e.results) r.isFinal ? f += ' ' + r[0].transcript : p += ' ' + r[0].transcript; fin = base + f; part = p; onText(fin + p); };
      rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { blocked = true; rec.onend = null; finish('denied'); } else if (e.error === 'audio-capture') { rec.onend = null; finish('nomic'); } else if (e.error === 'network') { rec.onend = null; finish('network'); } };
      rec.onend = () => { if (part && !fin.endsWith(part)) fin += part; if (!live) return; if (rec.stopping) return finish('done'); fast = Date.now() - t0 < 700 ? fast + 1 : 0; if (fast > 4) return finish('error'); go(); };
      try { rec.start(); } catch { finish('error'); }
    };
    go();
  } else viaDictation();
  return { stop() { if (rec) { rec.stopping = true; try { rec.stop(); } catch {} setTimeout(() => finish('done'), 1500); } else caps.dictation?.stop().catch(() => {}); } };
}
/** plain recording, so that learners can hear themselves beside the reciter */
export async function record() {
  const st = await navigator.mediaDevices.getUserMedia({ audio: true }), mr = new MediaRecorder(st), ch = [];
  mr.ondataavailable = e => ch.push(e.data); mr.start();
  return () => new Promise(r => { mr.onstop = () => { st.getTracks().forEach(t => t.stop()); r(URL.createObjectURL(new Blob(ch, { type: mr.mimeType }))); }; mr.stop(); });
}
