// تحديث الشارع بالليل: الساعة، الخماسين، النور، الراديو، المهام، وحفظ الرحلة
import * as THREE from 'three';
import { setAtmosphere, starsFollow } from './render';
import { setStreetGlow } from './world';
import { setHeadGlow } from './cars';
import { radioToggle, radioPlaying, radioOff, audioInit, sCash } from './audio';

const SAVE = 'ta3bana_run_v3';
const AR = '٠١٢٣٤٥٦٧٨٩';
const toAr = s => String(s).replace(/\d/g, d => AR[d]);
const rnd = (a, b) => a + Math.random() * (b - a);
const smooth = (x, a, b) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) };

let api = null;
let pending = null;
let didRestore = false;
let clockMin = 16 * 60 + 30;
let nightKm = 0;
let dust = 0;
let dustIn = false;
let nextDust = 800;
let lightMode = 'auto'; // auto | on | off
let claimed = {};
let saveAcc = 0;
let lineAcc = 12;
let beams = null;
let beamCar = null;
let mapCtx: CanvasRenderingContext2D = null;
let uiAcc = 0;
const LINES = [
  'المذيع: الزحمة على الكورنيش تقيلة.. خدوا جنب',
  'المذيع: الجو اتلبد تراب، هدّوا السواقة',
  'إعلان: كاوتشات عم صبحي.. بنشر لحد آخر الليل',
  'المذيع: في واحد زق عربيته قدام محطة مصر',
  'أغنية خفيفة على الطريق.. من غير ما تعلّي على الماتور',
  'المذيع: البنزينة اللي جاية على يمينك',
  'إعلان: ورشة الحاج رمضان فاتحة لحد المغرب',
];

const GOALS = [
  { id: 'fare2', n: 'وصّل راكبين', rw: 350, ok: s => (s.fares || 0) >= 2 },
  { id: 'fix1', n: 'صلّح عطل من غير ونش', rw: 250, ok: s => s.repairs >= 1 && s.tows === 0 },
  { id: 'radar', n: 'عدّي رادار بالراحة', rw: 200, ok: s => (s.radarOk || 0) >= 1 },
  { id: 'night', n: 'سوق ٢ كم بالليل', rw: 300, ok: () => nightKm >= 2 },
];

