// @ts-nocheck
// ================= الأصوات: تسجيلات حقيقية (CC0 - GGBotNet) =================
const AU = { C: null, muted: false, buf: {}, master: null, eng: null, horn: null, siren: null, noise: null, ready: false };
export { AU };
const FILES = ['engine_idle', 'engine_high', 'Car_Engine_Loop', 'Car2_Engine_Loop', 'Car_Engine_Start_Up', 'Car_Horn', 'Car_Door_Open', 'Car_Door_Close', 'Car_Hood_Open', 'Car_Hood_Close', 'Car_Parking_Brake', 'Car_Acceleration'];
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
function loop(name, gain = 0) { const C = AU.C, s = C.createBufferSource(); s.buffer = AU.buf[name]; s.loop = true; if (s.buffer) { s.loopStart = .06; s.loopEnd = s.buffer.duration - .06 } const g = C.createGain(); g.gain.value = gain; s.connect(g); s.start(0, Math.random() * (s.buffer ? s.buffer.duration : 0)); return { s, g } }
// الماتور: طبقتين (رايق + عالي) بيتغيّروا مع الـ RPM + فلتر مع دواسة البنزين
function buildEngine() { const C = AU.C; const LO = AU.buf.engine_idle ? 'engine_idle' : 'Car_Engine_Loop', HI = AU.buf.engine_high ? 'engine_high' : (AU.buf.Car2_Engine_Loop ? 'Car2_Engine_Loop' : LO); if (!AU.buf[LO]) return;
  const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200; lp.Q.value = .5;
  const bass = C.createBiquadFilter(); bass.type = 'lowshelf'; bass.frequency.value = 180; bass.gain.value = 7;
  const out = C.createGain(); out.gain.value = 0; lp.connect(bass); bass.connect(out); out.connect(AU.master);
  const low = loop(LO), high = loop(HI); low.g.connect(lp); high.g.connect(lp);
  // طبقة الدقّ: موجة بتردد الاشتعال (٤ سلندر = rpm/30) + توافقية — بتدّي جسم الماتور بدل الزنّ
  const shaper = C.createWaveShaper(), cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 2.5) } shaper.curve = cv;
  const o1 = C.createOscillator(); o1.type = 'sawtooth'; const o2 = C.createOscillator(); o2.type = 'triangle';
  const sg = C.createGain(); sg.gain.value = 0; const slp = C.createBiquadFilter(); slp.type = 'lowpass'; slp.frequency.value = 220; slp.Q.value = 1.2;
  o1.connect(shaper); o2.connect(shaper); shaper.connect(slp); slp.connect(sg); sg.connect(out); o1.start(); o2.start();
  // تقطيع خفيف يحاكي نبضات الشكمان
  const lfo = C.createOscillator(); lfo.type = 'square'; const lg = C.createGain(); lg.gain.value = .25; lfo.connect(lg); lg.connect(sg.gain); lfo.start();
  const n = C.createBufferSource(); n.buffer = AU.noise; n.loop = true; const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = .6; const ng = C.createGain(); ng.gain.value = 0;
  n.connect(bp); bp.connect(ng); ng.connect(lp); n.start();
  AU.eng = { low, high, lp, out, ng, o1, o2, sg, slp, lfo, own: LO === 'engine_idle' }; }
