// ================= الأصوات: تسجيلات حقيقية (CC0 - GGBotNet) =================
const AU = { C: null, muted: false, buf: {}, master: null, eng: null, horn: null, siren: null, noise: null, ready: false };
export { AU };
const FILES = ['Car_Engine_Loop', 'Car2_Engine_Loop', 'Car_Engine_Start_Up', 'Car_Horn', 'Car_Door_Open', 'Car_Door_Close', 'Car_Hood_Open', 'Car_Hood_Close', 'Car_Parking_Brake', 'Car_Acceleration'];
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export async function audioInit() {
  if (AU.C) { AU.C.resume && AU.C.resume(); return }
  try {
    const C = new (window.AudioContext || window.webkitAudioContext)(); AU.C = C;
    const comp = C.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 3; comp.connect(C.destination);
    AU.master = C.createGain(); AU.master.gain.value = AU.muted ? 0 : .9; AU.master.connect(comp);
    const nb = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = nb.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = (b + .02 * w) / 1.02; d[i] = w * .5 + b * 3 } AU.noise = nb;
    await Promise.all(FILES.map(async f => { try { const r = await fetch('assets/snd/' + f + '.mp3'); AU.buf[f] = await C.decodeAudioData(await r.arrayBuffer()) } catch (e) { } }));
    buildEngine(); buildAmbience(); AU.ready = true;
  } catch (e) { AU.C = null }
}
function loop(name, gain = 0) { const C = AU.C, s = C.createBufferSource(); s.buffer = AU.buf[name]; s.loop = true; const g = C.createGain(); g.gain.value = gain; s.connect(g); s.start(0, Math.random() * (s.buffer ? s.buffer.duration : 0)); return { s, g } }
// الماتور: طبقتين (رايق + عالي) بيتغيّروا مع الـ RPM + فلتر مع دواسة البنزين
function buildEngine() { const C = AU.C; if (!AU.buf.Car_Engine_Loop) return;
  const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; lp.Q.value = .7;
  const out = C.createGain(); out.gain.value = 0; lp.connect(out); out.connect(AU.master);
  const low = loop('Car_Engine_Loop'), high = loop(AU.buf.Car2_Engine_Loop ? 'Car2_Engine_Loop' : 'Car_Engine_Loop');
  low.g.connect(lp); high.g.connect(lp);
  // خشخشة الشكمان المخروم
  const n = C.createBufferSource(); n.buffer = AU.noise; n.loop = true; const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = .6; const ng = C.createGain(); ng.gain.value = 0;
  n.connect(bp); bp.connect(ng); ng.connect(lp); n.start();
  AU.eng = { low, high, lp, out, ng }; }
export function engineSound(on, rpm, thr, rough, exhaust) { const E = AU.eng; if (!E) return; const t = AU.C.currentTime;
  const r = Math.max(rpm, 300);
  E.low.s.playbackRate.setTargetAtTime(clamp(r / 850, .5, 2.6), t, .05);
  E.high.s.playbackRate.setTargetAtTime(clamp(r / 2600, .55, 2.1), t, .05);
  const x = clamp((r - 1500) / 1800, 0, 1); // الانتقال من الرايق للعالي
  E.low.g.gain.setTargetAtTime(1 - x * .85, t, .08); E.high.g.gain.setTargetAtTime(x * 1.1, t, .08);
  E.lp.frequency.setTargetAtTime(900 + thr * 3200 + (exhaust ? 2500 : 0), t, .08);
  E.ng.gain.setTargetAtTime(exhaust ? .25 + thr * .3 : 0, t, .1);
  let vol = on && !AU.muted ? .5 + thr * .35 : 0;
  if (on && rough && Math.random() < .1) vol *= .2; // الماتور بيفوّت
  E.out.gain.setTargetAtTime(vol, t, .05) }
