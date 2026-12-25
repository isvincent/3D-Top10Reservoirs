// 語音導覽：優先使用臺灣華語聲音，逐句朗讀並同步字幕；沒有語音時改以閱讀時間推進
const S = window.speechSynthesis;
export const speech = { on: true, rate: 1, voice: null, voices: [] };
function pick() { if (!S) return; const v = S.getVoices(); speech.voices = v.filter(x => /zh|cmn/i.test(x.lang)); const w = localStorage.getItem('twres-voice'), sc = x => (x.name === w ? 100 : 0) + (/TW|Hant/i.test(x.lang) ? 20 : /CN/i.test(x.lang) ? 5 : 1) + (/Natural|Online|Google|HsiaoChen|曉臻/i.test(x.name) ? 6 : 0) + (/HsiaoChen|曉臻/i.test(x.name) ? 2 : 0); speech.voice = speech.voices.sort((a, b) => sc(b) - sc(a))[0] || null; }
pick(); S?.addEventListener?.('voiceschanged', pick);
export const split = t => t.match(/[^。！？；]+[。！？；]?/g) || [t];
let job = 0, tm = 0;
export function stop() { job++; clearTimeout(tm); S?.cancel(); }
export function say(text, { onLine, onEnd, solo } = {}) {
  stop(); const id = job, L = split(text); let i = 0;
  const next = () => { if (id !== job) return; if (i >= L.length) { onLine?.(-1, 1); tm = setTimeout(() => id === job && onEnd?.(), 700); return; } const k = i++, s = L[k], ms = Math.max(1400, s.length * 205 / speech.rate); onLine?.(k, k / L.length); let done = false; const fin = () => { if (done || id !== job) return; done = true; clearTimeout(tm); next(); };
    if (!speech.on || !S || !speech.voice) { if (solo) return; tm = setTimeout(fin, ms); return; }
    const u = new SpeechSynthesisUtterance(s.replace(/m³/g, '立方公尺')); u.voice = speech.voice; u.lang = speech.voice.lang; u.rate = speech.rate; let st = false; u.onstart = () => { st = true; clearTimeout(tm); tm = setTimeout(fin, ms * 2.4 + 4000); }; const t0 = performance.now(); u.onend = () => { const el = performance.now() - t0; if (el < s.length * 45 / speech.rate) { clearTimeout(tm); tm = setTimeout(fin, solo ? 0 : ms - el); } else fin(); }; /* 引擎沒出聲就回報結束時，改用閱讀時間 */ u.onerror = e => { if (e.error !== 'interrupted' && e.error !== 'canceled') { if (!done) tm = setTimeout(fin, ms); } }; speech._u = u; S.speak(u); tm = setTimeout(() => { if (!st) { S.cancel(); tm = setTimeout(fin, ms); } }, 3500); };
  tm = setTimeout(next, 60);
}