function nightOf(mins) {
  const h = ((mins % 1440) + 1440) % 1440 / 60;
  if (h >= 17) return smooth(h, 17.1, 19.3);
  if (h < 6.8) return 1 - smooth(h, 4.8, 6.6);
  return 0;
}
function phaseName(mins) {
  const h = ((mins % 1440) + 1440) % 1440 / 60;
  if (h < 5) return 'ليل';
  if (h < 7) return 'فجر';
  if (h < 16) return 'نهار';
  if (h < 18.4) return 'عصر';
  if (h < 19.6) return 'مغرب';
  return 'ليل';
}
function clockLabel() {
  const m = ((clockMin % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(Math.floor(m % 60)).padStart(2, '0');
  return toAr(hh + ':' + mm);
}

export function v3bind(a) {
  api = a;
  injectUi();
  const btn = document.getElementById('v3continue');
  if (btn) btn.hidden = !readSave();
  (window as any).__v3 = { setHour(h) { clockMin = h * 60 } }; (window as any).__v3addMin = mm => { clockMin += mm };
}

export function v3onMenu() {
  const btn = document.getElementById('v3continue');
  const save = readSave();
  if (btn) {
    btn.hidden = !save;
    btn.onclick = () => { pending = save; document.getElementById('go')?.click() };
  }
  const box = document.getElementById('v3missions');
  if (box) box.hidden = true;
  const map = document.getElementById('v3map');
  if (map) map.hidden = true;
  setAtmosphere(0, 0);
  setStreetGlow(0);
  setHeadGlow(0);
}

export function v3applyPending() {
  const P = api?.getP();
  if (!pending || !P) return false;
  const s = pending;
  pending = null;
  didRestore = true;
  P.money = s.money;
  P.dist = s.dist;
  P.fuel = s.fuel;
  P.temp = s.temp;
  if (s.wear) Object.assign(P.wear, s.wear);
  if (s.stats) Object.assign(P.stats, s.stats);
  P.z = s.z;
  P.x = s.x ?? 5.15;
  P.h = s.h || 0;
  clockMin = s.clock ?? clockMin;
  nightKm = s.nightKm || 0;
  claimed = s.claimed || {};
  P.nextFault = Math.max(P.nextFault || 0, P.dist + 380);
  P.fault = null;
  return true;
}

export function v3onPlay() {
  if (!didRestore) {
    clockMin = 16 * 60 + 30;
    nightKm = 0;
    claimed = {};
    dust = 0;
    dustIn = false;
    nextDust = rnd(650, 1100);
  } else {
    api.shout('رجّعناك لآخر ركنة.. كمّل الطريق', 'good');
  }
  didRestore = false;
  beams = null;
  beamCar = null;
  const box = document.getElementById('v3missions');
  if (box) box.hidden = false;
  const map = document.getElementById('v3map');
  if (map) map.hidden = false;
  paintMissions();
  paintClock();
}

export function v3onOver() {
  try { localStorage.removeItem(SAVE) } catch (e) {}
  radioOff();
  const map = document.getElementById('v3map');
  if (map) map.hidden = true;
}

function readSave() {
  try { return JSON.parse(localStorage.getItem(SAVE) || 'null') } catch (e) { return null }
}
function writeSave() {
  const P = api.getP();
  if (!P) return;
  const st = api.getState();
  if (!['drive', 'stalled', 'dialog', 'push', 'repair', 'paused', 'auto'].includes(st)) return;
  const data = {
    money: P.money, dist: P.dist, fuel: P.fuel, temp: P.temp, wear: P.wear, stats: P.stats,
    z: P.z, x: P.x, h: P.h, clock: clockMin, nightKm, claimed,
  };
  try { localStorage.setItem(SAVE, JSON.stringify(data)) } catch (e) {}
}

function ensureBeams() {
  const P = api.getP();
  if (!P?.mesh?.g || beamCar === P.mesh.g) return;
  beamCar = P.mesh.g;
  const L = P.L || 4;
  const mk = x => {
    const s = new THREE.SpotLight(0xfff3cc, 0, 34, 0.42, 0.55, 1.35);
    s.position.set(x, 0.68, -L * 0.48);
    s.target.position.set(x * 0.25, 0.15, -L * 0.48 - 16);
    s.castShadow = false;
    beamCar.add(s);
    beamCar.add(s.target);
    return s;
  };
  beams = [mk(-0.55), mk(0.55)];
}

function beamLevel(night, engine) {
  if (!engine) return 0;
  if (lightMode === 'off') return 0;
  if (lightMode === 'on') return Math.max(night, 0.8);
  return night > 0.38 ? night : 0;
}

export function v3tick(dt) {
  if (!api) return;
  const P = api.getP();
  if (!P) return;
  const st = api.getState();
  if (st === 'menu' || st === 'loading') return;
  const moving = st === 'drive' || st === 'stalled' || st === 'auto' || st === 'push';
  if (moving) clockMin += Math.abs(P.v) * dt * 0.09;
  const night = nightOf(clockMin);
  if (moving && night > 0.62) nightKm += Math.abs(P.v) * dt / 1000;

  if (st === 'drive' && dust <= 0 && P.dist > nextDust) {
    nextDust = P.dist + rnd(700, 1400);
    if (Math.random() < 0.6) {
      dustIn = true;
      api.shout(Math.random() < 0.5 ? 'خماسين! التراب غطّى الشارع.. هدّي' : 'مش شايف كويس.. قفل الشباك والنور', 'bad');
    }
  }
  if (dustIn) { dust = Math.min(1, dust + dt * 0.18); if (dust >= 1) dustIn = false }
  else if (dust > 0) dust = Math.max(0, dust - dt * 0.07);

  setAtmosphere(night, dust);
  setStreetGlow(night);
  const bk = beamLevel(night, P.engine && st !== 'over');
  setHeadGlow(bk);
  ensureBeams();
  if (beams) {
    const inside = api.getS?.().cam === 'in';
    const inten = bk <= 0 ? 0 : (inside ? 2.2 : 16) * bk;
    for (const s of beams) { s.intensity = inten; s.visible = inten > .01 }
  }
  starsFollow(P.x, P.z);

  if (st !== 'over' && st !== 'paused') {
    saveAcc += dt;
    if (saveAcc > 5) { saveAcc = 0; writeSave() }
    lineAcc -= dt;
    if (radioPlaying() && lineAcc <= 0 && st === 'drive') {
      lineAcc = rnd(16, 26);
      const tag = document.getElementById('v3tag');
      if (tag) tag.textContent = LINES[Math.floor(Math.random() * LINES.length)];
    }
  }
  uiAcc += dt; if (uiAcc > .25) { uiAcc = 0; paintClock(night); checkGoals(); if (st === 'drive' || st === 'stalled') drawMap() }
}

function checkGoals() {
  const P = api.getP();
  if (!P || api.getState() === 'over') return;
  let changed = false;
  for (const g of GOALS) {
    if (claimed[g.id]) continue;
    if (!g.ok(P.stats)) continue;
    claimed[g.id] = 1;
    P.money += g.rw;
    sCash();
    api.shout(`مهمة خلصت: ${g.n} (+${toAr(g.rw)} ج)`, 'good');
    changed = true;
  }
  if (changed) paintMissions();
}

function paintClock(night = 0) {
  const el = document.getElementById('v3clock');
  if (!el || !api.getP()) return;
  const st = api.getState();
  el.hidden = st === 'menu' || st === 'over' || st === 'loading';
  const light = lightMode === 'auto' ? (night > 0.38 ? 'نور أوتو' : 'نور لسه') : lightMode === 'on' ? 'النور شغال' : 'النور مقفول';
  el.innerHTML = `<b>${clockLabel()}</b><span>${phaseName(clockMin)} · ${light}</span>`;
}

function paintMissions() {
  const box = document.getElementById('v3missions');
  const P = api?.getP();
  if (!box || !P) return;
  box.innerHTML = '<b>مهام الرحلة</b>' + GOALS.map(g => {
    const on = !!claimed[g.id];
    return `<div class="${on ? 'on' : ''}">${on ? '✓' : '○'} ${g.n}<em>${toAr(g.rw)} ج</em></div>`;
  }).join('');
}

function drawMap() {
  const c = document.getElementById('v3map') as HTMLCanvasElement;
  const P = api.getP();
  if (!c || !P) return;
  if (!mapCtx) mapCtx = c.getContext('2d');
  const ctx = mapCtx, w = c.width, h = c.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(18,12,8,.55)';
  roundRect(ctx, 0, 0, w, h, 12); ctx.fill();
  ctx.fillStyle = 'rgba(180,170,150,.35)';
  ctx.fillRect(w * 0.38, 8, w * 0.24, h - 16);
  ctx.strokeStyle = 'rgba(255,201,40,.7)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(w * 0.5, 10); ctx.lineTo(w * 0.5, h - 18); ctx.stroke();
  const range = 200;
  const plot = (dz, x, col, r) => {
    if (dz < -30 || dz > range) return;
    const py = h - 18 - (dz / range) * (h - 28);
    const px = w * 0.5 + (x / 8) * (w * 0.22);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
  };
  const colors = { fuel: '#d7263d', tire: '#ffc928', mech: '#7eb6ff', elec: '#ff8aa0', smith: '#8fe08a' };
  for (const s of api.W.shops) plot(P.z - s.z, 6.2, colors[s.type] || '#fff', 4);
  for (const t of api.TR) {
    if (Math.abs(t.z - P.z) > range) continue;
    plot(P.z - t.z, t.x, 'rgba(255,255,255,.8)', 2.2);
  }
  ctx.fillStyle = '#ffc928';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h - 22);
  ctx.lineTo(w * 0.5 - 6, h - 10);
  ctx.lineTo(w * 0.5 + 6, h - 10);
  ctx.fill();
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function injectUi() {
  if (document.getElementById('v3css')) return;
  const st = document.createElement('style');
  st.id = 'v3css';
  st.textContent = `
.v3badge{display:inline-block;margin:2px 0 8px;padding:2px 10px;border-radius:999px;background:#25170c;color:#ffc928;font:14px/1.4 Lalezar,Cairo,sans-serif}
#v3continue{margin-bottom:8px;background:linear-gradient(180deg,#ffe27a,#ffc928)!important;color:#25170c!important;border-bottom-color:#b97d00!important}
#v3clock{display:flex;flex-direction:column;align-items:flex-start;padding:4px 12px;pointer-events:none}
#v3clock b{font:22px/1 Lalezar,Cairo,sans-serif;color:#ffc928}
#v3clock span{font-size:11px;font-weight:700;color:#f1e3c2}
#v3missions{position:fixed;top:calc(max(10px,env(safe-area-inset-top)) + 58px);inset-inline-start:12px;z-index:5;padding:5px 10px;width:auto;max-width:min(46vw,210px);pointer-events:auto;cursor:pointer;text-align:right;opacity:.9}#v3missions:not(.open) div{display:none}#v3missions:not(.open) b::after{content:' ▾'}
#v3missions b{display:block;font-size:12px;margin-bottom:4px}
#v3missions div{display:flex;justify-content:space-between;gap:6px;font-size:12px;font-weight:800;opacity:.72}
#v3missions div.on{opacity:1;color:#14301c}
#v3missions em{font-style:normal;color:#8a5a00}
#v3map{position:fixed;top:calc(max(10px,env(safe-area-inset-top)) + 96px);inset-inline-start:12px;z-index:5;width:62px;height:86px;border-radius:10px;pointer-events:none;opacity:.82}
#v3radio{position:fixed;top:calc(max(10px,env(safe-area-inset-top)) + 8px);inset-inline-end:118px;z-index:6;width:auto;min-width:72px;height:40px;padding:0 12px;font-weight:800;font-size:14px}
#v3radio.on{background:#ffc928!important;color:#25170c!important}
#v3tag{position:fixed;top:calc(max(10px,env(safe-area-inset-top)) + 52px);inset-inline-end:12px;z-index:5;max-width:min(54vw,280px);padding:4px 10px;font-size:12px;font-weight:800;pointer-events:none;text-align:right}
@media (max-width:720px){
  #v3missions{width:min(42vw,180px);top:calc(max(8px,env(safe-area-inset-top)) + 52px)}
  #v3map{width:54px;height:76px;top:calc(max(8px,env(safe-area-inset-top)) + 88px)}
  #v3radio{inset-inline-end:64px}
  #v3tag{display:none}
}
`;
  document.head.appendChild(st);
  const hud = document.getElementById('hud');
  if (hud && !document.getElementById('v3clock')) {
    const c = document.createElement('div');
    c.id = 'v3clock';
    c.className = 'sign';
    c.hidden = true;
    hud.appendChild(c);
  }
  if (!document.getElementById('v3missions')) {
    const m = document.createElement('div');
    m.id = 'v3missions';
    m.className = 'sign';
    m.hidden = true;
    m.onclick = () => { m.classList.toggle('open'); clearTimeout((m as any)._t); if (m.classList.contains('open')) (m as any)._t = setTimeout(() => m.classList.remove('open'), 6000) };
    document.body.appendChild(m);
  }
  if (!document.getElementById('v3map')) {
    const cv = document.createElement('canvas');
    cv.id = 'v3map';
    cv.width = 184;
    cv.height = 256;
    cv.hidden = true;
    document.body.appendChild(cv);
  }
  if (!document.getElementById('v3radio')) {
    const b = document.createElement('button');
    b.id = 'v3radio';
    b.className = 'topb sign';
    b.type = 'button';
    b.textContent = 'راديو';
    b.hidden = true;
    b.onclick = () => flipRadio();
    document.body.appendChild(b);
  }
  if (!document.getElementById('v3tag')) {
    const t = document.createElement('div');
    t.id = 'v3tag';
    t.className = 'sign';
    t.hidden = true;
    document.body.appendChild(t);
  }
  const go = document.getElementById('go');
  if (go && !document.getElementById('v3continue')) {
    const b = document.createElement('button');
    b.id = 'v3continue';
    b.className = 'big alt';
    b.type = 'button';
    b.hidden = true;
    b.textContent = 'كمّل آخر رحلة';
    go.before(b);
  }
  addEventListener('keydown', e => {
    if (e.repeat) return;
    const st = api?.getState?.();
    if (!st || st === 'menu' || st === 'loading' || st === 'over') return;
    if (e.code === 'KeyR') { e.preventDefault(); flipRadio() }
    if (e.code === 'KeyL') {
      e.preventDefault();
      lightMode = lightMode === 'auto' ? 'on' : lightMode === 'on' ? 'off' : 'auto';
      const name = { auto: 'النور أوتوماتيك مع المغرب', on: 'النور شغال دايمًا', off: 'النور مقفول' }[lightMode];
      api.shout(name);
    }
  });
  const showRadio = () => {
    const b = document.getElementById('v3radio');
    const tag = document.getElementById('v3tag');
    const stt = api?.getState?.();
    const on = stt && !['menu', 'loading', 'over'].includes(stt);
    if (b) b.hidden = !on;
    if (tag) tag.hidden = !on || !radioPlaying();
  };
  setInterval(showRadio, 400);
}

async function flipRadio() {
  await audioInit();
  const on = radioToggle();
  const b = document.getElementById('v3radio');
  const tag = document.getElementById('v3tag');
  if (b) b.classList.toggle('on', on);
  if (tag) {
    tag.hidden = !on;
    if (on) tag.textContent = 'الراديو اشتغل.. إذاعة الزحمة';
  }
  if (api?.shout) api.shout(on ? 'الراديو اشتغل' : 'الراديو اتقفل', on ? 'good' : '');
}
