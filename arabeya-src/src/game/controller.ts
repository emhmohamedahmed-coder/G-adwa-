// ================= المخرج: بيربط المنطق بالرسم والصوت والواجهة =================
import * as THREE from 'three';
import { Engine, isTouch } from '../render/engine';
import { buildPlayerCar, type VehicleInfo } from '../render/vehicles';
import { animatePerson, buildPerson, type Person } from '../render/people';
import { setNightMaterials } from '../render/materials';
import { disposeTree } from '../render/builder';
import { Street, SEG, findNextShop, shopAt, type ShopInfo } from '../world/street';
import { Traffic, type Obstacle } from '../world/traffic';
import { Pedestrians } from '../world/peds';
import { Audio } from '../audio/audio';
import { Input } from '../ui/input';
import { Hud } from '../ui/hud';
import { toast } from '../ui/toasts';
import { alertBox, choose, isOpen, playSteps, type Choice } from '../ui/dialog';
import { $, esc, wait } from '../ui/dom';
import { Session } from './session';
import { CARS, PAINTS, type CarSpec } from '../data/cars';
import { FAULTS, type FaultId, type FixOption } from '../data/faults';
import { MENU, SHOPS, type Product, type ShopKind } from '../data/shops';
import { LINES } from '../data/lines';
import { FUEL_PRICE, fixChance, fixCost, towCost, type PartQuality } from './rules';
import { ACHIEVEMENTS, records, saveRecords, saveSettings, settings, unlock } from './meta';
import { clamp, damp, fmt, fmt1, fmt2, money } from '../core/util';
import { R } from '../core/rng';

type Mode = 'menu' | 'drive' | 'busy' | 'push' | 'paused' | 'over';
const SHARE_URL = 'https://www.g-adwa.com/Arabeya-Ta3bana/';
const PLACE_ICON: Record<string, string> = { fuel: '⛽', mech: '🔧', elec: '🔋', tire: '🛞', smith: '🔨', food: '🍽', drink: '🥤' };

export class Game {
  private mode: Mode = 'menu';
  private street: Street;
  private traffic: Traffic;
  private peds: Pedestrians;
  private audio = new Audio();
  private input = new Input();
  private hud = new Hud();
  private session: Session | null = null;
  private car: VehicleInfo | null = null;
  private carSpec: CarSpec = CARS[0]!;
  private paint: number | null = null;
  private headlight: THREE.SpotLight;
  private camPos = new THREE.Vector3(0, 4, 8);
  private camLook = new THREE.Vector3();
  private shake = 0;
  private t = 0;
  private wheelSpin = 0;
  private hoodAngle = 0;
  private hoodTarget = 0;
  private helpers: Person[] = [];
  private push = { v: 0, fatigue: 1, opt: null as FixOption | null, id: null as FaultId | null, resolve: null as ((ok: boolean) => void) | null };
  private promptShop: ShopInfo | null = null;
  private handledFaults = new Set<FaultId>();
  private nextShopAcc = 0;
  private nextShopText = '';
  private hornWas = false;

  constructor(private engine: Engine) {
    const q = engine.quality;
    const ahead = q === 'low' ? 5 : q === 'medium' ? 6 : 7;
    this.street = new Street(engine.scene, q === 'high', ahead);
    this.traffic = new Traffic(engine.scene, this.street, q === 'low' ? 9 : q === 'medium' ? 13 : 17);
    this.peds = new Pedestrians(engine.scene, this.street, q === 'low' ? 8 : q === 'medium' ? 12 : 16);
    this.traffic.onHonk = (t) => { if (this.mode === 'drive' || this.mode === 'push') { toast(t); this.audio.play('horn', 0.35); } };

    this.headlight = new THREE.SpotLight(0xfff0d0, 0, 60, 0.5, 0.5, 1.2);
    this.headlight.castShadow = false;
    engine.scene.add(this.headlight, this.headlight.target);

    this.audio.muted = settings.mute;
    this.input.tilt = settings.tilt;
    this.input.tiltInvert = settings.tiltInvert;
    this.input.onAction = (a) => this.onAction(a);
    this.bindUI();
  }