export function engineSound(on, rpm, thr, rough, exhaust) { const E = AU.eng; if (!E) return; const t = AU.C.currentTime;
  const r = Math.max(rpm, 300), k = E.own ? 1 : .8; // التسجيلات الأصلية عالية شوية فننزّلها
  E.low.s.playbackRate.setTargetAtTime(clamp(k * r / 900, .6, 1.45), t, .06);
  E.high.s.playbackRate.setTargetAtTime(clamp(k * r / 3200, .7, 1.4), t, .06);
  const x = clamp((r - 1800) / 2200, 0, 1);
  E.low.g.gain.setTargetAtTime(1 - x * .7, t, .1); E.high.g.gain.setTargetAtTime(x * .9, t, .1);
  const f = r / 30; E.o1.frequency.setTargetAtTime(f, t, .05); E.o2.frequency.setTargetAtTime(f * .5, t, .05); E.lfo.frequency.setTargetAtTime(f * .5, t, .05);
  E.slp.frequency.setTargetAtTime(140 + thr * 260, t, .08); E.sg.gain.setTargetAtTime((E.own ? .12 : .32) + thr * (E.own ? .1 : .25), t, .08);
  E.lp.frequency.setTargetAtTime(700 + thr * 1500 + (exhaust ? 1200 : 0), t, .08);
  E.ng.gain.setTargetAtTime(exhaust ? .2 + thr * .25 : 0, t, .1);
  let vol = on && !AU.muted ? .55 + thr * .3 : 0;
  if (on && rough && Math.random() < .1) vol *= .2;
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
// ===== V2: أصوات الشارع والورشة والبنزينة ومؤثرات كوميدية =====
const later = (ms, f) => setTimeout(f, ms);
export const sBoing = () => { tone(180, .35, .35, 'triangle', 2.6); later(90, () => tone(320, .25, .18, 'sine', .6)) };
export const sSadTrombone = () => [392, 370, 349, 311].forEach((f, i) => later(i * 420, () => { tone(f, i === 3 ? 1.1 : .4, .28, 'sawtooth', i === 3 ? .94 : 1); tone(f / 2, i === 3 ? 1.1 : .4, .12, 'triangle') }));
export const sFanfare = () => [523, 659, 784, 1047].forEach((f, i) => later(i * 110, () => { tone(f, .28, .22, 'square'); tone(f * 1.5, .2, .06, 'sine') }));
export const sClank2 = () => { const f = 900 + Math.random() * 1500; tone(f, .18, .2, 'square', .97); tone(f * 1.51, .14, .1, 'sine'); burst(.06, 4000, 3, .25) };
export const sWrench = () => { for (let i = 0; i < 7; i++) later(i * 45, () => burst(.04, 1800 + Math.random() * 600, 4, .3)) };
export function sPump(on) { if (!AU.C || AU.muted) return; const C = AU.C, t = C.currentTime;
  if (on && !AU.pump) { const o = C.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 95; const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; const g = C.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(.12, t, .1);
    o.connect(lp); lp.connect(g); g.connect(AU.master); o.start(); AU.pump = { o, g }; burst(.08, 2500, 3, .3) }
  else if (!on && AU.pump) { const p = AU.pump; p.g.gain.setTargetAtTime(0, t, .08); p.o.stop(t + .5); AU.pump = null; tone(1200, .08, .2, 'square'); later(120, () => tone(1500, .1, .2, 'square')) } }
// همهمة ناس (بتعلى لما تكون جنب زحمة) + زقزقة عصافير من وقت للتاني
export function setCrowd(level) { if (!AU.C || !AU.ready) return; const C = AU.C;
  if (!AU.crowd) { const n = C.createBufferSource(); n.buffer = AU.noise; n.loop = true; const bp = C.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = .9;
    const am = C.createGain(); am.gain.value = .5; const lfo = C.createOscillator(); lfo.frequency.value = 3.3; const lg = C.createGain(); lg.gain.value = .35; lfo.connect(lg); lg.connect(am.gain); lfo.start();
    const g = C.createGain(); g.gain.value = 0; n.connect(bp); bp.connect(am); am.connect(g); g.connect(AU.master); n.start(); AU.crowd = { g, bp } }
  AU.crowd.g.gain.setTargetAtTime(AU.muted ? 0 : level * .07, C.currentTime, .6); AU.crowd.bp.frequency.setTargetAtTime(600 + Math.random() * 300, C.currentTime, 1);
  if (!AU.muted && Math.random() < .004) { const f = 2600 + Math.random() * 1200; for (let i = 0; i < 3; i++) later(i * 110, () => tone(f + i * 120, .07, .04, 'sine', 1.3)) } }

// راديو الشارع: نغمات أصلية خفيفة، مش أغاني محفوظة الحقوق
const RADIO_STEPS = [
  [0, 3, 7, 10, 7, 3, 0, 5],
  [0, 1, 5, 8, 12, 8, 5, 1],
  [0, 7, 3, 10, 8, 5, 3, 0],
];
let radio = null;
export function radioPlaying() { return !!radio }
export function radioOff() {
  if (!radio) return;
  clearInterval(radio.timer);
  try { radio.o.stop() } catch (e) {}
  radio = null;
}
export function radioOn() {
  if (!AU.C || AU.muted) return false;
  if (radio) return true;
  const C = AU.C, o = C.createOscillator(), g = C.createGain(), f = C.createBiquadFilter();
  o.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 1400;
  g.gain.value = 0; o.connect(f); f.connect(g); g.connect(AU.master); o.start();
  let step = 0, pat = 0;
  const tick = () => {
    if (!radio || AU.muted) return;
    const semi = RADIO_STEPS[pat][step % RADIO_STEPS[pat].length];
    const freq = 220 * Math.pow(2, semi / 12);
    const t0 = C.currentTime;
    o.frequency.setTargetAtTime(freq, t0, 0.02);
    g.gain.cancelScheduledValues(t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.045, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
    step++;
    if (step % RADIO_STEPS[pat].length === 0 && Math.random() < 0.35) pat = (pat + 1) % RADIO_STEPS.length;
  };
  tick();
  radio = { o, g, timer: setInterval(tick, 460) };
  return true;
}
export function radioToggle() { if (radio) { radioOff(); return false } return radioOn() }