export function oneShot(name, vol = 1, rate = 1) { if (!AU.C || AU.muted || !AU.buf[name]) return; const s = AU.C.createBufferSource(); s.buffer = AU.buf[name]; s.playbackRate.value = rate; const g = AU.C.createGain(); g.gain.value = vol; s.connect(g); g.connect(AU.master); s.start() }
export const starterSound = ok => { if (ok) oneShot('Car_Engine_Start_Up', .9); else { oneShot('Car_Engine_Start_Up', .8, .85); } };
// كلاكس: بيفضل شغال طول ما انت ضاغط
export function hornOn(vol = .9) { if (!AU.C || AU.muted || AU.horn || !AU.buf.Car_Horn) return; const C = AU.C, s = C.createBufferSource(); s.buffer = AU.buf.Car_Horn; s.loop = true;
  const d = s.buffer.duration; s.loopStart = d * .25; s.loopEnd = d * .7; const g = C.createGain(); g.gain.value = vol; s.connect(g); g.connect(AU.master); s.start(); AU.horn = { s, g } }
export function hornOff() { const h = AU.horn; if (!h) return; const t = AU.C.currentTime; h.g.gain.setTargetAtTime(0, t, .03); h.s.stop(t + .15); AU.horn = null }
export function farHorn(dist) { if (!AU.C || AU.muted || !AU.buf.Car_Horn) return; const C = AU.C, s = C.createBufferSource(); s.buffer = AU.buf.Car_Horn; s.playbackRate.value = rnd(.8, 1.25);
  const g = C.createGain(); g.gain.value = clamp(.5 - dist * .006, .05, .5); const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = clamp(4000 - dist * 30, 900, 4000);
  s.connect(lp); lp.connect(g); g.connect(AU.master); s.start(); if (Math.random() < .3) setTimeout(() => farHorn(dist), 260) }
export function sirenOn() { if (!AU.C || AU.muted || AU.siren) return; const C = AU.C, t = C.currentTime, o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 900;
  const l = C.createOscillator(); l.frequency.value = .55; const lg = C.createGain(); lg.gain.value = 380; l.connect(lg); lg.connect(o.frequency);
  const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2000; const g = C.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(.12, t + .5);
  o.connect(lp); lp.connect(g); g.connect(AU.master); o.start(); l.start(); AU.siren = { o, l, g } }
export function sirenOff() { const s = AU.siren; if (!s) return; const t = AU.C.currentTime; s.g.gain.setTargetAtTime(0, t, .2); s.o.stop(t + 1); s.l.stop(t + 1); AU.siren = null }
function burst(dur, f, q, vol) { if (!AU.C || AU.muted) return; const C = AU.C, t = C.currentTime, s = C.createBufferSource(); s.buffer = AU.noise;
  const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; const g = C.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  s.connect(bp); bp.connect(g); g.connect(AU.master); s.start(t, Math.random()); s.stop(t + dur + .05) }
function tone(f, dur, vol, type = 'sine', slide) { if (!AU.C || AU.muted) return; const C = AU.C, t = C.currentTime, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + .02) }
export const sCrash = () => { burst(.7, 500, .5, 1.2); tone(70, .5, .7, 'sine', .5); burst(.4, 3000, 2, .3) };
export const sThud = () => { tone(65, .28, .6, 'sine', .6); burst(.12, 300, 1, .35) };
export const sBump = () => { tone(55, .3, .6, 'sine', .7); burst(.2, 180, 1, .4) };
export const sClank = () => { tone(rnd(1400, 2600), .16, .08, 'triangle'); tone(rnd(3000, 4200), .1, .04, 'triangle') };
export const sWeld = () => burst(.25, 3500, 2, .2);
export const sCash = () => { tone(1300, .1, .06, 'triangle'); setTimeout(() => tone(1700, .12, .06, 'triangle'), 70) };
export const sScreech = () => burst(.55, 2600, 8, .35);
export const sCough = () => { burst(.3, 400, 1.5, .5); tone(45, .3, .35, 'sawtooth', .6) };
function buildAmbience() { const C = AU.C, n = C.createBufferSource(); n.buffer = AU.noise; n.loop = true; const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 280; const g = C.createGain(); g.gain.value = .09; n.connect(lp); lp.connect(g); g.connect(AU.master); n.start() }
export function setMute(m) { AU.muted = m; if (AU.master) AU.master.gain.setTargetAtTime(m ? 0 : .9, AU.C.currentTime, .05); if (m) { hornOff(); sirenOff() } }