  // ======================= القايمة الرئيسية =======================
  private bindUI(): void {
    const grid = $('#carGrid');
    CARS.forEach((c, i) => {
      const b = document.createElement('button');
      b.innerHTML = `${esc(c.name)}<small>${fmt(c.year).replace(/٬/g, '')}</small>`;
      b.onclick = () => { this.selectCar(i); this.audio.fx('click'); };
      grid.append(b);
    });
    const paints = $('#paints');
    [null, ...PAINTS].forEach((p) => {
      const b = document.createElement('button');
      if (p == null) { b.className = 'orig'; b.title = 'اللون الأصلي'; } else b.style.background = `#${p.toString(16).padStart(6, '0')}`;
      b.onclick = () => { this.paint = p; this.refreshMenuCar(); paints.querySelectorAll('button').forEach((x) => x.classList.toggle('sel', x === b)); };
      paints.append(b);
    });
    (paints.firstElementChild as HTMLElement).classList.add('sel');
    $('#btnStart').onclick = () => this.start();
    $('#btnHow').onclick = () => this.showHow();
    $('#btnSettings').onclick = () => this.showSettings();
    $('#btnAch').onclick = () => this.showAchievements();
    $('#btnPause').onclick = () => this.onAction('pause');
    $('#btnCam').onclick = () => this.onAction('cam');
    $('#btnMute').onclick = () => this.toggleMute();
    $('#btnMute').textContent = settings.mute ? '🔇' : '🔊';
    $('#prompt').onclick = () => this.onAction('interact');
    $('#btnPushTap').addEventListener('pointerdown', (e) => { e.preventDefault(); this.pushTap(); });
    $('#btnClutch').onclick = () => this.clutch();
    $('#btnPushCancel').onclick = () => this.endPush(false);
    $('#btnRotateOk').onclick = () => { $('#rotate').hidden = true; };
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.mode === 'drive') this.pause(); });
    const last = CARS.findIndex((c) => c.id === records.bestCar);
    this.selectCar(last >= 0 ? last : 0);
  }

  private selectCar(i: number): void {
    this.carSpec = CARS[i]!;
    $('#carGrid').querySelectorAll('button').forEach((b, k) => b.classList.toggle('sel', k === i));
    const c = this.carSpec;
    const stat = (label: string, v: number) => `<div class="stat"><span>${label}</span><i><em style="width:${Math.round(clamp(v, 0.05, 1) * 100)}%"></em></i></div>`;
    $('#carInfo').innerHTML = `<p>«${esc(c.blurb)}»</p>${stat('السرعة', (c.top - 15) / 9)}${stat('العزم', (c.acc - 3) / 2.5)}${stat('الاعتمادية', c.rel)}${stat('التانك', c.tank / 56)}${stat('توفير البنزين', 1.25 - c.cons)}${stat('رخص القطع', 1.4 - c.parts)}`;
    this.refreshMenuCar();
  }

  private refreshMenuCar(): void {
    if (this.mode !== 'menu') return;
    this.setPlayerCar(this.carSpec, this.paint ?? this.carSpec.paint);
  }

  private setPlayerCar(spec: CarSpec, paint: number): void {
    if (this.car) { this.engine.scene.remove(this.car.group); disposeTree(this.car.group); }
    this.car = buildPlayerCar(spec.body, paint);
    this.engine.scene.add(this.car.group);
  }

  showMenu(): void {
    this.mode = 'menu';
    this.session = null;
    this.endHelpers();
    $('#menu').hidden = false;
    $('#hud').hidden = true;
    $('#touch').hidden = true;
    $('#prompt').hidden = true;
    $('#pushUI').hidden = true;
    $('#best').textContent = records.best > 0 ? `أحسن مسافة: ${fmt2(records.best)} كم` : '';
    this.street.reset();
    this.street.update(0, true);
    const showcase: Obstacle = { s: 20, x: 5.2, L: 4, W: 1.7, v: 0 };
    this.traffic.reset(showcase);
    this.peds.reset(0);
    this.refreshMenuCar();
    this.audio.engine(false, 0, 0, false);
  }

  // ======================= بداية الدور =======================
  private async start(): Promise<void> {
    await this.audio.init();
    this.audio.setMuted(settings.mute);
    this.audio.play('doorOpen', 0.7);
    const spec = this.carSpec, paint = this.paint ?? spec.paint;
    const s = (this.session = new Session(spec, paint));
    this.wireSession(s);
    this.setPlayerCar(spec, paint);
    this.handledFaults.clear();
    this.hud.reset();
    this.street.reset();
    this.street.update(0, true);
    this.traffic.reset(this.playerObstacle());
    this.peds.reset(0);
    records.runs++;
    saveRecords();
    $('#menu').hidden = true;
    $('#hud').hidden = false;
    $('#touch').hidden = !isTouch;
    this.mode = 'drive';
    this.camPos.set(s.x, 4, this.street.toZ(s.s) + 9);
    if (isTouch && innerHeight > innerWidth) $('#rotate').hidden = false;
    setTimeout(() => { this.audio.play('doorClose', 0.7); this.audio.fx('start'); }, 500);
    toast(`يلا يا أسطى! معاك ${money(s.money)} وتانك فيه ${fmt(s.fuel)} لتر`, 'info', 3500);
    if (isTouch && !settings.tilt) setTimeout(() => toast('تقدر تسوق بميل الموبايل من الإعدادات', 'info'), 5000);
  }

  private wireSession(s: Session): void {
    s.ev.on('toast', ({ text, tone }) => toast(text, tone));
    s.ev.on('sound', ({ name }) => this.audio.fx(name));
    s.ev.on('achievement', ({ id }) => this.achieve(id));
    s.ev.on('fault', ({ id }) => { if (FAULTS[id].effects.includes('stop')) this.shake = 0.4; });
    s.ev.on('over', ({ reason }) => { void this.gameOver(reason); });
  }

  private achieve(id: string): void {
    if (!unlock(id)) return;
    this.audio.fx('fanfare');
    toast(`🏆 ${ACHIEVEMENTS[id]}`, 'good', 3200);
  }

  private playerObstacle(): Obstacle {
    const s = this.session, c = this.car;
    return { s: s?.s ?? 20, x: s?.x ?? 5.2, L: c?.L ?? 4, W: c?.W ?? 1.7, v: s?.v ?? 0 };
  }

  // ======================= اللوب =======================
  frame(dt: number): void {
    this.t += dt;
    const s = this.session;
    const player = this.playerObstacle();

    if (this.mode === 'drive' && s && !isOpen()) {
      const inp = this.input.read(dt);
      s.update(dt, inp);
      if (inp.horn !== this.hornWas) { this.hornWas = inp.horn; inp.horn ? this.audio.hornOn() : this.audio.hornOff(); }
      this.collisions();
      this.checkFaults();
      this.updatePrompt();
    } else if (this.mode === 'push' && s) {
      this.updatePush(dt);
    }

    const obs = this.playerObstacle();
    if (this.mode !== 'paused') {
      this.traffic.update(dt, obs, []);
      const hit = this.peds.update(dt, obs);
      if (hit && this.mode === 'drive' && s) s.hitPedestrian();
    }
    this.street.update(s?.s ?? player.s);
    this.placeCar(dt);
    this.updateCamera(dt);

    const clockMin = s?.clock ?? 16.5 * 60;
    const focus = new THREE.Vector3(obs.x, 0, this.street.toZ(obs.s));
    this.engine.setTimeOfDay(clockMin, focus);
    setNightMaterials(this.engine.night);
    this.headlight.intensity = this.engine.night > 0.4 && s?.engineOn !== false ? 220 : 0;

    if (s) {
      this.nextShopAcc -= dt;
      if (this.nextShopAcc <= 0) { this.nextShopAcc = 0.5; this.nextShopText = this.describeNextShops(); }
      this.hud.update(dt, s, this.nextShopText);
      const running = this.mode === 'drive' && !s.hasStopFault && !s.ended;
      this.audio.engine(running, s.rpm / s.car.redline, s.throttle, s.has('noise'));
    }
  }

  private collisions(): void {
    const s = this.session!;
    const p = this.playerObstacle();
    const hit = this.traffic.collide(p);
    if (!hit) return;
    s.crash(hit.v);
    this.traffic.separate(hit, p);
    this.shake = 0.5;
  }

  /** عطل جديد؟ افتح القرار */
  private checkFaults(): void {
    const s = this.session!;
    for (const f of s.faults.values()) {
      if (this.handledFaults.has(f.id)) continue;
      this.handledFaults.add(f.id);
      void this.faultFlow(f.id);
      return;
    }
  }

  private updatePrompt(): void {
    const s = this.session!;
    let shop: ShopInfo | null = null;
    if (Math.abs(s.v) < 1.5 && s.x > 3.2) {
      const sh = shopAt(Math.floor(s.s / SEG));
      if (sh && Math.abs(sh.s - s.s) < 14) shop = sh;
    }
    if (shop?.s !== this.promptShop?.s) {
      this.promptShop = shop;
      const el = $('#prompt');
      el.hidden = !shop;
      if (shop) el.textContent = `ادخل ${shop.name} ${isTouch ? '' : '(E)'}`;
    }
  }

  private describeNextShops(): string {
    const s = this.session!;
    const want: ShopKind[] = [];
    for (const f of s.faults.values()) if (!want.includes(FAULTS[f.id].place)) want.push(FAULTS[f.id].place);
    if (s.fuel / s.car.tank < 0.35 && !want.includes('fuel')) want.push('fuel');
    if (Math.min(s.needs.hunger, s.needs.thirst) < 35) want.push('drink');
    if (s.needs.bladder < 30 && !want.includes('fuel')) want.push('fuel');
    if (!want.length) want.push('fuel', 'mech');
    return want.slice(0, 3).map((k) => {
      const sh = findNextShop(k === 'drink' ? ['drink', 'food', 'fuel'] : [k], s.s);
      if (!sh) return '';
      const d = Math.max(0, sh.s - s.s);
      return `${PLACE_ICON[sh.kind]} ${SHOPS[sh.kind].title} بعد ${d < 1000 ? `${fmt(Math.round(d / 10) * 10)} م` : `${fmt1(d / 1000)} كم`}`;
    }).filter(Boolean).join('\n');
  }

  private placeCar(dt: number): void {
    const c = this.car;
    if (!c) return;
    const s = this.session;
    const x = s ? s.x : 5.2, sPos = s ? s.s : 20;
    c.group.position.set(x, 0, this.street.toZ(sPos));
    c.group.rotation.y = s ? -s.yaw : 0;
    const v = s?.v ?? 0;
    this.wheelSpin -= (v / c.r) * dt;
    for (const w of c.wheels) w.rotation.x = this.wheelSpin;
    // رعشة الماتور والمساعد البايظ
    const body = c.group.children[0]!;
    const bounce = s?.faults.has('shocks') ? Math.sin(this.t * 9) * 0.05 * Math.min(1, Math.abs(v) / 5) : 0;
    const idle = s && this.mode === 'drive' && !s.hasStopFault ? Math.sin(this.t * 40) * 0.004 * (s.faults.has('plugs') ? 4 : 1) : 0;
    body.position.y = bounce + idle;
    if (c.hood) {
      this.hoodAngle = damp(this.hoodAngle, this.hoodTarget, 6, dt);
      c.hood.rotation.x = this.hoodAngle;
    }
    // الكشافات
    const fwd = this.street.toZ(sPos) - 20;
    this.headlight.position.set(x, 1.2, this.street.toZ(sPos) - c.L / 2);
    this.headlight.target.position.set(x - (s?.yaw ?? 0) * 10, 0, fwd);
  }

  private updateCamera(dt: number): void {
    const cam = this.engine.camera;
    const c = this.car, s = this.session;
    const L = c?.L ?? 4;
    const px = s?.x ?? 5.2, pz = this.street.toZ(s?.s ?? 20);
    if (this.mode === 'menu') {
      const a = this.t * 0.25;
      this.camPos.set(px + Math.sin(a) * 7.5, 2.4, pz + Math.cos(a) * 7.5);
      cam.position.copy(this.camPos);
      cam.lookAt(px, 0.9, pz);
      return;
    }
    const yaw = s?.yaw ?? 0;
    let target: THREE.Vector3, look: THREE.Vector3;
    if (settings.cam === 1 && this.mode !== 'push') {
      target = new THREE.Vector3(px - 0.35, (c?.H ?? 1.4) * 0.82, pz - L * 0.05);
      look = new THREE.Vector3(px - yaw * 20 - 0.35, 1, pz - 30);
      this.camPos.copy(target);
    } else {
      const back = L + 4.5, up = 2.6 + L * 0.15;
      target = new THREE.Vector3(px + yaw * back * 0.6, up, pz + back);
      look = new THREE.Vector3(px - yaw * 8, 1.1, pz - 9);
      this.camPos.x = damp(this.camPos.x, target.x, 5, dt);
      this.camPos.y = damp(this.camPos.y, target.y, 4, dt);
      this.camPos.z = damp(this.camPos.z, target.z, 9, dt);
    }
    this.camLook.lerp(look, this.camLook.lengthSq() ? 1 - Math.exp(-8 * dt) : 1);
    cam.position.copy(this.camPos);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      cam.position.x += (Math.random() - 0.5) * this.shake * 0.6;
      cam.position.y += (Math.random() - 0.5) * this.shake * 0.4;
    }
    cam.lookAt(this.camLook);
  }

  // ======================= الأعطال =======================
  private nearestShopFor(id: FaultId): { shop: ShopInfo; dist: number } | null {
    const s = this.session!;
    const sh = findNextShop([FAULTS[id].place], s.s - 10);
    return sh ? { shop: sh, dist: Math.max(0, sh.s - s.s) } : null;
  }

  private optionChoices(id: FaultId, atShop: boolean): Choice<{ opt: FixOption; q: PartQuality } | null>[] {
    const s = this.session!;
    const out: Choice<{ opt: FixOption; q: PartQuality } | null>[] = [];
    for (const opt of s.options(id, atShop)) {
      const chance = (o: FixOption, q: PartQuality) => (fixChance(o, q) < 1 ? `فرصة النجاح ${fmt(fixChance(o, q) * 100)}٪` : 'مضمون');
      const note = (o: FixOption) => [o.temp ? 'حل مؤقت' : '', o.wait ? 'هياخد وقت' : '', o.push ? 'محتاج ناس تزق' : ''].filter(Boolean).join(' · ');
      if (opt.parts) {
        for (const q of ['original', 'cheap'] as const) {
          const cost = fixCost(opt, s.car, q);
          out.push({ label: `${opt.label} — ${q === 'original' ? 'أصلي' : 'تقليد'}`, sub: `${chance(opt, q)}${q === 'cheap' ? ' · ممكن يبوظ تاني بسرعة' : ' · هيعيش'}`,
            price: money(cost), value: { opt, q }, disabled: cost > s.money, pairWithNext: q === 'original', tone: q === 'original' ? 'good' : undefined });
        }
      } else {
        const cost = fixCost(opt, s.car);
        out.push({ label: opt.label, sub: [chance(opt, 'original'), note(opt)].filter(Boolean).join(' · '), price: cost ? money(cost) : 'ببلاش', value: { opt, q: 'original' }, disabled: cost > s.money });
      }
    }
    return out;
  }

  /** الحوار اللي بيطلع لما العربية تعطل على الطريق */
  private async faultFlow(id: FaultId): Promise<void> {
    const s = this.session!;
    const f = FAULTS[id];
    const stop = f.effects.includes('stop');
    this.mode = 'busy';
    this.input.clear();
    this.audio.hornOff();
    if (stop) { await wait(900); this.audio.play('hoodOpen', 0.6); this.hoodTarget = -1.1; }
    for (;;) {
      if (!s.faults.has(id) || s.ended) break;
      const near = this.nearestShopFor(id);
      const choices = this.optionChoices(id, false);
      type V = { opt: FixOption; q: PartQuality } | 'tow' | 'go' | null;
      const list: Choice<V>[] = choices as Choice<V>[];
      if (near && near.dist > 20) {
        const cost = towCost(near.dist);
        list.push({ label: `كلّم الونش يوديك ${near.shop.name}`, sub: `على بعد ${fmt(near.dist)} متر`, price: money(cost), value: 'tow', disabled: cost > s.money, tone: 'main' });
      }
      const placeTitle = SHOPS[f.place].title;
      const body = `<div class="sym">🔧 ${esc(f.symptom)}</div><p class="muted">بيتصلّح عند: <b>${placeTitle}</b>${near ? ` — أقرب واحد بعد ${fmt(near.dist)} متر` : ''}</p>`;
      const choice = await choose<V>(f.name, body, list, stop ? undefined : { label: 'كمّل كده لحد الورشة', value: 'go' });
      if (choice === 'go' || choice === null) break;
      if (choice === 'tow') { await this.towTo(near!.shop, id); break; }
      if (choice.opt.push) { const ok = await this.startPush(id, choice.opt); if (ok) break; else continue; }
      await this.doRepair(id, choice.opt, choice.q, false);
    }
    if (!s.ended) {
      this.hoodTarget = 0;
      if (stop) this.audio.play('hoodClose', 0.6);
      const stuck = [...s.faults.values()].find((x) => FAULTS[x.id].effects.includes('stop'));
      if (stuck) { const n = this.nearestShopFor(stuck.id); s.checkStranded(n?.dist ?? -1); }
      if (!s.ended && this.mode === 'busy') this.mode = 'drive';
    }
    // لو فيه عطل واقف لسه (مثلاً الزقة اتلغت) اسأل تاني
    if (!s.ended && s.hasStopFault) for (const fl of s.faults.values()) if (FAULTS[fl.id].effects.includes('stop')) { this.handledFaults.delete(fl.id); }
  }

  private async doRepair(id: FaultId, opt: FixOption, q: PartQuality, atShop: boolean): Promise<boolean | null> {
    const s = this.session!;
    const cost = fixCost(opt, s.car, q);
    if (cost > s.money) { toast('الفلوس مش مكفية!', 'bad'); return null; }
    const f = FAULTS[id];
    if (f.steps.length && (atShop || !opt.jerry)) {
      this.hoodTarget = -1.1;
      const who = atShop ? `${R.pick(LINES.mech)}` : 'إنت بتصلّح بنفسك';
      await playSteps(who, opt.wait ? ['قاعد مستني على جنب...', ...f.steps.slice(-1)] : f.steps, () => this.audio.fx('wrench'), atShop ? 600 : 500);
    }
    const r = s.repair(id, opt, q);
    if (r === true && atShop && R.chance(0.25)) setTimeout(() => toast(`الأسطى: «${R.pick(LINES.fahl)}»`, 'info'), 1200);
    return r;
  }

  private async towTo(shop: ShopInfo, id: FaultId): Promise<void> {
    const s = this.session!;
    const dist = Math.max(0, shop.s - s.s);
    await this.fadeOut();
    if (!s.tow(dist)) { await this.fadeIn(); return; }
    s.s = shop.s; s.x = 5.4; s.v = 0;
    this.street.update(s.s, true);
    this.traffic.reset(this.playerObstacle());
    this.peds.reset(s.s);
    this.camPos.set(s.x, 4, this.street.toZ(s.s) + 9);
    this.camLook.set(0, 0, 0);
    await this.fadeIn();
    toast(`الونش نزّلك عند ${shop.name}`, 'info');
    await this.shopFlow(shop, id);
  }

  private fadeOut() { $('#fade').classList.add('on'); return wait(500); }
  private fadeIn() { $('#fade').classList.remove('on'); return wait(300); }

  // ======================= الزقة =======================
  private startPush(id: FaultId, opt: FixOption): Promise<boolean> {
    this.mode = 'push';
    this.push = { v: 0, fatigue: 1, opt, id, resolve: null };
    this.hoodTarget = 0;
    $('#pushUI').hidden = false;
    $('#btnClutch').toggleAttribute('disabled', true);
    $('#pushMsg').textContent = 'اضغط «زق» بسرعة (أو المسافة) لحد ما العربية تجري، وبعدين «دبرياج»!';
    toast(R.pick(LINES.help), 'info');
    // ٣ رجالة ورا العربية
    this.endHelpers();
    for (let k = 0; k < 3; k++) { const p = buildPerson('man'); this.engine.scene.add(p.group); this.helpers.push(p); }
    return new Promise((res) => { this.push.resolve = res; });
  }

  private pushTap(): void {
    if (this.mode !== 'push') return;
    const s = this.session!;
    this.push.v = Math.min(4, this.push.v + (0.5 / s.car.weight) * this.push.fatigue);
    this.push.fatigue = Math.max(0.6, this.push.fatigue * 0.993);
    this.audio.fx('click');
  }

  private updatePush(dt: number): void {
    const s = this.session!;
    this.push.v = Math.max(0, this.push.v - (0.7 + this.push.v * 0.2) * dt);
    s.pushMove(dt, this.push.v);
    const frac = clamp(this.push.v / 3.6, 0, 1);
    $('#pushBar').style.width = `${Math.round(frac * 100)}%`;
    $('#btnClutch').toggleAttribute('disabled', this.push.v < 2.6);
    const c = this.car!;
    const z = this.street.toZ(s.s) + c.L / 2 + 0.55;
    this.helpers.forEach((p, i) => {
      p.group.position.set(s.x + (i - 1) * 0.6, 0, z + (i === 1 ? 0.15 : 0));
      p.group.rotation.y = 0;
      animatePerson(p, dt, this.push.v, 'push');
    });
  }

  private clutch(): void {
    if (this.mode !== 'push' || !this.push.opt || !this.push.id) return;
    const s = this.session!;
    if (this.push.v < 2.6) return;
    const ok = s.repair(this.push.id, this.push.opt, 'original');
    if (ok) { this.endPush(true); setTimeout(() => toast('الرجالة: «مع السلامة يا أسطى!»', 'good'), 800); }
    else { this.push.v *= 0.3; $('#pushMsg').textContent = 'ما دارتش! زقوا تاني يا رجالة'; }
  }

  private endPush(ok: boolean): void {
    $('#pushUI').hidden = true;
    this.mode = 'busy';
    const s = this.session;
    if (s) s.v = ok ? Math.max(s.v, 2.5) : 0;
    // الرجالة يمشوا بعد شوية
    const hs = this.helpers;
    this.helpers = [];
    setTimeout(() => hs.forEach((p) => { this.engine.scene.remove(p.group); disposeTree(p.group); }), ok ? 1500 : 200);
    const r = this.push.resolve;
    this.push.resolve = null;
    r?.(ok);
  }

  private endHelpers(): void {
    this.helpers.forEach((p) => { this.engine.scene.remove(p.group); disposeTree(p.group); });
    this.helpers = [];
  }

  // ======================= المحلات =======================
  private async shopFlow(shop: ShopInfo, forFault?: FaultId): Promise<void> {
    const s = this.session!;
    this.mode = 'busy';
    this.input.clear();
    this.audio.hornOff();
    $('#prompt').hidden = true;
    this.promptShop = null;
    s.v = 0;
    s.stats.shops++;
    const kind = shop.kind;
    for (;;) {
      if (s.ended) return;
      type V = { t: 'fault'; id: FaultId } | { t: 'fuel'; l: number } | { t: 'prod'; p: Product } | { t: 'service' } | { t: 'spare' } | { t: 'leave' };
      const list: Choice<V>[] = [];
      const here = [...s.faults.values()].filter((f) => FAULTS[f.id].place === kind).map((f) => f.id);
      if (forFault && !here.includes(forFault) && s.faults.has(forFault) && FAULTS[forFault].place === kind) here.unshift(forFault);
      for (const id of here) list.push({ label: `صلّح: ${FAULTS[id].name}`, sub: FAULTS[id].symptom, value: { t: 'fault', id }, tone: 'bad' });
      let body = '';
      if (kind === 'fuel') {
        const room = s.car.tank - s.fuel;
        body = `<p>التانك فيه <b>${fmt(s.fuel)}</b> من <b>${fmt(s.car.tank)}</b> لتر — اللتر بـ ${fmt(FUEL_PRICE)} جنيه</p>`;
        for (const l of [5, 10]) if (room >= l) list.push({ label: `فوّل ${fmt(l)} لتر`, price: money(l * FUEL_PRICE), value: { t: 'fuel', l }, disabled: l * FUEL_PRICE > s.money });
        if (room > 0.5) {
          const l = Math.min(room, s.affordableLiters);
          list.push({ label: l < room - 0.5 ? `فوّل باللي معاك (${fmt(l)} لتر)` : 'فوّل التانك على الآخر', price: money(l * FUEL_PRICE), value: { t: 'fuel', l }, disabled: l < 1, tone: 'main' });
        }
        for (const p of MENU.fuel) list.push({ label: p.name, price: money(p.price), value: { t: 'prod', p }, disabled: p.price > s.money });
      } else if (kind === 'food' || kind === 'drink') {
        body = '<p>عايز تاكل ولا تشرب حاجة؟</p>';
        for (const p of MENU[kind]) list.push({ label: p.name, sub: needsText(p), price: money(p.price), value: { t: 'prod', p }, disabled: p.price > s.money });
      } else {
        const elsewhere = [...s.faults.values()].filter((f) => FAULTS[f.id].place !== kind);
        body = here.length ? '<p>الأسطى بص على العربية..</p>' : '<p>العربية مافيهاش حاجة تخصني يا باشا.</p>';
        if (elsewhere.length) body += `<p class="muted">${elsewhere.map((f) => `${FAULTS[f.id].name} ← ${SHOPS[FAULTS[f.id].place].title}`).join('<br>')}</p>`;
        if (kind === 'mech' && !s.serviced) list.push({ label: 'صيانة دورية (زيت وفلاتر وظبط)', sub: 'بتقلل الأعطال للـ ١٢ كيلو الجايين', price: money(s.serviceCost), value: { t: 'service' }, disabled: s.serviceCost > s.money, tone: 'good' });
        if (kind === 'tire' && !s.hasSpare) list.push({ label: 'اشتري استبن', price: money(400), value: { t: 'spare' }, disabled: s.money < 400 });
      }
      const v = await choose<V>(shop.name, body, list, { label: 'امشي', value: { t: 'leave' } });
      if (v.t === 'leave') break;
      if (v.t === 'fuel') { s.refuel(v.l); continue; }
      if (v.t === 'prod') { if (s.buy(v.p)) toast(`${v.p.name}.. ${v.p.toilet && v.p.toilet > 50 ? 'ارتحت' : 'بالهنا والشفا'}`, 'good'); continue; }
      if (v.t === 'service') { if (s.service()) this.achieve('service'); continue; }
      if (v.t === 'spare') { if (s.buySpare()) toast('ركّبت استبن جديد في الشنطة', 'good'); continue; }
      if (v.t === 'fault') {
        const opts = this.optionChoices(v.id, true);
        const f = FAULTS[v.id];
        const pick = await choose(`${f.name}`, `<div class="sym">${esc(f.symptom)}</div><p class="muted">الأصلي أغلى بس بيعيش، والتقليد أرخص بس ممكن يبوظ تاني بسرعة.</p>`, opts, { label: 'رجوع', value: null });
        if (!pick) continue;
        await this.doRepair(v.id, pick.opt, pick.q, true);
      }
    }
    if (s.ended) return;
    this.hoodTarget = 0;
    const stuck = [...s.faults.values()].find((x) => FAULTS[x.id].effects.includes('stop'));
    if (stuck) {
      // لسه عطلانة: اسأل تاني
      this.handledFaults.delete(stuck.id);
      const n = this.nearestShopFor(stuck.id);
      s.checkStranded(n?.dist ?? -1);
    }
    if (!s.ended) this.mode = 'drive';
  }

  // ======================= الأوامر =======================
  private onAction(a: 'cam' | 'pause' | 'interact' | 'push'): void {
    if (a === 'cam') { settings.cam = settings.cam ? 0 : 1; saveSettings(); return; }
    if (a === 'pause') { if (this.mode === 'drive') this.pause(); return; }
    if (a === 'interact' && this.mode === 'drive' && this.promptShop && !isOpen()) { void this.shopFlow(this.promptShop); return; }
    if (a === 'push' && this.mode === 'push') this.pushTap();
  }

  private toggleMute(): void {
    settings.mute = !settings.mute;
    saveSettings();
    this.audio.setMuted(settings.mute);
    $('#btnMute').textContent = settings.mute ? '🔇' : '🔊';
  }

  private async pause(): Promise<void> {
    if (this.mode !== 'drive' || isOpen()) return;
    this.mode = 'paused';
    this.input.clear();
    this.audio.hornOff();
    this.audio.engine(false, 0, 0, false);
    const s = this.session!;
    for (;;) {
      const v = await choose('استراحة', `<p>مشيت <b>${fmt2(s.km)}</b> كم ومعاك <b>${money(s.money)}</b></p>`, [
        { label: 'كمّل سواقة', value: 'resume', tone: 'main' },
        { label: 'الإعدادات', value: 'settings' },
        { label: 'إزاي ألعب؟', value: 'how' },
        { label: 'كفاية كده (خلّص الدور)', value: 'quit', tone: 'bad' },
      ] as Choice<string>[]);
      if (v === 'settings') { await this.showSettings(); continue; }
      if (v === 'how') { await this.showHow(); continue; }
      if (v === 'quit') { s.end('quit'); return; }
      break;
    }
    this.mode = 'drive';
  }

  // ======================= نهاية الدور =======================
  private async gameOver(reason: string): Promise<void> {
    const s = this.session!;
    this.mode = 'over';
    $('#pushUI').hidden = true;
    $('#prompt').hidden = true;
    this.audio.hornOff();
    this.audio.engine(false, 0, 0, false);
    await wait(1200);
    const km = s.km;
    const isBest = km > records.best;
    if (isBest) { records.best = km; records.bestCar = s.car.id; }
    if (s.money >= 2000 && reason !== 'arrest') this.achieve('rich');
    saveRecords();
    const why: Record<string, string> = {
      broke: 'العربية وقفت والفلوس خلصت.. مفيش حل',
      arrest: 'اتقبض عليك! السواقة بسرعة وسط الناس مش هزار',
      quit: 'ركنت العربية وروّحت',
      hospital: 'الأسطى اتنقل المستشفى ومعهوش فلوس الإسعاف',
    };
    const sp = s.spent;
    const row = (l: string, v: number) => (v ? `<tr><td>${l}</td><td>${money(v)}</td></tr>` : '');
    const body = `<p style="text-align:center;font-size:18px">${why[reason] ?? ''}</p>
      <p style="text-align:center;font:34px/1.2 Lalezar,Cairo">${fmt2(km)} كم ${isBest ? '🏆' : ''}</p>
      <p style="text-align:center" class="muted">${isBest ? 'رقم قياسي جديد!' : `أحسن مسافة ليك: ${fmt2(records.best)} كم`}</p>
      <table>${row('بنزين', sp.fuel)}${row('تصليح وقطع غيار', sp.repairs)}${row('ونش', sp.tow)}${row('أكل وشرب', sp.food)}${row('غرامات وحوادث', sp.fines)}
      <tr><td>فاضل معاك</td><td>${money(s.money)}</td></tr></table>
      <p class="muted">الأعطال: ${fmt(s.stats.faults)} · الحوادث: ${fmt(s.stats.crashes)} · الزقات: ${fmt(s.stats.pushes)} · التكلفة لكل كيلو: ${km > 0.05 ? money((5000 - s.money) / km) : '—'}</p>`;
    for (;;) {
      const v = await choose('خلص المشوار', body, [
        { label: 'العب تاني بنفس العربية', value: 'again', tone: 'main' },
        { label: 'شارك نتيجتك', value: 'share' },
        { label: 'القايمة الرئيسية', value: 'menu' },
      ] as Choice<string>[]);
      if (v === 'share') { await this.share(km); continue; }
      if (v === 'again') { void this.start(); return; }
      this.showMenu();
      return;
    }
  }

  private async share(km: number): Promise<void> {
    const text = `مشيت ${fmt2(km)} كم بـ«${this.session?.car.name}» في لعبة عربية تعبانة 🚗💨 تقدر تكسرني؟`;
    try {
      if (navigator.share) { await navigator.share({ title: 'عربية تعبانة', text, url: SHARE_URL }); return; }
      await navigator.clipboard.writeText(`${text}\n${SHARE_URL}`);
      toast('النتيجة اتنسخت.. ابعتها لصحابك', 'good');
    } catch { /* المستخدم لغى */ }
  }

  // ======================= شاشات المساعدة =======================
  private showHow(): Promise<unknown> {
    const keys = isTouch
      ? '<p>◀ ▶ للدريكسيون، «بنزين» و«فرامل» على اليمين، و📯 للكلاكس. تقدر تسوق بميل الموبايل من الإعدادات.</p>'
      : '<p><b>الأسهم أو WASD</b> للسواقة · <b>H</b> كلاكس · <b>E</b> ادخل المحل · <b>المسافة</b> للزق · <b>V</b> الكاميرا · <b>Esc</b> استراحة</p>';
    return alertBox('إزاي ألعب؟', `${keys}
      <p>🎯 الهدف: تمشي أطول مسافة قبل ما الفلوس تخلص.</p>
      <p>🔧 العربية هتعطل. على الطريق فيه حلول ببلاش أو رخيصة بس مؤقتة، أو الونش يوديك الورشة. القطع <b>الأصلي</b> أغلى بس بتعيش، و<b>التقليد</b> أرخص بس بتبوظ تاني.</p>
      <p>⛽ راقب البنزين والحرارة. اقف جنب المحل (العلامة الصفرا على الأرض) واضغط «ادخل».</p>
      <p>🍞💧🚻 الأسطى محتاج ياكل ويشرب ويدخل الحمّام، ولو أهمل يغمى عليه والإسعاف بفلوس.</p>
      <p>🚶 خلي بالك من الناس: لو خبطت حد وإنت مسرع هيتقبض عليك.</p>`, 'فهمت');
  }

  private async showSettings(): Promise<void> {
    const qName = { low: 'خفيفة (للموبايلات الضعيفة)', medium: 'متوسطة', high: 'عالية' } as const;
    for (;;) {
      const v = await choose('الإعدادات', `<p class="muted">الجودة الحالية: <b>${qName[settings.quality]}</b> — تغييرها بيعيد تحميل اللعبة.</p>`, [
        { label: 'الجودة: خفيفة', value: 'q:low', disabled: settings.quality === 'low' },
        { label: 'الجودة: متوسطة', value: 'q:medium', disabled: settings.quality === 'medium' },
        { label: 'الجودة: عالية', value: 'q:high', disabled: settings.quality === 'high' },
        { label: settings.mute ? 'شغّل الصوت' : 'اقفل الصوت', value: 'mute' },
        ...(isTouch ? [
          { label: settings.tilt ? 'اقفل السواقة بالميل' : 'سوق بميل الموبايل', value: 'tilt' },
          { label: 'اعكس اتجاه الميل', value: 'inv', disabled: !settings.tilt, sub: settings.tiltInvert ? 'معكوس دلوقتي' : '' },
        ] : []),
        { label: settings.cam ? 'الكاميرا: من جوه' : 'الكاميرا: من ورا', value: 'cam' },
      ] as Choice<string>[], { label: 'رجوع', value: 'back' });
      if (v === 'back') return;
      if (v.startsWith('q:')) { settings.quality = v.slice(2) as typeof settings.quality; saveSettings(); location.reload(); return; }
      if (v === 'mute') this.toggleMute();
      if (v === 'cam') { settings.cam = settings.cam ? 0 : 1; saveSettings(); }
      if (v === 'tilt') {
        if (settings.tilt) settings.tilt = this.input.tilt = false;
        else settings.tilt = await this.input.enableTilt();
        if (!settings.tilt) toast('الميل مش متاح على الجهاز ده', 'info');
        saveSettings();
      }
      if (v === 'inv') { settings.tiltInvert = this.input.tiltInvert = !settings.tiltInvert; saveSettings(); }
    }
  }

  private showAchievements(): Promise<unknown> {
    const got = new Set(records.ach);
    const html = `<p class="muted">${fmt(got.size)} من ${fmt(Object.keys(ACHIEVEMENTS).length)} · لعبت ${fmt(records.runs)} مرة</p><div class="achList">${Object.entries(ACHIEVEMENTS)
      .map(([id, t]) => `<div class="${got.has(id) ? 'got' : ''}">${got.has(id) ? '🏆' : '🔒'} ${esc(t)}</div>`).join('')}</div>`;
    return alertBox('الإنجازات', html, 'رجوع');
  }
}

function needsText(p: Product): string {
  const parts: string[] = [];
  if (p.hunger) parts.push(`🍞 +${fmt(p.hunger)}`);
  if (p.thirst) parts.push(`💧 ${p.thirst > 0 ? '+' : ''}${fmt(p.thirst)}`);
  if (p.toilet) parts.push(`🚻 ${p.toilet > 0 ? '+' : ''}${fmt(p.toilet)}`);
  return parts.join('  ');
}
