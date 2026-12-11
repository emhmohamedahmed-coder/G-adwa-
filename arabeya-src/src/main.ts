import type { Dict } from './types';
// ================= اللعبة: السواقة والأعطال والورش والزحمة =================
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene, cam, draw, sunFollow, isTouch, QUALITY, setQuality, loadTexturesReady, renderer, CURVE, adaptRes } from './render';
import { STREETS, ALLEYS } from './world';
const AL=()=>W.mode==='alley',SWX=()=>AL()?5.1:8.8,pedY=x=>{const a=Math.abs(x);return AL()?(a>4.5&&a<5.8?.16:0):(a>7.2&&a<10.2?.2:0)};
import { W, ensureSegments as ensureSeg, resetWorld, findShop as findShopW, lightState, lightPaint } from './world';
import { buildVehicle, CAR_COLORS, flatten, addCockpit, MAT } from './cars';
const PICK_COLORS=[null,0xe6dcc2,0xece9e0,0x1f1f22,0xb8302a,0x8a1c1c,0x2f4a3a,0x6f8f5a,0x3a4a6b,0x4a6f8f,0x8fb0c4,0xd9b44a,0xc46a2a,0x9a9a94,0x5a3a6b];let selColor=null;
import { loadProps } from './props';
import { loadGlbCars, GLB_TRAFFIC, hasGlb } from './glbcars';
import { loadPeople, makePerson, setAnim, updPerson, personFall, personGetUp, SHIRT, buildCart, buildMoto, makeBeggar, updBeggar } from './people';
import { AU, audioInit, engineSound, starterSound, hornOn, hornOff, farHorn, sirenOn, sirenOff, oneShot, sCrash, sThud, sBump, sClank, sWeld, sCash, sScreech, sCough, setMute, sBoing, sSadTrombone, sFanfare, sClank2, sWrench, sPump, setCrowd } from './audio';
import { START_MONEY, FUEL_PRICE, SEG, AHEAD, SHARE_URL, HIT_ARREST_KMH, CARS, SHOP, FAULTS, L_HELP, L_HONK, L_CRASH, L_FAHL, L_OK, L_MECH } from './config';
import { v3tick, v3applyPending, v3onPlay, v3onOver, v3onMenu, v3bind } from './v3';

const $ = (s: string): any => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const fmt = n => Math.round(n).toLocaleString('ar-EG');
const fmt2 = n => n.toLocaleString('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
if (isTouch) document.body.classList.add('touch');
addEventListener('touchstart', () => document.body.classList.add('touch'), { once: true, passive: true });
const ensureSegments = (_force?: boolean) => { W.keepSeg = R && R.shop ? R.shop.seg : null; ensureSeg(P.z) };
const findShop = type => findShopW(type, P.z);
const shopsList = () => W.shops;

// عربية -> معلومات
function carInfo(g, flat): Dict { const u = g.userData; if (flat) flattenBody(u.body); return { g, body: u.body, wheels: u.wheels, L: u.L, W: u.W, H: u.H, r: u.r, hoodY: u.hoodY, hood: u.hood, engine: u.engine, lights: u.lights, paintMat: u.paint } }
function setHood(info, a) { if (!info.hood) return; info.hood.rotation.x = a; info.engine.visible = a > .04 }
// دمج القطع الثابتة في جسم عربية اللاعب (الكبوت والماتور يفضلوا لوحدهم)
function flattenBody(body) { const keep = body.children.filter(c => !c.isMesh), meshes = body.children.filter(c => c.isMesh); const tmp = new THREE.Group(); meshes.forEach(m => tmp.add(m));
  const f = flatten(tmp); f.children.slice().forEach(c => body.add(c)); }

let P=null,state='loading',T=0,selCar=0,shake=0,R=null,POLICE=null;
// ================= المرور والناس في الشارع =================
const TR=[];
const VTYPES: [string, number][]=[['sport',.03],['micro',.14],['car',.25],['taxi',.08],['tuk',.15],['pickup',.05],['suzuki',.04],['bus',.06],['truck',.04],['ramses',.05],['horse',.07],['donkey',.07],['taxiw',.03],['moto',.09]];
function pickType(){let r=Math.random();for(const [t,w] of VTYPES){if((r-=w)<0)return t}return 'car'}
function makeVeh(type){if(type==='horse'||type==='donkey'){const c=buildCart(type);return {g:c,L:c.userData.L,W:c.userData.W,anim:c.userData.update,cart:1}}
  if(type==='tuk'&&hasGlb('tuk')&&Math.random()<.5){const g=buildVehicle('tuk',null,{glb:1});const u=g.userData;return {g:flatten(g),L:u.L,W:u.W}}
  if(type==='truck'&&!hasGlb('truck'))type='pickup';
  if(type==='moto'){const c=buildMoto();return {g:c,L:c.userData.L,W:c.userData.W,anim:c.userData.update}}
  const g=buildVehicle(type==='car'?pick(['fiat','lada','peugeot','lanos','shahin','shahin','lanos',...GLB_TRAFFIC.filter(hasGlb),...GLB_TRAFFIC.filter(hasGlb)]):type,null,{cargo:Math.random()<.5});const u=g.userData;const m=flatten(g);return {g:m,L:u.L,W:u.W}}
const FZ=()=>P&&Math.cos(P.h)<0?1:-1;
function laneFree(x?,z?,gap?,me?){for(const t of TR){if(t===me)continue;if((Math.abs(t.x-x)<1.9||Math.abs(t.lane-x)<1.9)&&Math.abs(t.z-z)<gap+t.v*1.3+(t.L||4)/2)return false}
  if(P&&Math.abs(P.x-x)<2.1&&Math.abs(P.z-z)<gap+4+Math.abs(P.v)*1.3)return false;
  for(const s of W.solids)if(Math.abs(s.x-x)<(s.W+(me&&me.W||1.7))/2+.25&&Math.abs(s.z-z)<gap+(s.L||4)/2)return false;
  if(me&&typeof obstacles==='function'){for(const o of LASTOB)if(!o.me&&!o.light&&Math.abs(o.x-x)<(o.W+(me.W||1.7))/2+.3&&Math.abs(o.z-z)<gap+6)return false}return true}
let LASTOB=[];
function placeVeh(t,first){
  if(AL()){const k=TR.indexOf(t);if(t.dir!==1||t.wrong||t.type==='bus'||t.type==='truck'||t.cart&&k%2||k>4){t.z=P.z+1e5;t.x=t.lane=0;t.v=0;t.off=1;t.g.visible=false;return}}
  t.off=0;t.g.visible=true;
  for(let a=0;a<12;a++){let x,z;
    if(AL()){x=0;z=first?P.z-rnd(-25,180):P.z+FZ()*rnd(120,AHEAD*SEG-30)}else
    if(t.wrong){x=6.05;z=P.z-rnd(90,200)}
    else if(t.cart){x=t.dir===1?5.15:-5.15;z=first?P.z-rnd(-20,220):P.z+FZ()*rnd(150,AHEAD*SEG-30)}
    else if(t.dir===1){x=pick([2.2,5.15]);z=first?P.z-rnd(-30,240):(Math.random()<.25&&P.v>2?P.z-FZ()*rnd(45,70):P.z+FZ()*rnd(170,AHEAD*SEG-30))}
    else{x=pick([-2.2,-5.15]);z=first?P.z-rnd(-30,240):P.z+FZ()*rnd(150,AHEAD*SEG-30)}
    if(laneFree(x,z,14)){t.x=t.lane=x;t.z=z;t.v=t.vmax*rnd(.6,1);t.block=0;return}}
  t.z=P.z-9999}
function showcase(list){for(const t of TR)scene.remove(t.g);TR.length=0;for(const [type,dir,x,dz] of list){const v=makeVeh(type);const t={g:v.g,L:v.L,W:v.W,type,dir,wrong:false,vmax:0,v:0,x,z:P.z+dz,lane:x,block:0,honk:99,anim:v.anim,cart:v.cart};scene.add(t.g);TR.push(t)}}
function makeTraffic(){for(const t of TR){scene.remove(t.g);t.g.traverse((o: any) =>o.geometry&&o.geometry.dispose())}TR.length=0;
  const add=(dir?,wrong?)=>{const type=wrong?'tuk':pickType(),v=makeVeh(type);
    const vmax=v.cart?rnd(1.6,2.6):type==='tuk'?rnd(4,6.5):type==='bus'||type==='truck'?rnd(7,10):type==='moto'?rnd(10,15):type==='micro'?rnd(9.5,13):rnd(8,12);
    const t={g:v.g,L:v.L,W:v.W,type,dir,wrong:!!wrong,vmax,v:0,x:0,z:0,lane:0,block:0,honk:rnd(1,4),anim:v.anim,cart:v.cart};scene.add(t.g);TR.push(t);placeVeh(t,true)};
  for(let k=0;k<7;k++)add(1);for(let k=0;k<7;k++)add(-1)}
function obstacles(){const o: Dict[]=TR.filter(t=>!t.off).map(t=>({x:t.x,z:t.z,L:t.L,W:t.W,v:t.v,dir:t.dir,me:t}));
  if(KIDS&&KIDS.phase==='play')o.push({x:0,z:KIDS.z,L:3,W:9,v:0,ped:1});
  if(P&&!(R&&R.inBay))o.push({x:P.x,z:P.z,L:P.L,W:P.W,v:P.v,dir:1,player:1});
  for(const p of PEDS)if(Math.abs(p.x)<(AL()?4.4:7.3)&&p.mode!=='riding')o.push({x:p.x,z:p.z,L:.8,W:.8,v:0,ped:1});
  // أي حد واقف في الشارع: السواق وهو بيزق أو بيغيّر كاوتش، الأسطى، شحات الإشارة، أمين الشرطة
  const per=g=>g&&g.visible!==false&&o.push({x:g.position.x,z:g.position.z,L:.9,W:.9,v:0,ped:1});
  if(driver&&driver.visible)per(driver);if(R&&R.mech&&!R.inBay)per(R.mech);if(lightBeg&&lightBeg.mode!=='off')per(lightBeg.g);
  if(EV&&EV.off)per(EV.off);if(EV&&EV.cop)o.push({x:EV.cop.position.x,z:EV.cop.position.z,L:4.4,W:1.8,v:0,dir:1});
  for(const L of W.lights){const st=lightState(L,T);if(st!=='g'){o.push({x:3.7,z:L.z-1.2,L:2,W:4.2,v:0,dir:1,light:1});o.push({x:-3.7,z:L.z-12+1.2,L:2,W:4.2,v:0,dir:1,light:1})}}
  for(const s of W.solids)if(Math.abs(s.z-P.z)<260)o.push({x:s.x,z:s.z,L:s.L,W:s.W,v:0,dir:1});
  if(POLICE)o.push({x:POLICE.x,z:POLICE.z,L:POLICE.L,W:POLICE.W,v:POLICE.v,dir:1});
  return o}
function updTraffic(dt){const ob=obstacles();LASTOB=ob;
  for(const t of TR){if(t.off)continue;let lead=null,gap=1e9;const fwd=t.dir===1?-1:1;
    for(const o of ob){if(o.me===t)continue;if(Math.min(Math.abs(o.x-t.x),Math.abs(o.x-t.lane))>(o.W+t.W)/2+.3)continue;
      const dz=(o.z-t.z)*fwd;if(dz<=0)continue;const g=dz-(o.L+t.L)/2;if(g<gap){gap=g;lead=o}}
    let want=t.vmax;
    if(lead){const safe=4+t.v*1.1;if(gap<safe)want=Math.min(want,Math.max(0,(lead.ped?0:Math.abs(lead.v))*(gap/safe))*(gap<2.2?0:1))}
    t.v+=clamp(want-t.v,-9*dt,2.6*dt);t.v=Math.max(0,t.v);
    if(lead&&gap<8&&t.v<1.2){t.block+=dt;
      if((lead.player||lead.ped)&&state!=='menu'){t.honk-=dt;if(t.honk<0){t.honk=rnd(2.5,5);farHorn(Math.abs(t.z-P.z));if(lead.player&&Math.random()<.45&&Math.abs(t.z-P.z)<25)shout(pick(L_HONK))}}
      if(t.block>(t.type==='moto'?.4:1.4)&&!t.wrong&&!t.cart&&!AL()){const nl=t.dir===1?(t.lane>3?2.2:5.15):(t.lane<-3?-2.2:-5.15);if(laneFree(nl,t.z,9,t)){t.lane=nl;t.block=0}}}
    else t.block=0;
    {const sq=W.squares&&W.squares.find(q=>Math.abs(q.z-t.z)<16);if(sq&&Math.abs(t.lane)<4)t.lane=Math.sign(t.lane||t.x||1)*5.3}
    if(Math.abs(t.x-t.lane)>.01){const nx=t.x+clamp(t.lane-t.x,-2.4*dt,2.4*dt),o=carOBB(nx,t.z,t.dir===1?0:Math.PI,t.L,t.W);let bad=false;
      for(const s of W.solids)if(Math.abs(s.z-t.z)<(s.L+(t.L||4))/2+.5&&mtvCar(o,carOBB(s.x,s.z,Math.PI,s.L,s.W))){bad=true;break}
      if(!bad)for(const b of W.blocks)if(Math.abs(b.z-t.z)<b.hz+(t.L||4)*.6&&Math.abs(b.x-nx)<b.hx+(t.W||1.7)&&mtvBox(o,b)){bad=true;break}
      if(bad){t.lane=AL()?0:Math.abs(t.lane)>3.5?(t.dir===1?2.2:-2.2):t.x}else t.x=nx}
    t.z+=fwd*t.v*dt;
    // منع التداخل: لو فيه حاجة قدامك في نفس الحارة، قف وراها وماتعدّيش جواها
    for(const o of ob){if(o.me===t||o.light)continue;const ox=o.me?o.me.x:o.x,oz=o.me?o.me.z:o.z;if(Math.abs(ox-t.x)>=(o.W+t.W)/2+.14)continue;
      const dz=(oz-t.z)*fwd,need=(o.L+t.L)/2+(o.ped?1.15:.55);if(dz>=0&&dz<need){t.z=oz-fwd*need;t.v=Math.min(t.v,o.ped?0:Math.max(0,Math.abs(o.me?o.me.v:(o.v||0))))}}
    const rel=(t.z-P.z)*FZ(),far=rel>AHEAD*SEG||rel<-(t.dir===1?75:40);
    if(far)placeVeh(t,false);
    t.g.position.set(t.x,0,t.z);t.g.rotation.y=(t.dir===1?0:Math.PI)+(t.lane-t.x)*.12*(t.dir===1?-1:1);if(t.anim)t.anim(dt,t.v,Math.abs(t.z-P.z)<70)}
  separateTraffic();
  // كلاكسات عشوائية من الزحمة
  if(state!=='menu'&&Math.random()<dt*.25)farHorn(rnd(20,90))}

// ---------- المشاة ----------
const PEDS=[];
function spawnPed(p,first){const s=Math.random()<.5?1:-1;p.side=s;p.x=AL()?s*rnd(4.8,5.5):s*rnd(8,10);p.z=first?P.z-rnd(-30,150):P.z+FZ()*rnd(60,160);p.dir=Math.random()<.5?1:-1;p.v=rnd(1,1.4);p.mode='walk';p.hurt=0;
  p.g.userData.fallTo=0;p.g.userData.fall=0;p.g.userData.inner.rotation.x=0;p.g.userData.inner.position.y=0;
  if(!first&&Math.random()<.22){p.mode='wait';p.x=s*(AL()?4.6:7.8);p.wait=rnd(.5,3)}}
function carNear(x,z){for(const t of TR){const toward=(z-t.z)*(t.dir===1?-1:1);if(Math.abs(t.x-x)<t.W/2+.9&&toward>-t.L/2-1&&toward<t.L/2+2+t.v*1.6)return true}
  if(P&&state==='drive'&&Math.abs(P.x-x)<P.W/2+.9){const toward=P.z-z;if(toward>-P.L/2-1&&toward<P.L/2+2+P.v*1.6)return true}return false}
function makePeds(){for(const p of PEDS)scene.remove(p.g);PEDS.length=0;for(let k=0;k<14;k++){const p={g:makePerson()};scene.add(p.g);spawnPed(p,true);PEDS.push(p)}}
function walkTo(p,tx,tz,dt,sp){[tx,tz]=detour(p.x,p.z,tx,tz);const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(d<.15)return true;const s=Math.min(d,sp*dt);p.x+=dx/d*s;p.z+=dz/d*s;p.g.rotation.y=Math.atan2(-dx,-dz);return false}
function updPeds(dt){
  for(const p of PEDS){
    const near=Math.abs(p.z-P.z)<70;
    p.g.visible=!((p.mode==='walk'||p.mode==='wait'||p.mode==='cross')&&W.noPed(p.z));
    if(p.mode==='board'||p.mode==='riding'||p.mode==='alight')continue;
    if(p.mode==='helper'||p.mode==='down'||p.mode==='busy'){updPerson(p.g,dt,near);p.g.position.set(p.x,pedY(p.x),p.z);continue}
    let an='walk',ts=1,dx=0,dz=0;
    if(p.mode==='walk'){dz=p.dir*p.v;if(Math.abs(p.x)<(AL()?4.7:7.7))dx=Math.sign(p.side)*1.2}
    else if(p.mode==='hail'){an='idle';p.g.rotation.y=Math.PI/2}
    else if(p.mode==='wait'){an='idle';p.wait-=dt;if(p.wait<0){p.mode='cross';p.tx=-p.side*(AL()?rnd(4.8,5.4):rnd(8,9.5))}}
    else if(p.mode==='cross'){dx=Math.sign(p.tx-p.x)*1.3;const nx=p.x+Math.sign(dx)*1.1;if(carNear(nx,p.z)){dx=0;an='idle'}
      else if(Math.abs(p.tx-p.x)<.2){p.mode='walk';p.side=Math.sign(p.tx)}
      // بيلاحظ العربية لو قربت جامد (مش دايماً)
      if(P&&state==='drive'&&!p.noticed&&p.x>0&&p.x<(AL()?4.5:7.3)&&P.z-p.z>0&&P.z-p.z<9&&P.v>3){p.noticed=1;if(Math.random()<.45){p.mode='flee';p.tx=AL()?5.2:8.6;shout(pick(['حاسب يا أسطى!!','إنت أعمى يا عم؟!','براحة يا باشا!']),'bad')}}}
    else if(p.mode==='flee'){an='run';dx=Math.sign(p.tx-p.x)*4;if(Math.abs(p.tx-p.x)<.3){p.mode='walk';p.side=Math.sign(p.tx)}}
    else if(p.mode==='leave'){dx=Math.sign(p.tx-p.x)*1.3;if(Math.abs(p.tx-p.x)<.3){p.mode='walk';p.side=Math.sign(p.tx)}}
    else if(p.mode==='limp'){ts=.5;dx=Math.sign(p.tx-p.x)*.6;if(Math.abs(p.tx-p.x)<.3){p.mode='walk';p.v=.6;p.side=Math.sign(p.tx)}}
    else if(p.mode==='gather'){if(walkTo(p,p.tx,p.tz,dt,1.6)){an='idle';p.g.rotation.y=Math.atan2(-(p.lx-p.x),-(p.lz-p.z))}}
    if(dx||dz){p.x+=dx*dt;p.z+=dz*dt;p.g.rotation.y=Math.atan2(-dx,-dz)}
    setAnim(p.g,an,an==='walk'?ts*(p.v/1.2):1);updPerson(p.g,dt,near);
    p.g.position.set(p.x,pedY(p.x),p.z);
    if(P&&((p.z-P.z)*FZ()<-50||(p.z-P.z)*FZ()>200)&&p.mode!=='flee'&&p.mode!=='gather')spawnPed(p,false)}}
// الكلاكس بيخلي اللي في الشارع يجري على الرصيف
function hornScare(){for(const p of PEDS)if((p.mode==='cross'||p.mode==='wait'||p.mode==='walk')&&Math.abs(p.x)<7.6&&P.z-p.z>-2&&P.z-p.z<30){p.mode='flee';p.tx=p.x>0?8.6:-8.6}}

// ================= اللعبة نفسها =================

let driver=null;
const K={gas:0,brake:0,left:0,right:0};
// ===== حالة أجزاء العربية (بتتآكل مع السواقة، وبتأثر على الأداء وبتجيب الأعطال) =====
const COMP={engine:'الماتور',cool:'التبريد',batt:'البطارية والدينامو',brake:'الفرامل',tire:'الكاوتش',susp:'المساعدين'};
const FAULT_COMP={battery:'batt',alt:'batt',starter:'batt',tire:'tire',oil:'engine',carb:'engine',plugs:'engine',clutch:'engine',overheat:'cool',belt:'cool',leak:'cool',brakes:'brake',shocks:'susp',exhaust:'engine',pump:'engine',coil:'batt',fuse:'batt',fan:'cool',gear:'engine',cv:'susp',steer:'susp',fender:'susp',lights:'batt'};
const SHOP_COMP={mech:['engine','cool','brake','susp'],elec:['batt'],tire:['tire']};
const MAINT_COST={engine:9,cool:5,batt:7,brake:5,tire:6,susp:7};
function wear(k,d){if(P&&P.wear)P.wear[k]=clamp(P.wear[k]-d,0,100)}
function hp(k){return P&&P.wear?P.wear[k]/100:1}
const DRIPS=[];
function drip(col){let d=DRIPS.find(d=>!d.m.visible);if(!d){if(DRIPS.length>40)d=DRIPS.shift();else{d={m:new THREE.Mesh(new THREE.CircleGeometry(.22,14).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({transparent:true,opacity:.75,depthWrite:false,roughness:.15,polygonOffset:true,polygonOffsetFactor:-4}))};scene.add(d.m)}DRIPS.push(d)}
  const p=carPt(rnd(-.2,.2),-P.L*.25);d.m.position.set(p[0],.016,p[1]);d.m.scale.setScalar(rnd(.4,1));d.m.material.color.setHex(col);d.m.visible=true}
function updWear(dt,dv){if(!P.wear||state!=='drive')return;const c=P.car,dm=Math.abs(dv);
  wear('engine',dm*.0022+(P.rpm>c.redline*.85?.25*dt:0));wear('cool',dm*.0018+(P.temp>88?.6*dt:0));wear('batt',dm*.001);wear('tire',dm*.0018);wear('susp',dm*.0008);
  if(K.brake&&P.v>2)wear('brake',P.v*.012*dt);
  if(P.wear.cool<30&&P.engine&&Math.random()<dt*(P.v>1?1.5:.6))drip(0x3fae5a);
  if(P.wear.engine<35&&P.engine&&Math.random()<dt*(P.v>1?1.2:.5))drip(0x15110c);
  if(P.wear.brake<40&&K.brake&&P.v>3&&Math.random()<dt*2)tone2(2600,.25,.05);
  if(P.wear.tire<30&&P.v>3)P.h+=.004*dt*(1-P.wear.tire/30)}
function tone2(f,d,v){try{oneShot('Car_Parking_Brake',v*6,f/1400)}catch(e){}}
function faultWeight(id,w){const k=FAULT_COMP[id];if(!k||!P.wear)return w;return w*(1+(100-P.wear[k])/28)}
const GEARS=[0,4.2,8.5,13.5,99];

function newPlayer(ci){
  if(P&&P.mesh)scene.remove(P.mesh.g);const c=CARS[ci];
  const vg=buildVehicle(c.type,selColor??c.paint,{worn:.7,seed:2});const mesh=carInfo(vg,true);addCockpit(vg,c.type);Object.assign(mesh,{eye:vg.userData.eye,cockpit:vg.userData.cockpit,cwheel:vg.userData.cockpitWheel,needles:vg.userData.needles,mirrorGlass:vg.userData.mirrorGlass,beads:vg.userData.beads});
  mesh.body.children.forEach(o=>{if(o.isMesh&&o.material===MAT.glass()){o.material=o.material.clone();mesh.glassMat=o.material}if(o.isMesh&&o.material===MAT.tail()){mesh.tailMat=mesh.tailMat||o.material.clone();o.material=mesh.tailMat}});if(mesh.mirrorGlass){mesh.mirrorGlass.material.map=mirrorRT.texture;mesh.mirrorGlass.material.color.set(0xffffff);mesh.mirrorGlass.material.needsUpdate=true}
  P={car:c,ci,mesh,x:6.25,z:-4,h:0,v:0,fuel:rnd(5,8),temp:25,money:DF().money,dist:0,engine:true,fault:null,spare:true,recur:null,target:null,
     nextFault:0,crashCd:0,bounce:0,bv:0,lastZ:-4,lastZ0:-4,towed:0,rpm:0,thr:0,gear:1,
     stats:{faults:0,pushes:0,tows:0,spent:0,crashes:0,hits:0,repairs:0},push:null};
  P.L=mesh.L;P.W=mesh.W;{const b=38+c.rel*55;P.wear={};for(const k in COMP)P.wear[k]=clamp(b+rnd(-14,12),20,95)}P.need={food:rnd(.6,.9),drink:rnd(.5,.85),wc:rnd(.6,.95)};P.dirt=rnd(.2,.5);P.nextFault=nextGap();scene.add(mesh.g);
  if(!driver){driver=makePerson('man',{top:'#e8e6df',bottom:'#2d3340',skin:'#b98058',hair:'#1d1712',scale:1});scene.add(driver)}
  driver.visible=false;
  // السواق قاعد جوه العربية وهي ماشية
  const sd=makePerson('man',{top:'#e8e6df',bottom:'#2d3340',skin:'#b98058',hair:'#1d1712',scale:1});sd.userData.pose='sitcart';sd.userData.reins=1;
  const e=mesh.eye;sd.position.set(e.x,e.y-1.22,e.z+.16);mesh.body.add(sd);P.seat=sd;
  P.seatPos=[-e.x,e.y-1.22,e.z+.16]}
function nextGap(){const h=P&&P.wear?Object.values(P.wear as Dict<number>).reduce((a,b)=>a+b,0)/600:.7;return (P?P.dist:0)+260+(-Math.log(1-Math.random()))*1500*CARS[P?P.ci:selCar].rel*(.55+h*.7)*DF().gap}
const carPt=(lx,lz)=>{const c=Math.cos(P.h),s=Math.sin(P.h);return [P.x+lx*c+lz*s,P.z-lx*s+lz*c]};
const yawTo=(px,pz,tx,tz)=>Math.atan2(-(tx-px),-(tz-pz));

/* ---------- الواجهة ---------- */
function shout(t,cls=''){const b=$('#toasts');const e=document.createElement('div');e.className='tst '+cls;e.textContent=t;b.prepend(e);while(b.children.length>3)b.lastChild.remove();setTimeout(()=>e.remove(),2800)}
function pay(n){n=Math.round(n);if(n<=0)return;P.money-=n;P.stats.spent+=n;sCash();const m=$('#pMoney');m.classList.add('flash');setTimeout(()=>m.classList.remove('flash'),500)}
const DIFF={easy:{money:7000,gap:1.4,price:.85,n:'سهل'},normal:{money:5000,gap:1,price:1,n:'عادي'},hard:{money:3500,gap:.7,price:1.2,n:'صعب'}};const DF=()=>DIFF[S.diff]||DIFF.normal;
const costOf=x=>Math.round(x.cost*(x.parts?P.car.parts:1)*DF().price/5)*5;
const chance=ok=>ok>=1?'مضمونة':ok>=.85?'غالباً هتنفع':ok>=.7?'ممكن تنفع':'على حسب حظك';
function dialog(title,text,btns){if(state!=='over'&&state!=='arrest')state='dialog';$('#dT').textContent=title;$('#dX').textContent=text;const bx=$('#dB');bx.innerHTML='';
  btns.forEach(b=>{const e=document.createElement('button');e.className='ob'+(b.quit?' q':'');e.disabled=!!b.dis;
    const l=document.createElement('span');l.textContent=b.t;if(b.sub){const s=document.createElement('small');s.textContent=b.sub;l.appendChild(s)}e.appendChild(l);
    if(b.cost!=null){const c=document.createElement('span');c.className='c'+(b.cost?'':' free');c.textContent=b.cost?fmt(b.cost)+' ج':'ببلاش';e.appendChild(c)}
    e.onclick=()=>{$('#dlg').hidden=true;b.f()};bx.appendChild(e)});
  $('#dlg').hidden=false}
function fade(text,cb,ms=2200){$('#fadeT').textContent=text;$('#fade').hidden=false;setTimeout(()=>{try{cb()}catch(e){console.error(e);if(state==='tow')state='drive'}finally{setTimeout(()=>$('#fade').hidden=true,250)}},ms)}
const quitBtn: Dict={t:'سيبها وروّح',quit:1,f:()=>over('quit')};

/* ---------- الأعطال: العطل بيتحدد على طول ---------- */
function triggerFault(id?,msg?){
  const def=FAULTS[id];P.fault={id,def,tried:new Set()};P.stats.faults++;P.recur=null;P.hinted=0;P.target=null;sCough();
  if(def.stop){P.engine=false;state='stalled';shout(msg||pick(['العربية بتشرّق.. وطفت!','لأ لأ لأ.. مش دلوقتي!','طفت في نص الشارع!']),'bad')}
  else{shout(msg||'فيه حاجة مش مظبوطة..','bad');fixMenu()}}
function afterStop(){
  if(P.x<(AL()?1.5:5.7))dialog('العطل: '+P.fault.def.n,P.fault.def.sym+'. والعربيات اللي وراك ولّعت كلاكسات.',[{t:'انزل زقها على جنب',sub:'وادعي حد يساعدك',f:()=>startPush('curb')}]);
  else fixMenu()}
function fixMenu(){const f=P.fault,def=f.def,btns=[];
  def.fix.filter(x=>!x.at&&!f.tried.has(x.t)&&!(x.spare&&!P.spare)).forEach(x=>{const c=costOf(x);btns.push({t:x.t,sub:chance(x.ok),cost:c,dis:c>P.money,f:()=>doFix(x)})});
  let shop=findShop(def.place);const nm=SHOP[def.place].n;
  if(!shop)shop={type:def.place,z:P.z-rnd(250,380),name:pick(SHOP[def.place].names),virt:1};
  const d=Math.round(P.z-shop.z);
  if(!shop.virt){if(def.stop)btns.push({t:`زقها لحد ${nm}`,sub:`على بعد ${fmt(d)} متر`,cost:0,f:()=>startPush('shop',shop)});
    else btns.push({t:`سوق بالراحة لحد ${nm}`,sub:`على بعد ${fmt(d)} متر`,cost:0,f:()=>{P.hinted=0;P.target=shop;state='drive'}})}
  const tc=Math.round((300+d*.8)/10)*10;btns.push({t:'اتصل بونش',sub:`يشيلها لحد ${nm}`,cost:tc,dis:tc>P.money,f:()=>tow(shop,tc)});
  btns.push(quitBtn);
  if(btns.every(b=>b.dis||b.quit))return over('fix');
  dialog('العطل: '+def.n,`${def.sym}. تعمل إيه؟ معاك ${fmt(P.money)} جنيه.`,btns)}
const SELF_STEPS={tire:['طلّعت الكريك والاستبن','فكّيت الصواميل','ركّبت الاستبن وربطت'],exhaust:['نمت تحت العربية','ربطت الشكمان بالسلك'],plugs:['فتحت الكبوت','فكّيت البوجيهات','نضّفتها بالفرشة وركّبتها'],
  overheat:['فتحت الكبوت','قعدت تستنى لحد ما بردت','حطيت المية'],carb:['فتحت الكبوت','استنيت ربع ساعة','جرّبت تدوّر']};
function doFix(x){const c=costOf(x);pay(c);const id=P.fault.id;
  if(x.spare)P.spare=false;
  if(x.push)return startPush('start',null,x);
  if(x.jerry)return fade('عيل من الشارع جري جاب جركن بنزين.. وخد البقشيش',()=>{P.fuel+=5;repaired(x)},1800);
  if(x.self){driver.visible=true;const p=carPt(-P.W/2-.5,0);driverPos(p[0],p[1]);
    return playRepair({worker:driver,mode:FAULTS[id].anim||'hood',steps:SELF_STEPS[id]||['بتحاول تصلّح'],fx:x.cool?'steam':null,self:1},()=>{driver.visible=false;roll(x)})}
  roll(x)}
function roll(x){if(Math.random()<x.ok)repaired(x);else{P.fault.tried.add(x.t);starterSound(false);setTimeout(sCough,700);shout('ماانفعتش! جرّب حاجة تانية','bad');setTimeout(fixMenu,900)}}
function repaired(x){const id=P.fault.id;P.fault=null;P.hinted=0;P.target=null;P.stats.repairs++;{const k=FAULT_COMP[id];if(k&&P.wear)P.wear[k]=x.temp?Math.min(100,P.wear[k]+15):x.q==='orig'?100:x.q==='cheap'?55:Math.max(P.wear[k],x.parts?92:80)}
  if(x.q==='cheap'){P.recur={id,at:P.dist+rnd(400,1100),msg:'القطعة الأي كلام باظت تاني!'}}
  if(x.cool||id==='overheat')P.temp=45;
  if(x.temp)P.recur={id,at:P.dist+rnd(250,650),msg:'العطل القديم رجع تاني!'};
  else if(x.parts&&Math.random()<.12)P.recur={id,at:P.dist+rnd(300,800),msg:'القطعة اللي اتركبت طلعت مضروبة!'};
  P.nextFault=Math.max(P.nextFault,P.dist+250);starterSound(true);setTimeout(()=>{P.engine=true},900);
  if(!R||!R.inBay)state='drive';shout(pick(L_OK),'good')}
function refuel(fault){state='dialog';const need=P.car.tank-P.fuel;
  if(P.money<FUEL_PRICE*2)return over('fuel');
  const ls=[...new Set([2,5,10,Math.ceil(need)])].filter(l=>l<=Math.ceil(need)).sort((a,b)=>a-b);
  const btns: Dict[]=ls.map(l=>({t:l>=Math.ceil(need)?'فوّل التانك':`${fmt(l)} لتر`,cost:l*FUEL_PRICE,dis:l*FUEL_PRICE>P.money,f:()=>{pay(l*FUEL_PRICE);P.fuel=Math.min(P.car.tank,P.fuel+l);sPump(true);setTimeout(()=>sPump(false),900+l*120);
    if(P.fault&&P.fault.id==='fuel'){P.fault=null;starterSound(true);setTimeout(()=>P.engine=true,900)}state='drive';shout('العامل: "أخلّيها ٩٢ يا باشا؟"','good')}}));
  btns.push(fault?quitBtn:{t:'مش دلوقتي',quit:1,f:()=>state='drive'});
  dialog('البنزينة',`التانك فيه ${fmt(P.fuel)} لتر من ${fmt(P.car.tank)}. اللتر بـ ${fmt(FUEL_PRICE)} جنيه.`,btns)}
function tow(shop,cost){pay(cost);P.stats.tows++;state='tow';
  fade(pick(['اتصلت بالونش.. قالك "خمس دقايق يا باشا" وجه بعد ساعة','الونش شال العربية وانت قاعد جنب السواق بتشرب شاي','الونش جه وفاصل في الحساب.. بس وصّلك']),()=>{
    P.towed+=Math.max(0,P.z-shop.z);P.z=shop.z+6;P.x=6.25;P.v=0;P.h=0;P.lastZ=P.lastZ0=P.z;ensureSegments();
    for(const t of TR)if(Math.abs(t.z-P.z)<12&&t.dir===1)placeVeh(t,false);
    if(shop.virt){const real=W.shops.filter(s=>s.type===shop.type&&Math.abs(s.z-P.z)<160).sort((a,b)=>Math.abs(a.z-P.z)-Math.abs(b.z-P.z))[0];if(real){shop=real;P.z=shop.z+6;P.lastZ=P.lastZ0=P.z}}arrive(shop)},2400)}
function arrive(shop){P.v=0;P.hinted=0;P.target=null;if(P.fault&&P.fault.id==='fuel')return refuel(true);if(!P.fault){state='drive';return}
  if(shop.bay)enterBay(shop);else shopMenu(shop)}

/* ---------- الورشة: العربية تدخل والأسطى يصلّح ---------- */
let MECH=null;
function enterBay(shop){state='repair';const b=shop.bay,sz=Math.max(P.z,shop.z+5),ins=P.x>9;
  R={phase:'enter',t:0,shop,inBay:true,p0:ins?[P.x,P.z]:[P.x,sz],p1:ins?[(P.x+b.x)/2,shop.z]:[6.7,shop.z],p2:[b.x,shop.z],dur:ins?1.6:4};
  P.engine=P.engine&&!P.fault.def.stop;
  const m=MECH||(MECH=makePerson('man',{top:'#3a4a63',bottom:'#3a4a63',hair:'#1d1712'}));m.visible=true;m.userData.pose='';m.position.set(b.x+2.6,0,shop.z+b.bw/2-1);scene.add(m);R.mech=m;setAnim(m,'idle');
  $('#rep').hidden=false;$('#repT').textContent=P.fault.def.stop?'الصنايعية بيزقوا العربية جوه الورشة..':'بتدخل الورشة..';$('#repBar').style.width='0%';$('#skip').hidden=true}
// السواق بيروح للأسطى ويحاسبه بالفلوس وبعدين يركب
function payScene(done){if(!R||!R.mech){done();return}R.phase='pay';R.t=0;R.payDone=done;$('#repT').textContent='بتحاسب الأسطى..'}
function updPay(dt){const m=R.mech.position,tx=m.x+(P.x>m.x?.7:-.7),tz=m.z;
  if(R.pp!=='give'&&R.pp!=='back'){if(walkPerson(driver,tx,tz,dt,1.6)){R.pp='give';R.t=0;driver.rotation.y=yawTo(driver.position.x,driver.position.z,m.x,m.z);setAnim(driver,'idle');driver.userData.beg=1;sCash();shout(`💵 دفعت ${fmt(R.paid||0)} جنيه للأسطى.. "تسلم إيدك يا ريّس"`,'good')}}
  else if(R.pp==='give'&&R.t>1.6){driver.userData.beg=0;R.pp='back'}
  else if(R.pp==='back'){const dp=carPt(-P.W/2-.5,-.1);if(walkPerson(driver,dp[0],dp[1],dt,1.8)){driver.visible=false;oneShot('Car_Door_Close',.8);R.pp=null;const d=R.payDone;R.payDone=null;d&&d()}}}
function bez(a,b,c,t){const u=1-t;return [u*u*a[0]+2*u*t*b[0]+t*t*c[0],u*u*a[1]+2*u*t*b[1]+t*t*c[1]]}
function bezT(a,b,c,t){return [2*(1-t)*(b[0]-a[0])+2*t*(c[0]-b[0]),2*(1-t)*(b[1]-a[1])+2*t*(c[1]-b[1])]}
function shopMenu(shop){const f=P.fault,def=f.def;
  // محل من غير ورشة (البنزينة أو مكان الونش): الأسطى بيطلع يصلّح على الرصيف بدل ما اللعبة تقف
  if(!R){const m=MECH||(MECH=makePerson('man',{top:'#3a4a63',bottom:'#3a4a63',hair:'#1d1712'}));m.visible=true;m.userData.pose='';
    const mp=carPt(P.W/2+1.4,-P.L/2+.4);m.position.set(mp[0],0,mp[1]);scene.add(m);setAnim(m,'idle');
    R={phase:'wait',t:0,shop,inBay:false,roadside:true,mech:m};state='repair';P.v=0;
    driver.visible=true;const dp=carPt(-P.W/2-1.1,.2);driverPos(dp[0],dp[1]);driver.rotation.y=P.h+Math.PI/2;setAnim(driver,'idle')}
  if(f.extra==null)f.extra=Math.random()<.2?rnd(.3,.6):0;
  const opts=def.fix.filter(x=>x.at&&!f.tried.has(x.t)).map(x=>({x,c:Math.round(costOf(x)*(1+f.extra)/5)*5}));
  if(!opts.length||opts.every(o=>o.c>P.money))return over('fix');
  const txt=f.extra?`الأسطى بص بصة وقال: "${pick(L_FAHL)}".. الأسعار زادت ${fmt(f.extra*100)}٪`:`الأسطى بص وقال: "${def.n}.. بسيطة إن شاء الله"`;
  const opts2=[];for(const o of opts){if(o.x.parts){opts2.push({x:{...o.x,q:'orig',t:o.x.t+' — قطعة أصلي'},c:Math.round(o.c*1.6/5)*5,sub:'أغلى بس بتعيش'});opts2.push({x:{...o.x,q:'cheap',ok:Math.min(o.x.ok,.85),t:o.x.t+' — قطعة أي كلام'},c:Math.round(o.c*.6/5)*5,sub:'أرخص بس ممكن تبوظ تاني قريب'})}else opts2.push(o)}
  dialog(shop.name,txt,[...opts2.map(o=>({t:o.x.t,sub:o.sub||chance(o.x.ok),cost:o.c,dis:o.c>P.money,f:()=>{pay(o.c);R.paid=o.c;
    playRepair({worker:R.mech,mode:def.anim||'hood',steps:def.steps||['بيصلّح'],fx:def.fx,inBay:1},()=>{
      if(Math.random()<o.x.ok){repaired(o.x);payScene(exitBay)}
      else{f.tried.add(o.x.t);starterSound(false);shout('الأسطى: "لأ دي مش هي.. محتاجة حاجة تانية"','bad');setTimeout(()=>shopMenu(shop),900)}})}})),quitBtn])}
// ===== إشارات المرور + كاميرات المراقبة + شحات الإشارة =====
let lightBeg=null;
function updLights(dt){if(!P)return;
  for(const L of W.lights){const st=lightState(L,T);if(L.st!==st){L.st=st;lightPaint(L,st)}
    if(state==='drive'&&!L.passed&&P.lastZ0>L.z&&P.z<=L.z){L.passed=1;if(st==='r'&&P.v>1.5){const fine=Math.round(400*DF().price/50)*50*(P.noLicense?2:1);pay(fine);const f=$('#flash');f.style.transition='none';f.style.opacity=.9;requestAnimationFrame(()=>{f.style.transition='opacity .6s';f.style.opacity=0});shout(`📸 كاميرا المراقبة صوّرتك وانت كاسر الإشارة.. مخالفة ${fmt(fine)} جنيه`,'bad');P.stats.redRun=(P.stats.redRun||0)+1}
      else if(st==='r')0;else if(st!=='g')shout('عدّيت على الأصفر.. المرة الجاية استنى','bad')}}
  // شحات الإشارة: لما توقف في الأحمر بيجي لحد الشباك
  const L=W.lights.find(L=>L.z<P.z+2&&L.z>P.z-16&&!L.passed);
  const red=L&&L.st!=='g'&&P.v<.6&&state==='drive';
  if(!lightBeg){lightBeg={g:makeBeggar(),mode:'off'};lightBeg.g.userData.pose='';lightBeg.g.visible=false;scene.add(lightBeg.g);scene.add(lightBeg.g.userData.cup)}
  const b=lightBeg,g=b.g;
  if(red&&b.mode==='off'){b.mode='in';b.x=.4;b.z=P.z-3;g.visible=true;b.said=0}
  if(b.mode!=='off'){const win=carPt(-P.W/2-.55,-.3),tx=b.mode==='out'?.3:win[0],tz=b.mode==='out'?b.z:win[1];
    const dx=tx-b.x,dz=tz-b.z,d=Math.hypot(dx,dz);
    if(d>.15){const s=Math.min(d,1.3*dt);b.x+=dx/d*s;b.z+=dz/d*s;g.rotation.y=Math.atan2(-dx,-dz);setAnim(g,'walk',1)}
    else{setAnim(g,'idle');if(b.mode==='in'){g.rotation.y=Math.atan2(P.x-b.x,0)>0?-Math.PI/2:Math.PI/2;g.rotation.y=-Math.PI/2;if(!b.said){b.said=1;shout('الشحات على الشباك: "'+pick(['حسنة لله يا باشا.. ربنا يحرسلك العربية','ادعيلك الإشارة تفتح يا بيه','جنيه واحد يا حاج، ربنا يخليلك ولادك'])+'"');a_beg=1}}else if(b.mode==='out'){b.mode='off';g.visible=false}}
    if(b.mode==='in'&&(!red||P.v>.8))b.mode='out';
    g.position.set(b.x,0,b.z);updBeggar(g,dt)}}
let a_beg=0;
// ===== الإسعاف: بتيجي تشيل المصاب وتمشي =====
let AMB=null;
function callAmbulance(p){if(AMB)return;const g=buildVehicle('micro',0xf4f4f0);
  const red=new THREE.MeshStandardMaterial({color:0xd01020,roughness:.5}),blu=new THREE.MeshStandardMaterial({color:0x2050ff,emissive:0x2050ff,emissiveIntensity:2});
  const u=g.userData,b=u.body||g;for(const s of [-1,1]){const st=new THREE.Mesh(new THREE.BoxGeometry(.02,.22,u.L*.8),red);st.position.set(s*(u.W/2+.01),.95,0);b.add(st)}
  const bar=new THREE.Mesh(new THREE.BoxGeometry(1.1,.14,.3),blu);bar.position.set(0,(u.H||1.9)+.08,-u.L*.3);b.add(bar);
  const fwd=p.x>0?-1:1,side=p.x>0?1:-1;let lane=side*5.15;if(Math.abs(P.x-lane)<2.3)lane=side*2.2;if(Math.abs(P.x-lane)<2.3)lane=-side*2.2;g.position.set(lane,0,p.z-fwd*90);if(fwd>0)g.rotation.y=Math.PI;scene.add(g);
  AMB={g,p,lane,fwd,z:p.z-fwd*90,v:13,phase:'come',t:0,bar,L:u.L||4.6,W:u.W||1.8};sirenOn();shout('🚑 الإسعاف جاية','bad')}
function updAmb(dt){const A=AMB;if(!A)return;A.t+=dt;A.bar.material.emissiveIntensity=(Math.floor(A.t*6)%2)?3:.3;
  if(A.phase==='come'){const tz=A.p.z-A.fwd*6,gap=(tz-A.z)*A.fwd;A.v=clamp(gap*.9,0,13);A.z+=A.fwd*A.v*dt;if(gap<.3){A.phase='load';A.t=0;shout('المسعفين نزلوا شالوا المصاب على النقالة','bad')}}
  else if(A.phase==='load'){if(A.t>2.6){try{personGetUp(A.p.g)}catch(e){}A.p.g.visible=false;A.p.mode='walk';A.p.z=P.z+400;releaseCrowd&&releaseCrowd();A.phase='go';A.t=0}}
  else if(A.phase==='go'){A.v=Math.min(16,A.v+5*dt);A.z+=A.fwd*A.v*dt;if(A.t>9){scene.remove(A.g);AMB=null;if(!POLICE)sirenOff()}}
  A.g.position.set(A.lane,0,A.z)}
function updLic(){let b=$('#licBadge');if(!b){b=document.createElement('div');b.id='licBadge';b.className='sign';b.textContent='🚫 الرخصة مسحوبة';document.body.appendChild(b)}b.hidden=!(P&&P.noLicense)}
// ===== محدش يعدّي جوه العربية: أي حد ماشي حواليها بيلف من جنبها =====
function keepOut(x,z,mg=.32){if(!P)return null;const c=Math.cos(P.h),s=Math.sin(P.h),dx=x-P.x,dz=z-P.z;let lr=dx*c-dz*s,lf=-(dx*s+dz*c);const hw=P.W/2+mg,hl=P.L/2+mg;
  if(Math.abs(lr)>=hw||Math.abs(lf)>=hl)return null;if(hw-Math.abs(lr)<hl-Math.abs(lf))lr=Math.sign(lr||1)*hw;else lf=Math.sign(lf||1)*hl;
  return [P.x+lr*c-lf*s,P.z-lr*s-lf*c]}
function keepPeopleOut(){if(!P||!P.mesh)return;
  if(driver&&driver.visible&&state!=='drive'){const q=keepOut(driver.position.x,driver.position.z,.28);if(q){driver.position.x=q[0];driver.position.z=q[1]}}
  for(const p of PEDS){if(p.mode==='riding'||p.mode==='board'||p.mode==='alight')continue;const q=keepOut(p.x,p.z,.3);if(q){p.x=q[0];p.z=q[1];p.g.position.x=q[0];p.g.position.z=q[1]}}
  if(lightBeg&&lightBeg.mode!=='off'){const q=keepOut(lightBeg.x,lightBeg.z,.25);if(q){lightBeg.x=q[0];lightBeg.z=q[1]}}
  if(POLICE&&POLICE.off){const o=POLICE.off.position,q=keepOut(o.x,o.z,.3);if(q){o.x=q[0];o.z=q[1]}}}
// ===== الدخول بالعربية للمحل/الورشة/البنزينة =====
function shopZone(){for(const s of W.shops){if(s.bay){const hw=s.bay.bw/2-1.05,dz=Math.abs(P.z-s.z);if(dz<hw+.6||(P.x>10.4&&dz<hw+1))return {s,xmax:10.5+s.bay.D-1.6,z0:s.z-hw,z1:s.z+hw};if(dz<hw+8&&P.x<=10.3)return {s,xmax:9.7,z0:-1e9,z1:1e9}}
  else if(s.type==='fuel'&&Math.abs(P.z-s.z)<5.5)return {s,xmax:14.4,z0:s.z-5,z1:s.z+5}}return null}
let AUTO=null;
function autoMove(tx,tz,th,dur,done){AUTO={x0:P.x,z0:P.z,h0:P.h,tx,tz,th,t:0,dur,done,prev:state};state='auto';P.v=0}
function updAuto(dt){const A=AUTO;A.t+=dt;const k=Math.min(1,A.t/A.dur),e=k*k*(3-2*k);P.x=A.x0+(A.tx-A.x0)*e;P.z=A.z0+(A.tz-A.z0)*e;P.h=A.h0+(A.th-A.h0)*e;for(const w of P.mesh.wheels)w.rotation.x+=dt*3;
  if(k>=1){AUTO=null;state='drive';P.h=0;A.done&&A.done()}}
function backOut(){autoMove(5.2,P.z+5,0,2.6,()=>{P.lastZ0=P.z;shout('اطلع على الطريق تاني','good')})}
function checkDriveIn(){if(state!=='drive'||!P)return;const zn=shopZone();if(!zn||P.v>3.2)return;const s=zn.s;
  if(P.svc){if(P.x>10.4){P.svc=0;backOut()}return}
  if(s.bay&&P.x>11.2){P.hinted=0;P.target=null;if(P.fault)arrive(s);else{P.v=0;P.svc=1;maintMenu(s)}}
  else if(s.type==='fuel'&&P.x>12.2){P.v=0;P.svc=1;stationMenu(s)}}
// ===== المدينة: شوارع جانبية تدخلها، خريطة دايرية، ومهمات =====
const CITY={streets:[],cur:0,cross:[]};
const curS=()=>CITY.streets[CITY.cur];
function glob(x,z,s=curS()){const d=s.d,fx=Math.sin(d),fy=Math.cos(d),rx=Math.cos(d),ry=-Math.sin(d);return [s.ox+fx*(-z)+rx*x,s.oy+fy*(-z)+ry*x]}
function initCity(){W.mode='main';KIDS&&KIDS.end&&KIDS.end();KIDS=null;CITY.streets=[{name:pick(STREETS),ox:0,oy:0,d:0,zMin:0,zMax:0}];CITY.cur=0;CITY.cross=[];W.firstCross=null;W.firstNames=null;updStreetTag()}
function showCityUI(on){const r=$('#rmap');if(r)r.hidden=!on;const t=$('#stTag');if(t)t.hidden=!on}
function updStreetTag(){let t=$('#stTag');if(!t){t=document.createElement('div');t.id='stTag';t.className='sign';document.body.appendChild(t)}t.textContent='📍 '+curS().name;t.hidden=!(state!=='menu'&&state!=='over')}
function updCity(dt){if(!P||!CITY.streets.length)return;const s=curS();s.zMin=Math.min(s.zMin,P.z);s.zMax=Math.max(s.zMax,P.z);
  for(const c of W.crosses){const g=glob(0,c.z);if(!CITY.cross.some(q=>Math.hypot(q[0]-g[0],q[1]-g[1])<3))CITY.cross.push([g[0],g[1],s.d,c.names.r,c.names.l])}
  if(state!=='drive')return;
  const c=W.crosses.find(c=>Math.abs(P.z-c.z)<c.half+1);if(!c)return;
  const TX=AL()?9:16;if(P.x>TX&&Math.sin(P.h)<-.35)turnInto(c,1);else if(P.x<-TX&&Math.sin(P.h)>.35)turnInto(c,-1)}
function turnInto(c,side){const old=curS(),cg=glob(0,c.z),nd=old.d+side*Math.PI/2,name=side>0?c.names.r:c.names.l;
  // من غير شاشة سودا: بنحوّل مكانك واتجاهك لإحداثيات الشارع الجديد ونبني حواليك على طول
  const ns={name,ox:cg[0]+Math.sin(nd)*20,oy:cg[1]+Math.cos(nd)*20,d:nd,zMin:20,zMax:20};
  CITY.streets.push(ns);CITY.cur=CITY.streets.length-1;
  const nx=side*(P.z-c.z),nz=20-Math.abs(P.x),nh=P.h+side*Math.PI/2,dX=nx-P.x,dZ=nz-P.z,ch=Math.cos(side*Math.PI/2),sh=Math.sin(side*Math.PI/2);
const wasAlley=AL();W.mode=ALLEYS.includes(name)?'alley':'main';
  resetWorld();W.firstCross=-1;W.firstNames={r:old.name,l:old.name,main:!wasAlley};
  P.x=nx;P.z=nz;P.h=nh;P.side=1;P.lastZ=P.lastZ0=P.z;W.back=false;
  // الكاميرا تلف مع العربية في نفس اللحظة
  for(const v of [cam.position,lkS]){const rx=v.x-(P.x-dX),rz=v.z-(P.z-dZ);v.x=P.x+(rz*side);v.z=P.z-(rx*side)}
  // في الشارع الرئيسي: ندخل في الحارة اليمين على طول (مش في وش اللي جاي)
  if(!AL()&&P.x<2){const sh=3.6;P.x+=sh;cam.position.x+=sh;lkS.x+=sh}
  ensureSegments(true);KIDS&&KIDS.end&&KIDS.end();KIDS=null;kidsNext=rnd(4,9);
  for(const t of TR)placeVeh(t,true);for(const p of PEDS)if(p.mode!=='riding')spawnPed(p,true);for(const b of BEG)spawnBeggar(b,true);
  updStreetTag();shout(`↪ دخلت ${name}`+(AL()?' · حارة اتجاه واحد':''),'good');missionOnTurn(side,name)}
// --- عيال بتلعب كورة في الحارة: تستناهم يخلصوا الماتش ---
let KIDS=null,kidsNext=4;const BALLG=new THREE.SphereGeometry(.17,12,8),BALLM=new THREE.MeshStandardMaterial({color:0xf4f1ea,roughness:.55});
function startKids(){const z=P.z+FZ()*rnd(55,75);if(W.noPed(z))return;const g=new THREE.Group(),kids=[];
  for(let k=0;k<5;k++){const m=makePerson('man',{scale:rnd(.55,.68),top:pick(['#d7263d','#2a62a8','#f4efe4','#2f8f4e','#e8a21a']),bottom:pick(['#1c2333','#3a3a3a','#2a62a8'])});
    const kd={g:m,x:rnd(-3,3),z:z+rnd(-2.5,2.5),tx:0,tz:0,t:0};kd.tx=kd.x;kd.tz=kd.z;scene.add(m);kids.push(kd)}
  const ball=new THREE.Mesh(BALLG,BALLM);ball.castShadow=true;scene.add(ball);
  // جول من طوبتين على الجنبين
  for(const s of [-1,1])for(const e of [-1,1]){const b=new THREE.Mesh(UB,EM(0x9a4a2a));b.scale.set(.3,.25,.45);b.position.set(e*.8,.12,z+s*5.5);g.add(b)}
  scene.add(g);KIDS={z,kids,ball,goal:g,bx:0,bz:z,bvx:0,bvz:0,phase:'play',wait:0,said:0,
    end(){for(const k of kids)scene.remove(k.g);scene.remove(ball);scene.remove(g)}}}
function updKids(dt){
  if(!KIDS){if(!AL()||state!=='drive')return;kidsNext-=dt;if(kidsNext<0){kidsNext=rnd(25,45);startKids()}return}
  const K2=KIDS,dz=(K2.z-P.z)*FZ();
  if(dz<-40||dz>140||!AL()){K2.end();KIDS=null;return}
  // الكورة بتتنطط بين العيال
  if(K2.phase==='play'){K2.bvx*=Math.pow(.6,dt);K2.bvz*=Math.pow(.6,dt);K2.bx+=K2.bvx*dt;K2.bz+=K2.bvz*dt;K2.bx=clamp(K2.bx,-3.6,3.6);K2.bz=clamp(K2.bz,K2.z-5,K2.z+5);
    if(Math.hypot(K2.bvx,K2.bvz)<1.2){const t=pick(K2.kids);K2.bvx=(t.x-K2.bx)*rnd(1.2,1.8);K2.bvz=(t.z-K2.bz)*rnd(1.2,1.8)}
    // العربية قربت: لازم تقف وتستنى
    if(dz>0&&dz<16){if(!K2.said){K2.said=1;shout(pick(['استنى العيال يخلصوا الماتش يا أسطى 😅','"جووول!".. استنى لما يخلصوا','العيال بيلعبوا كورة.. اصبر شوية']))}
      if(Math.abs(P.v)<1)K2.wait+=dt;if(K2.wait>6){K2.phase='leave';shout('العيال: "عدّي يا عمو".. وخلّوا السكة','good')}}
    const stop=K2.z-FZ()*(P.L/2+5.5);if(Math.abs(P.x)<4.4&&(P.z-stop)*FZ()>0&&(K2.z-P.z)*FZ()>0){P.z=stop;P.v=Math.min(P.v,0)}}
  else{K2.bx+=(4.9-K2.bx)*Math.min(1,dt*2);K2.bz+=(K2.z-K2.bz)*Math.min(1,dt*2)}
  K2.ball.position.set(K2.bx,.17+Math.abs(Math.sin(T*7))*.25,K2.bz);K2.ball.rotation.x+=K2.bvz*dt*3;
  for(const k of K2.kids){let tx,tz,an='idle';
    if(K2.phase==='play'){k.t-=dt;if(k.t<0){k.t=rnd(.6,1.6);k.tx=clamp(K2.bx+rnd(-2.5,2.5),-3.4,3.4);k.tz=K2.bz+rnd(-3,3)}tx=k.tx;tz=k.tz}
    else{tx=(k.x>0?1:-1)*rnd(4.8,5.3);tz=k.tz;if(Math.abs(k.x)<4.6)k.tx=tx}
    tx=K2.phase==='play'?tx:k.tx;const ddx=tx-k.x,ddz=tz-k.z,d=Math.hypot(ddx,ddz);
    if(d>.25){const sp=K2.phase==='play'?3.2:2.4;k.x+=ddx/d*Math.min(d,sp*dt);k.z+=ddz/d*Math.min(d,sp*dt);an='run';k.g.rotation.y=Math.atan2(-ddx,-ddz)}
    else k.g.rotation.y=Math.atan2(-(K2.bx-k.x),-(K2.bz-k.z));
    setAnim(k.g,an,an==='run'?1.2:1);updPerson(k.g,dt,Math.abs(k.z-P.z)<70);k.g.position.set(k.x,pedY(k.x),k.z)}}
// --- الخريطة الدايرية (اضغط عليها تكبر) ---
let MAPBIG=false;
setTimeout(()=>{const c=document.getElementById('rmap');if(c)c.onclick=()=>{MAPBIG=!MAPBIG;c.classList.toggle('big',MAPBIG);drawRMap()}},500);
function drawRMap(){const cv=$('#rmap');if(!cv||!P||!CITY.streets.length)return;const big=MAPBIG,ctx=cv.getContext('2d'),W2=cv.width,H2=cv.height,R=W2/2;
  const [px,py]=glob(P.x,P.z),sc=big?.55:1.1,s=curS(),rot=-(s.d+(-P.h));ctx.clearRect(0,0,W2,H2);ctx.save();ctx.beginPath();ctx.arc(R,R,R-2,0,7);ctx.clip();
  ctx.fillStyle='#e9dfc8';ctx.fillRect(0,0,W2,H2);ctx.translate(R,R);ctx.rotate(rot);ctx.scale(sc,-sc);ctx.translate(-px,-py);
  // البلوكات (خلفية)
  ctx.fillStyle='#d8c8a6';for(let gx=Math.floor((px-400)/60)*60;gx<px+400;gx+=60)for(let gy=Math.floor((py-400)/60)*60;gy<py+400;gy+=60)ctx.fillRect(gx+6,gy+6,48,48);
  // الشوارع اللي عديت فيها
  ctx.lineCap='round';for(const st of CITY.streets){const a=glob(0,st.zMax+60,st),b=glob(0,st.zMin-160,st);ctx.strokeStyle='#fff';ctx.lineWidth=16;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();ctx.strokeStyle='#f2c230';ctx.lineWidth=2;ctx.stroke()}
  for(const q of CITY.cross){const d=q[2]+Math.PI/2,ax=Math.sin(d),ay=Math.cos(d);ctx.strokeStyle='#fff';ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(q[0]-ax*90,q[1]-ay*90);ctx.lineTo(q[0]+ax*90,q[1]+ay*90);ctx.stroke()}
  // هدف المهمة
  const M=MIS;if(M&&M.target){ctx.fillStyle='#d7263d';ctx.beginPath();ctx.arc(M.target[0],M.target[1],big?9:7,0,7);ctx.fill()}
  if(M&&M.nextCross){ctx.strokeStyle='#2a7bd8';ctx.lineWidth=4;ctx.beginPath();ctx.arc(M.nextCross[0],M.nextCross[1],12,0,7);ctx.stroke()}
  ctx.restore();
  // السهم بتاعك في النص
  ctx.save();ctx.translate(R,R);ctx.fillStyle='#d7263d';ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(8,9);ctx.lineTo(0,4);ctx.lineTo(-8,9);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  ctx.strokeStyle='#25170c';ctx.lineWidth=4;ctx.beginPath();ctx.arc(R,R,R-2,0,7);ctx.stroke();ctx.fillStyle='#25170c';ctx.font='bold 14px Cairo';ctx.textAlign='center';ctx.fillText('ش',R,16)}
// --- المهمات (فوق على اليمين) ---
let MIS=null,misNext=40;
const MTYPES=[
  {n:'أم علي',w:'woman',pick:'أم علي مستنياك على الرصيف قدام',goal:'عايزة توصّل ابنها مدرسة النور',place:'مدرسة النور الابتدائية',rw:[160,260],kid:1},
  {n:'الحاج محمود',w:'man',pick:'الحاج محمود مستنيك قدام',goal:'رايح صلاة الجمعة في جامع السلام',place:'جامع السلام',rw:[120,200]},
  {n:'مدام سعاد',w:'woman',pick:'مدام سعاد مستنياك قدام ومعاها شنط',goal:'رايحة السوق',place:'سوق الخضار',rw:[140,220]},
  {n:'عم حسن',w:'man',pick:'عم حسن مستنيك قدام',goal:'عايز يروح المستشفى يكشف',place:'مستشفى الحياة',rw:[180,280]},
  {n:'منة',w:'woman',pick:'منة مستنياك قدام',goal:'متأخرة على الجامعة',place:'الجامعة',rw:[150,240]}];
function newMission(){if(MIS||!P||state!=='drive')return;const t=pick(MTYPES),turns=1+(Math.random()<.4?1:0),route=[];for(let k=0;k<turns;k++)route.push({side:Math.random()<.55?1:-1,count:1+(Math.random()<.35?1:0)});
  const p=PEDS.find(p=>(p.mode==='walk'||p.mode==='wait')&&p.z<P.z-60&&!W.noPed(p.z));if(!p)return;
  p.mode='hail';p.x=AL()?4.8:7.9;p.side=1;p.g.userData.pose='beg';p.offer={d:0,place:t.place,rw:Math.round(rnd(t.rw[0],t.rw[1])/5)*5,mis:1};
  MIS={t,p,route,step:-1,reward:p.offer.rw,phase:'pickup',target:glob(AL()?4.8:7.9,p.z),passed:0};
  shout(`📋 مهمة جديدة: ${t.pick} — ${t.goal}`,'good');updMis()}
function routeText(){const r=MIS.route[MIS.step];if(!r)return `${MIS.t.place} على اليمين قدامك`;return `${r.count===1?'التقاطع الجاي':'تاني تقاطع'}: لف ${r.side>0?'يمين ↱':'شمال ↰'}`}
function updMis(){let el=$('#mis');if(!el){el=document.createElement('div');el.id='mis';el.className='sign';document.body.appendChild(el)}
  if(!MIS||state==='menu'||state==='over'){el.hidden=true;return}el.hidden=false;
  const st=MIS.phase==='pickup'?`🙋 روح خد ${MIS.t.n} (قدامك على اليمين)`:MIS.phase==='route'?`🧭 ${routeText()}`:`📍 ${MIS.t.place} قدامك على اليمين`;
  el.innerHTML=`<b>📋 ${MIS.t.n}: ${MIS.t.goal}</b><span>${st}</span><em>${fmt(MIS.reward)} ج</em>`}
function missionOnTurn(side,name){if(!MIS||MIS.phase!=='route')return;const r=MIS.route[MIS.step];
  if(r&&r.side===side){MIS.step++;sFanfare&&0;shout('👍 صح كده','good')}else{MIS.route[MIS.step]={side:Math.random()<.5?1:-1,count:1};shout(`${MIS.t.n}: "لأ مش من هنا.. طب خلاص لف ${MIS.route[MIS.step].side>0?'يمين':'شمال'} في الجاي"`,'bad')}
  MIS.passed=0;if(MIS.step>=MIS.route.length)placeDest();updMis()}
function placeDest(){MIS.phase='dest';MIS.destZ=P.z-rnd(160,300);MIS.target=glob(8,MIS.destZ);
  const g=new THREE.Group();const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,5,8),new THREE.MeshStandardMaterial({color:0x555555}));pole.position.y=2.5;g.add(pole);
  const cone=new THREE.Mesh(new THREE.ConeGeometry(.6,1.2,16),new THREE.MeshStandardMaterial({color:0xd7263d,emissive:0xd7263d,emissiveIntensity:.8}));cone.rotation.x=Math.PI;cone.position.y=6.2;g.add(cone);
  const cvs=document.createElement('canvas');cvs.width=512;cvs.height=128;const x=cvs.getContext('2d');x.fillStyle='#1d4fa0';x.fillRect(0,0,512,128);x.fillStyle='#fff';x.font='bold 56px Cairo';x.textAlign='center';x.textBaseline='middle';x.fillText(MIS.t.place,256,66);
  const tx=new THREE.CanvasTexture(cvs);tx.colorSpace=THREE.SRGBColorSpace;const sg=new THREE.Mesh(new THREE.PlaneGeometry(4,1),new THREE.MeshBasicMaterial({map:tx}));sg.position.set(0,4.8,0);sg.rotation.y=Math.PI/2;g.add(sg);
  g.position.set(8.4,0,MIS.destZ);scene.add(g);MIS.marker=g;shout(`📍 ${MIS.t.place} بقت قدامك على اليمين`,'good')}
function updMission(dt){if(!P)return;misNext-=dt;if(!MIS&&misNext<0&&state==='drive'){misNext=rnd(25,50);newMission()}
  if(!MIS)return;if(MIS.marker)MIS.marker.children[1].position.y=6.2+Math.sin(T*3)*.3;
  if(MIS.phase==='pickup'){if(MIS.p.mode==='riding'){MIS.phase='route';MIS.step=0;shout(`${MIS.t.n}: "${MIS.t.goal}.. ${routeText()}"`,'good');updMis()}else if(MIS.p.mode!=='hail'&&MIS.p.mode!=='board'){MIS=null;updMis()}}
  if(MIS&&MIS.phase==='route'){const r=MIS.route[MIS.step],c=W.crosses.filter(c=>c.z<P.z-2).sort((a,b)=>b.z-a.z)[Math.max(0,(r?r.count:1)-1-MIS.passed)];MIS.nextCross=c?glob(0,c.z):null;
    for(const cc of W.crosses){if(!cc.mp&&P.lastZ0>cc.z-cc.half&&P.z<=cc.z-cc.half&&Math.abs(P.x)<8){cc.mp=1;MIS.passed++;if(r&&MIS.passed>=r.count){MIS.route[MIS.step]={side:r.side,count:1};MIS.passed=0;shout(`${MIS.t.n}: "فاتك! لف ${r.side>0?'يمين':'شمال'} في اللي جاي"`,'bad')}}}}
  if(MIS&&MIS.phase==='dest'&&Math.abs(P.z-MIS.destZ)<9&&(P.x>3.5||AL())&&Math.abs(P.v)<1.5&&state==='drive'){const p=MIS.p,rw=MIS.reward;P.money+=rw;P.stats.earned=(P.stats.earned||0)+rw;sCash();sFanfare();
    P.mesh.body.remove(p.g);scene.add(p.g);p.g.userData.pose='';const dp=carPt(P.W/2+.55,-.1);p.x=dp[0];p.z=dp[1];p.mode='alight';P.boarding=1;
    shout(`✅ ${MIS.t.n} وصلت ${MIS.t.place}: "تسلم يا أسطى" +${fmt(rw)} ج`,'good');scene.remove(MIS.marker);MIS=null;misNext=rnd(15,35);updMis()}
  if(Math.random()<dt*3)updMis()}
// ===== البنزينة: بنزين، مغسلة أوتوماتيك، حمام، ماركت =====
function stationMenu(s){const washC=Math.round(60*DF().price/5)*5;
  dialog('البنزينة','العامل: "أهلاً يا باشا.. تحب إيه؟"',[
    {t:'⛽ بنزين',sub:`التانك ${fmt(P.fuel)}/${fmt(P.car.tank)} لتر`,dis:P.fuel>=P.car.tank-1,f:()=>refuel(!!(P.fault&&P.fault.id==='fuel'))},
    {t:'🧽 مغسلة أوتوماتيك',sub:`العربية وسخة ${fmt((P.dirt||0)*100)}٪`,cost:washC,dis:washC>P.money,f:()=>{pay(washC);carWash()}},
    {t:'🚻 الحمام',sub:'دخول ٥ جنيه',cost:5,dis:P.money<5,f:()=>{pay(5);needAction('wc')}},
    {t:'🛒 الماركت',f:()=>foodMenu({kind:'shop',name:'ماركت البنزينة'})},
    {t:'ماشي، شكراً',quit:1,f:()=>{state='drive'}}])}
// المغسلة: فرش دوّارة ورغوة ومية، والعربية بتطلع نضيفة
function carWash(){state='auto2';P.v=0;const grp=new THREE.Group(),bm=new THREE.MeshStandardMaterial({color:0x2a7bd8,roughness:.9}),fr=new THREE.MeshStandardMaterial({color:0xd8dde2,metalness:.6,roughness:.4});
  const b1=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,2.2,14),bm),b2=b1.clone(),b3=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,P.W+.6,14),bm);b3.rotation.z=Math.PI/2;
  const arch=new THREE.Mesh(new THREE.BoxGeometry(P.W+1.6,.25,.4),fr);grp.add(b1,b2,b3,arch);for(const k of[-1,1]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.2,2.6,.3),fr);leg.position.set(k*(P.W/2+.7),1.3,0);grp.add(leg)}
  scene.add(grp);let t=0;const dur=5;shout('🧽 المغسلة شغالة.. خليك جوه العربية','good');
  WASH={grp,b1,b2,b3,arch,upd:dt=>{t+=dt;const k=t/dur,f=(k<.5?k*2:2-k*2)*P.L-P.L/2,c=Math.cos(P.h),s=Math.sin(P.h);
    const at=(r,ff,y,o)=>{o.position.set(P.x+r*c-ff*s,y,P.z-r*s-ff*c)};grp.rotation.y=P.h;at(0,f,0,grp);
    b1.position.set(-(P.W/2+.35),1.1,0);b2.position.set(P.W/2+.35,1.1,0);b3.position.set(0,(P.mesh.H||1.5)+.35,0);arch.position.set(0,2.6,0);b1.rotation.y+=dt*14;b2.rotation.y-=dt*14;b3.rotation.x+=dt*14;
    if(Math.random()<dt*25){const p=carPt(rnd(-P.W/2,P.W/2),f*-1);puff(p[0],rnd(.6,1.6),p[1],0xffffff,.35,.6)}if(Math.random()<dt*6)tone2(700+Math.random()*300,.1,.02);
    P.dirt=Math.max(0,(P.dirt||0)-dt/dur*1.2);applyDirt();
    if(t>=dur){scene.remove(grp);WASH=null;P.dirt=0;applyDirt();state='drive';shout('✨ العربية بقت بتلمع!','good')}}}}
let WASH=null;
function applyDirt(){const pm=P.mesh&&P.mesh.paintMat;if(!pm)return;if(!pm.userData.base)pm.userData.base=pm.color.clone();const d=clamp(P.dirt||0,0,1);pm.color.copy(pm.userData.base).lerp(new THREE.Color(0x6b5a44),d*.55);pm.roughness=.45+d*.45}
// ===== الأكل والشرب والحمام =====
const NEEDN={food:'🍽️',drink:'💧',wc:'🚻'};
function updNeeds(dt){if(!P||!P.need)return;const N=P.need;if(state==='menu'||state==='over'||state==='paused')return;
  N.food=Math.max(0,N.food-dt/480);N.drink=Math.max(0,N.drink-dt/330);N.wc=Math.max(0,N.wc-dt/420);
  P.dirt=Math.min(1,(P.dirt||0)+Math.abs(P.v)*dt/9000*(W.isHW(P.z)?1.6:1));if(Math.random()<dt*.5)applyDirt();
  const el=$('#needs');if(el&&Math.random()<dt*4)el.innerHTML=Object.keys(NEEDN).map(k=>`<span class="${N[k]<.2?'lo':''}">${NEEDN[k]}<i><em style="width:${N[k]*100|0}%"></em></i></span>`).join('');
  P.needT=(P.needT||0)-dt;if(P.needT<0){P.needT=25;if(N.drink<.2)shout('💧 السواق عطشان.. دوّر على كشك','bad');else if(N.food<.2)shout('🍽️ السواق جعان.. فيه عربية فول أو كشري قريب؟','bad');else if(N.wc<.2)shout('🚻 محتاج حمام ضروري.. أقرب بنزينة!','bad')}
  {const tv=$('#thirstV');if(tv){const on=N.drink<.12;if(tv._on!==on){tv._on=on;tv.style.opacity=on?1:0}}} // بدل البلور (كان بيهنّج الموبايل)if(N.wc<.12&&state==='drive')shake=Math.max(shake,.12);
  if(state==='drive'){for(const k of ['food','drink','wc'])if(N[k]<=0){N[k]=k==='wc'?1:.35;const msg={food:'أغمى عليك من الجوع 😵 — الناس فوقّوك وجابولك عيش وفول (٥٠ ج)',drink:'دُخت من العطش 🥵 — واحد إداك إزازة مية (٢٠ ج)',wc:'ماقدرتش تستحمل 😳 — اضطريت توقف وتجري على أقرب جامع'}[k];
      P.v=0;fade(msg,()=>{pay(k==='food'?50:k==='drink'?20:0);addClock&&addClock(20)},2200);break}}}
function addClock(min){try{(window as any).__v3addMin&&(window as any).__v3addMin(min)}catch(e){}}
// ساعة بعقرب بيلف بسرعة ٤ ثواني وبعدين شاشة سودا
function fastClock(text,done){let ov=$('#fclk');if(!ov){ov=document.createElement('div');ov.id='fclk';ov.innerHTML='<div class="fc"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#fffaf0" stroke="#25170c" stroke-width="5"/><g id="fcH"><line x1="50" y1="50" x2="50" y2="22" stroke="#25170c" stroke-width="5" stroke-linecap="round"/></g><g id="fcM"><line x1="50" y1="50" x2="50" y2="12" stroke="#d7263d" stroke-width="3" stroke-linecap="round"/></g><circle cx="50" cy="50" r="4" fill="#25170c"/></svg><p></p></div>';document.body.appendChild(ov)}
  ov.querySelector('p').textContent=text;ov.hidden=false;ov.style.background='rgba(0,0,0,.55)';const t0=performance.now();
  const step=()=>{const k=(performance.now()-t0)/4000;ov.querySelector('#fcM').setAttribute('transform',`rotate(${k*360*6} 50 50)`);ov.querySelector('#fcH').setAttribute('transform',`rotate(${k*180} 50 50)`);
    if(k<1)requestAnimationFrame(step);else{ov.style.background='#000';ov.querySelector('.fc').style.opacity=0;setTimeout(()=>{ov.hidden=true;ov.querySelector('.fc').style.opacity=1;done&&done()},900)}};step()}
function needAction(k){if(k==='wc'){state='auto2';fastClock('🚻 السواق في الحمام..',()=>{P.need.wc=1;addClock(15);state='drive';shout('آه.. ارتحت 😌','good')})}}
// الأكل: السواق بياكل/بيشرب جوه العربية ٤ ثواني
function eatAnim(text,eff){state='auto2';P.v=0;shout(text,'good');const sd=P.seat;if(sd){sd.userData.eat=1}let t=0;
  EAT={upd:dt=>{t+=dt;if(Math.random()<dt*1.5)tone2(300+Math.random()*200,.08,.02);if(t>=4){EAT=null;if(sd)sd.userData.eat=0;for(const k in eff)P.need[k]=clamp(P.need[k]+eff[k],0,1);state='drive';shout('الحمد لله 😋','good')}}}}
let EAT=null;
function foodMenu(f){const pr=x=>Math.round(x*DF().price/5)*5,items={kiosk:[['🥤 إزازة مية',10,{drink:.6,wc:-.15}],['🥤 كانز ساقع',15,{drink:.45,food:.05,wc:-.12}],['🍫 بسكوت وشيبسي',12,{food:.25}],['🚬 لبان',3,{}]],
  foul:[['🫘 ساندوتش فول',8,{food:.35}],['🧆 ساندوتش طعمية',8,{food:.35}],['🍽️ طبق فول بالزيت',20,{food:.6,drink:-.1}]],koshary:[['🍝 كشري صغير',25,{food:.55}],['🍝 كشري كبير',40,{food:.85,drink:-.15}],['🥤 مية',10,{drink:.6,wc:-.15}]],
  shop:[['🥤 مية كبيرة',15,{drink:.8,wc:-.2}],['🥪 سندوتش',30,{food:.5}],['🧃 عصير',15,{drink:.4,food:.1}]]}[f.kind]||[];
  dialog(f.name,'تحب تاخد إيه؟',[...items.map(([t,c,e])=>({t,cost:pr(c),dis:pr(c)>P.money,f:()=>{pay(pr(c));eatAnim(e.food>0?'😋 السواق بياكل..':'🥤 السواق بيشرب..',e)}})),{t:'ولا حاجة',quit:1,f:()=>{state='drive'}}])}
function foodAct(){if(!W.foods||P.x<(AL()?-9:4)||Math.abs(P.v)>3)return null;const f=W.foods.find(f=>Math.abs(f.z-P.z)<7);if(!f)return null;
  return {t:{kiosk:'🥤 اشتري من الكشك',foul:'🫘 كُل فول وطعمية',koshary:'🍝 كُل كشري',shop:'🛒 اشتري من '+f.name}[f.kind],f:()=>{P.v=0;foodMenu(f)}}}
// الراكب بيمشي لحد الباب اليمين ويركب ويقعد جنبك، وبينزل ويطلع على الرصيف
function updBoard(dt){if(!P)return;for(const p of PEDS){
  if(p.mode==='board'){const dp=carPt(P.W/2+.55,-.1);if(walkTo(p,dp[0],dp[1],dt,1.5)){oneShot('Car_Door_Open',.7);setTimeout(()=>oneShot('Car_Door_Close',.8),500);
      scene.remove(p.g);P.mesh.body.add(p.g);p.g.position.set(...P.seatPos);p.g.rotation.set(0,0,0);p.g.userData.pose='sitcart';p.mode='riding';p.x=99;P.boarding=0}
    else{setAnim(p.g,'walk',1.2);updPerson(p.g,dt,true);p.g.position.set(p.x,pedY(p.x),p.z)}}
  else if(p.mode==='riding'){p.g.visible=true;updPerson(p.g,dt,true)}
  else if(p.mode==='alight'){p.g.visible=true;if(walkTo(p,SWX(),p.z+.6,dt,1.4)){p.mode='walk';p.dir=1;p.side=1;P.boarding=0}else{setAnim(p.g,'walk',1.2);updPerson(p.g,dt,true);p.g.position.set(p.x,pedY(p.x),p.z)}}}}
// ===== مواقف الشارع المصري العشوائية =====
let evNext=600,EV=null;
function updEvents(dt){if(!P||state!=='drive')return;
  if(EV){EV.t+=dt;EV.upd&&EV.upd(dt);if(EV.t>EV.dur){EV.end&&EV.end();EV=null}return}
  if(P.dist<evNext)return;evNext=P.dist+rnd(500,900);const hw=W.isHW(P.z);
  const opts=['micro','wedding','checkpoint'];const k=pick(hw?['checkpoint','wedding']:opts);
  if(k==='micro'){const t=TR.find(t=>t.dir===1&&(t.type==='micro'||t.type==='ramses'||t.type==='suzuki')&&Math.abs(t.x-P.x)<1.6&&t.z<P.z-12&&t.z>P.z-60);
    if(t){const vm=t.vmax;t.vmax=0;EV={t:0,dur:6,end:()=>{t.vmax=vm}};shout('🚐 الميكروباص اللي قدامك وقف فجأة يحمّل ركاب! "عتبة عتبة عتبة!"','bad');farHorn(20)}}
  else if(k==='wedding'){const cars=TR.filter(t=>t.dir===1&&!t.cart&&t.type!=='moto'&&t.z<P.z-15&&t.z>P.z-140).slice(0,3);
    if(cars.length){const old=cars.map(t=>t.vmax);cars.forEach(t=>{t.vmax=4.2;t.wed=1});EV={t:0,dur:22,upd:dt=>{if(Math.random()<dt*3)farHorn(rnd(8,30))},end:()=>cars.forEach((t,i)=>{t.vmax=old[i];t.wed=0})};shout('💃 زفّة! عربيات الفرح ماشية بالراحة وكلاكسات من كل حتة.. استحمل','good')}}
  else if(k==='checkpoint'){const z=P.z-90;const cop=buildVehicle('police');cop.position.set(6.3,0,z);scene.add(cop);const cones=[];
    for(let i=0;i<6;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(.18,.55,10),new THREE.MeshStandardMaterial({color:0xff6a00,roughness:.5}));c.position.set(4.6-i*.4,.27,z+6+i*1.2);c.castShadow=true;scene.add(c);cones.push(c)}
    const off=makePerson('man',{top:'#e8e6df',bottom:'#1d1d22',hair:'#1d1712'});off.position.set(6.9,0,z+2);off.rotation.y=-Math.PI/2;scene.add(off);setAnim(off,'idle');
    let done=0;shout('🚓 كمين قدام بـ٩٠ متر.. هدّي السرعة','bad');
    EV={t:0,dur:40,off,cop,upd:dt=>{updPerson(off,dt);if(!done&&P.z<z+3){done=1;const kmh=P.v*3.6;if(kmh>30||P.noLicense){const fine=Math.round(300*DF().price/50)*50*(P.noLicense?2:1);pay(fine);shout(`أمين الشرطة: "رخصك يا أسطى.. وانت داخل على الكمين بـ${fmt(kmh)}!" — مخالفة ${fmt(fine)} ج`,'bad')}else shout('أمين الشرطة: "اتفضل يا باشا.. ربنا معاك"','good')}},
      end:()=>{scene.remove(cop);scene.remove(off);cones.forEach(c=>scene.remove(c))}}}}
// ===== التوصيلات: ناس بتشاور على الرصيف، توصّلهم وتاخد أجرة =====
const PLACES=['محطة مصر','العتبة','الجامعة','موقف عبود','المستشفى','السيدة زينب','الحسين','الكوربة','سوق الجمعة','مدينة نصر','رمسيس','الدقي'];
let hailNext=250;
function updMissions(dt){if(state!=='drive'||!P)return;const M=P.mission;
  if(!M&&!P.fault&&P.dist>hailNext&&!PEDS.some(p=>p.mode==='hail')){const p=PEDS.find(p=>(p.mode==='walk'||p.mode==='wait')&&p.z<P.z-50&&p.z>P.z-130&&!W.noPed(p.z));if(p){p.mode='hail';p.x=AL()?4.8:7.9;p.side=1;p.g.userData.pose='beg';hailNext=P.dist+rnd(380,700);
    const van=['micro','suzuki','pickup','ramses'].includes(P.car.type);p.cargo=van&&Math.random()<.5;shout(p.cargo?'📦 تاجر بيشاور لك على اليمين: عايز يشحن بضاعة!':'🙋 واحد بيشاور لك على اليمين: توصيلة!')}}
  for(const p of PEDS)if(p.mode==='hail'&&p.z>P.z+30){p.mode='walk';p.offer=null;p.g.userData.pose=''}}
function hailAct(){const p=PEDS.find(p=>p.mode==='hail'&&Math.abs(p.z-P.z)<9);if(!p||P.mission||P.x<(AL()?-9:4)||P.v>3.5)return null;
  if(!p.offer){const d=rnd(700,1700);p.offer={d,place:pick(PLACES),rw:Math.round((70+d*.17)*(p.cargo?1.6:1)*(S.diff==='hard'?.85:S.diff==='easy'?1.15:1)/5)*5}}const {d,place,rw}=p.offer;
  return {t:`${p.cargo?'📦 اشحن بضاعة على':'🙋 وصّل راكب على'} ${place} (${fmt(rw)} ج)`,f:()=>{P.v=0;p.mode='board';p.g.userData.pose='';P.boarding=1;
    if(p.offer&&p.offer.mis){p.offer=null;return}p.offer=null;P.mission={p,place,dest:P.z-d,reward:rw,crash0:P.stats.crashes,cargo:p.cargo};if(p.cargo)P.cargoW=.25;shout(p.cargo?`التاجر: "على ${place} يا ريّس.. براحة على الكراتين!"`:`الراكب: "على ${place} يا أسطى، ومن غير ما تلف بيا!"`,'good')}}}
function dropAct(){const M=P.mission;if(!M||Math.abs(P.z-M.dest)>14||P.x<(AL()?-9:4)||P.v>3.5)return null;
  return {t:M.cargo?'📦 نزّل البضاعة':'🙋 نزّل الراكب',f:()=>{P.v=0;const clean=P.stats.crashes===M.crash0,tip=clean?Math.round(M.reward*.3/5)*5:0;P.money+=M.reward+tip;P.stats.earned=(P.stats.earned||0)+M.reward+tip;P.stats.fares=(P.stats.fares||0)+1;sCash();
    const p=M.p;P.mission=null;P.cargoW=0;oneShot('Car_Door_Open',.7);P.mesh.body.remove(p.g);scene.add(p.g);p.g.userData.pose='';const dp=carPt(P.W/2+.55,-.1);p.x=dp[0];p.z=dp[1];p.mode='alight';P.boarding=1;setTimeout(()=>oneShot('Car_Door_Close',.8),600);
    shout(clean?`${M.cargo?'التاجر':'الراكب'}: "تسلم إيدك يا أسطى" — ${fmt(M.reward)} ج + بقشيش ${fmt(tip)} ج`:`${M.cargo?'التاجر':'الراكب'}: "إيه الخبطات دي؟!" — ${fmt(M.reward)} ج من غير بقشيش`,clean?'good':'bad');ach()}}}
// ===== الإنجازات وأحسن النتايج =====
const ACH: any[]=[['km1','أول كيلو','امشي ١ كم',s=>s.km>=1],['km5','نفَس طويل','امشي ٥ كم في رحلة',s=>s.km>=5],['km10','أسطى طريق','امشي ١٠ كم في رحلة',s=>s.km>=10],
  ['push5','ضهر حديد','زق العربية ٥ مرات في رحلة',s=>s.pushes>=5],['fare1','أول أجرة','وصّل أول راكب',s=>s.fares>=1],['fare5','سواق تاكسي','٥ توصيلات في رحلة',s=>s.fares>=5],
  ['rich','الفلوس بتجري','وصّل فلوسك لـ٨٠٠٠ جنيه',s=>s.money>=8000],['fix3','إيدك تتلف في حرير','صلّح ٣ أعطال في رحلة',s=>s.repairs>=3],
  ['radar3','ملاك الكوبري','عدّي ٣ رادارات من غير مخالفة',s=>s.radarOk>=3],['nocrash3','إيد خفيفة','امشي ٣ كم من غير ولا خبطة',s=>s.km>=3&&s.crashes===0],
  ['jail','سوابق','اتقبض عليك',s=>s.arrested],['cars','بتاع كله','العب بكل العربيات',s=>s.carsAll]];
function achGet(){try{return JSON.parse(localStorage.getItem('ta3bana_ach')||'{}')}catch(e){return {}}}
function ach(extra?){if(!P)return;const got=achGet(),seen=(()=>{try{return JSON.parse(localStorage.getItem('ta3bana_cars')||'[]')}catch(e){return []}})();
  const s={km:P.dist/1000,pushes:P.stats.pushes,fares:P.stats.fares||0,money:P.money,repairs:P.stats.repairs,radarOk:P.stats.radarOk||0,crashes:P.stats.crashes,arrested:extra==='jail',carsAll:seen.length>=CARS.length};
  for(const [id,n,d,f] of ACH)if(!got[id]&&f(s)){got[id]=1;try{localStorage.setItem('ta3bana_ach',JSON.stringify(got))}catch(e){}const bonus=id==='jail'?0:150;if(bonus&&state!=='over'){P.money+=bonus;sCash()}sFanfare();shout(`🏆 إنجاز جديد: ${n}${bonus?` (+${fmt(bonus)} ج)`:''}`,'good')}}
function achList(){const got=achGet(),top=getTop();
  return '<div class="achL">'+ACH.map(([id,n,d])=>`<div class="${got[id]?'on':''}"><b>${got[id]?'🏆':'🔒'} ${n}</b><small>${d}</small></div>`).join('')+'</div>'+
   (top.length?'<h3>أحسن رحلاتك</h3><ol class="topL">'+top.map(t=>`<li>${fmt2(t.km)} كم · ${t.car} · ${t.diff||'عادي'}</li>`).join('')+'</ol>':'')}
function getTop(){try{return JSON.parse(localStorage.getItem('ta3bana_top')||'[]')}catch(e){return []}}
function addTop(e){const t=getTop();t.push(e);t.sort((a,b)=>b.km-a.km);const r=t.slice(0,5);try{localStorage.setItem('ta3bana_top',JSON.stringify(r))}catch(x){}return r.indexOf(e)}
// صيانة وقائية: بتدفع دلوقتي عشان ماتقفش في نص الطريق بعدين
function maintMenu(s){P.v=0;const prev=state;const ks=SHOP_COMP[s.type];
  const btns=ks.map(k=>{const need=100-P.wear[k],c=Math.round(need*MAINT_COST[k]*P.car.parts*DF().price/10)*10;return {t:`${COMP[k]} — حالتها ${fmt(P.wear[k])}٪`,sub:need<8?'زي الفل':'هترجع ٩٥٪',cost:c,dis:need<8||c>P.money,f:()=>{pay(c);P.wear[k]=95;sCash();shout(`الأسطى: "${COMP[k]} بقت فابريكا يا باشا"`,'good');state='drive'}}});
  dialog(s.name,'الأسطى بص على العربية وقال: "تحب نكشف على إيه؟"',[...btns,{t:'لأ شكراً، ماشي',f:()=>{state='drive'}}])}
function exitBay(){if(R&&R.roadside){scene.remove(R.mech);R=null;$('#rep').hidden=true;P.h=0;state='drive';P.lastZ=P.lastZ0=P.z;if(!P.engine){starterSound(true);setTimeout(()=>P.engine=true,900)}return}const s=R.shop;R.phase='exit';R.t=0;R.p0=[P.x,P.z];R.p1=[5.3,s.z];R.p2=[5.3,s.z+3.5];R.dur=3.6;$('#rep').hidden=true;
  setAnim(R.mech,'idle');R.mech.rotation.y=yawTo(R.mech.position.x,R.mech.position.z,P.x,P.z)}
// مشهد التصليح: الأسطى يروح للمكان، يفتح الكبوت أو يرفع العربية، يشتغل خطوة خطوة
function playRepair(o,done){state='repair';R=R||{};Object.assign(R,{phase:'walk',t:0,o,done,step:0,skip:false});
  const L=P.L,W=P.W;let spot,look;
  if(o.mode==='wheel'){spot=carPt(W/2+.6,-L*.3);look=carPt(W/2,-L*.3)}
  else if(o.mode==='rear'){spot=carPt(0,L/2+.7);look=carPt(0,L/2)}
  else{spot=carPt(0,-L/2-.62);look=carPt(0,-L/2)}
  R.spot=spot;R.look=look;R.wheel=P.mesh.wheels.find(w=>w.name==='fr')||P.mesh.wheels[0];R.w0=R.wheel.position.clone();
  $('#rep').hidden=false;$('#repT').textContent=o.self?'بتصلّح بنفسك..':'الأسطى جاي..';$('#repBar').style.width='0%';$('#skip').hidden=false}
function updRepair(dt){R.t+=dt;const o=R.o;
  if(R.phase==='enter'||R.phase==='exit'){const k=ease(clamp(R.t/R.dur,0,1));const p=bez(R.p0,R.p1,R.p2,k),tg=bezT(R.p0,R.p1,R.p2,Math.max(.01,Math.min(.99,k)));
    const px=P.x,pz=P.z;P.x=p[0];P.z=p[1];P.h=R.phase==='enter'?Math.atan2(-tg[0],-tg[1]):Math.atan2(tg[0],tg[1]);P.v=Math.hypot(P.x-px,P.z-pz)/Math.max(dt,.001)*(R.phase==='exit'?-1:1);
    if(R.t>=R.dur){P.v=0;if(R.phase==='enter'){R.phase='wait';const m=R.mech;R.mwalk=true;driver.visible=true;const dp=carPt(-P.W/2-1.1,.2);driverPos(dp[0],dp[1]);driver.rotation.y=P.h+Math.PI/2;setAnim(driver,'idle');oneShot('Car_Door_Close',.7);shopMenu(R.shop)}else{scene.remove(R.mech);R=null;P.h=0;state='drive';P.lastZ=P.lastZ0=P.z;
      if(!P.engine){starterSound(true);setTimeout(()=>P.engine=true,900)}}}
    return}
  if(R.phase==='wait')return;
  if(R.phase==='pay'){updPay(dt);return}
  const w=o.worker,u=w.userData;
  if(R.phase==='walk'){u.pose='';const arrived=walkPerson(w,R.spot[0],R.spot[1],dt,1.5);if(arrived||R.skip){w.position.set(R.spot[0],0,R.spot[1]);w.rotation.y=yawTo(R.spot[0],R.spot[1],R.look[0],R.look[1]);R.phase='open';R.t=0;if(o.mode==='hood')oneShot('Car_Hood_Open',.8);else if(o.mode==='wheel')oneShot('Car_Parking_Brake',.7);$('#repT').textContent=o.self?'شغّال..':'الأسطى بيبص..'}}
  else if(R.phase==='open'){const k=clamp(R.t/.9,0,1);setAnim(w,'work');
    if(o.mode==='hood')setHood(P.mesh,1.15*ease(k));else if(o.mode==='wheel'){if(R.inBay){P.lift=1.25*ease(k);if(k<.05)tone2(220,.3,.04)}else P.jack=.16*k}
    if(k>=1){R.phase='step';R.t=0;R.step=0}}
  else if(R.phase==='step'){const n=o.steps.length,per=o.self?1.5:1.7,k=R.t/per;if(Math.random()<dt*2.6)(Math.random()<.3?sWrench:sClank2)();
    $('#repT').textContent=(o.self?'':'الأسطى: ')+o.steps[R.step];$('#repBar').style.width=((R.step+clamp(k,0,1))/n*100)+'%';
    if(Math.random()<dt*2.8)o.fx==='weld'?sWeld():sClank();
    if(!o.self&&Math.random()<dt*.18)shout('الأسطى: '+pick(L_MECH));
    if(o.fx==='spark'&&Math.random()<dt*6)spark(P.mesh,4);if(o.fx==='weld'&&Math.random()<dt*10)spark(P.mesh,8,true);if(o.fx==='steam'&&Math.random()<dt*8){const p=carPt(rnd(-.3,.3),-P.L/2+.6);puff(p[0],P.mesh.hoodY+.3,p[1],0xf2f2f2,.35,1.4)}
    if(o.mode==='wheel'){const ww=R.wheel,mid=R.step>=1&&R.step<n-1;const tx=R.w0.x+(mid?.7:0);ww.position.x+=(tx-ww.position.x)*Math.min(1,dt*4);ww.position.y=R.w0.y+(mid?.05:0)}
    if(R.t>=per){R.t=0;R.step++;if(R.step>=n||R.skip){R.phase='close';R.t=0;if(o.mode==='wheel')R.wheel.position.copy(R.w0)}}}
  else if(R.phase==='close'){const k=clamp(R.t/.7,0,1);if(o.mode==='hood')setHood(P.mesh,1.15*(1-ease(k)));else if(o.mode==='wheel'){P.jack=.16*(1-k);if(P.lift)P.lift=1.25*(1-ease(k))}setAnim(w,'idle');
    if(k>=1){if(o.mode==='hood')oneShot('Car_Hood_Close',.8);$('#repBar').style.width='100%';$('#skip').hidden=true;P.jack=0;R.phase=(R.inBay||R.roadside)?'wait':'none';const d=R.done;if(!R.inBay&&!R.roadside){R=null;$('#rep').hidden=true}d()}}}
function walkPerson(w,tx,tz,dt,sp){[tx,tz]=detour(w.position.x,w.position.z,tx,tz);const x=w.position.x,z=w.position.z,dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz);if(d<.12)return true;const s=Math.min(d,sp*dt);
  w.position.x+=dx/d*s;w.position.z+=dz/d*s;w.rotation.y=Math.atan2(-dx,-dz);setAnim(w,'walk');return false}
// لو الطريق للهدف بيعدّي جوه العربية، امشي لركن العربية الأول (تلف حواليها)
function detour(x,z,tx,tz){if(!P||!P.mesh||P.mesh.g.visible===false)return [tx,tz];const c=Math.cos(P.h),s=Math.sin(P.h),mg=.45,hw=P.W/2+mg,hl=P.L/2+mg;
  const loc=(X,Z)=>{const dx=X-P.x,dz=Z-P.z;return [dx*c-dz*s,-(dx*s+dz*c)]},wld=(r,f)=>[P.x+r*c-f*s,P.z-r*s-f*c];
  let [ar,af]=loc(x,z),[br,bf]=loc(tx,tz);
  let br2=br,bf2=bf;
  if(Math.abs(br)<hw-.05&&Math.abs(bf)<hl-.05){ // الهدف لازق في العربية (الكبوت/العجلة): روح لأقرب نقطة برّه الأول
    if(hw-Math.abs(br)<hl-Math.abs(bf))br2=Math.sign(br||-1)*hw;else bf2=Math.sign(bf||1)*hl;
    if(Math.hypot(ar-br2,af-bf2)<.4)return [tx,tz];[tx,tz]=wld(br2,bf2)}
  // نقطة البداية جوه؟ اطلع لأقرب جنب
  if(Math.abs(ar)<hw-.1&&Math.abs(af)<hl-.1){return hw-Math.abs(ar)<hl-Math.abs(af)?wld(Math.sign(ar||-1)*hw,af):wld(ar,Math.sign(af||1)*hl)}
  br=br2;bf=bf2;let hit=false;for(let i=1;i<10;i++){const t=i/10,r=ar+(br-ar)*t,f=af+(bf-af)*t;if(Math.abs(r)<hw-.05&&Math.abs(f)<hl-.05){hit=true;break}}
  if(!hit)return [tx,tz];
  const sr=Math.abs(ar)>=hw-.1?Math.sign(ar):Math.sign(br||ar||-1),sf=Math.abs(af)>=hl-.1?Math.sign(af):Math.sign(bf||af||1);
  // لو على نفس الجنب: امشي للركن ناحية الهدف، لو جنبين مختلفين: الركن المشترك
  let cr=sr*hw,cf=Math.sign(bf||1)*hl;if(Math.abs(ar)<hw-.1)cr=Math.sign(br||1)*hw,cf=sf*hl;
  return wld(cr,cf)}
function driverPos(x,z){driver.position.set(x,0,z);driver.userData.pose=''}

/* ---------- الزقة ---------- */
function startPush(mode?,shop?,fix?){state='push';P.v=0;P.stats.pushes++;
  P.push={mode,shop,fix,pv:0,helpers:[],next:rnd(.6,2),max:Math.random()<.12?0:ri(1,4),tries:0,from:P.z,leaveAt:110,called:0,t:0};
  oneShot('Car_Door_Open',.8);driver.visible=true;driver.userData.pose='push';$('#pushUI').hidden=false;$('#bClutch').hidden=true;$('#ctl').hidden=true;
  shout(mode==='start'?'زق لحد ما تسرع، وبعدين دخّل تانية!':'يلا.. زُق!')}
function pushTap(){if(state!=='push')return;const pu=P.push;pu.pv=Math.min(4.6,pu.pv+.34/P.car.weight);sThud()}
function newHelper(){let best=null,bd=45;
  for(const p of PEDS)if(p.mode==='walk'||p.mode==='wait'){const d=Math.abs(p.z-P.z)+Math.abs(p.x-P.x)*.5;if(d<bd){bd=d;best=p}}
  if(!best)return;best.mode='helper';best.slot=P.push.helpers.length;P.push.helpers.push(best);best.pushing=false;shout(pick(L_HELP))}
const SLOTS=[[-.42,0],[.42,0],[-1.05,-.9],[1.05,-.9]],SLOTYAW=[0,0,-.5,.5];
function slotPos(k){const s=SLOTS[k%4];return carPt(s[0],P.L/2+.62+s[1])}
function updPush(dt){const pu=P.push;pu.t+=dt;
  // التعب: كل واحد بيزق نَفَسه بيقل، وقوته بتقل، ولما يخلص بيقف يلقط نفسه ويمشي
  if(pu.ds===undefined)pu.ds=1;pu.ds=Math.max(0,pu.ds-dt*(.035+pu.pv*.012));
  let force=.28*clamp(pu.ds*1.4,.15,1);
  for(const h of pu.helpers){if(h.stam===undefined)h.stam=rnd(.75,1);if(h.pushing){h.stam-=dt*(.04+pu.pv*.014);force+=.5*clamp(h.stam*1.5,.2,1);h.g.userData.tired=clamp(1-h.stam*1.6,0,1);h.g.userData.pushRate=3+pu.pv*1.6*(h.stam>.3?1:.6);
      if(h.stam<=0){h.pushing=false;h.mode='rest';h.restT=rnd(2.5,4);h.g.userData.pose='tired';setAnim(h.g,'idle');shout(pick(['"نفسي اتقطع يا عم.. كفاية كده"','"تعبت والله، شد حيلك انت"','"ضهري راح.. سلام عليكم"']),'bad')}}}
  for(const h of pu.helpers.slice())if(h.mode==='rest'){h.restT-=dt;updPerson(h.g,dt);if(h.restT<0){h.g.userData.pose='';h.mode='leave';h.tx=8.6;pu.helpers.splice(pu.helpers.indexOf(h),1)}}
  driver.userData.tired=clamp(1-pu.ds*1.5,0,1);driver.userData.pushRate=3+pu.pv*1.4;
  if(pu.ds<.15&&!pu.saidTired){pu.saidTired=1;shout('انت كمان تعبت.. استنى حد ييجي يساعدك','bad')}
  if(pu.ds>.5)pu.saidTired=0;
  const pInfo=$('#pInfo');if(pInfo&&!pInfo.dataset.v4){pInfo.dataset.v4=1}
  const pushers=pu.helpers.filter(h=>h.pushing).length;
  pu.pv+=force*dt/P.car.weight;pu.pv-=(.45+pu.pv*.33)*dt;pu.pv=clamp(pu.pv,0,4.8);
  pu.next-=dt;if(pu.next<0&&pu.helpers.length<pu.max){pu.next=rnd(1.2,3.2);newHelper()}
  if(!pu.called&&pu.t>4&&pushers===0){pu.called=1;shout('يا جماعة حد يساعدني!')}
  const v=pu.pv;
  if(pu.mode==='curb'){const cx=AL()?1.6:6.25,dx=Math.max(0,Math.min(cx-P.x,v*.55*dt));P.x+=dx;P.z-=v*.8*dt;P.h=-.2*Math.min(1,v)*(P.x<(AL()?1.55:6.2)?1:0)}
  else{P.z-=v*dt;P.x+=clamp(6.25-P.x,-.4*dt,.4*dt);P.h*=.9}
  P.v=v;
  pu.helpers.forEach((h,k)=>{if(h.mode==='rest')return;const [sx,sz]=slotPos(k);
    if(!h.pushing){const dx=sx-h.x,dz=sz-h.z,d=Math.hypot(dx,dz);if(d<.35)h.pushing=true;else{const sp=Math.min(d,6.5*dt);h.x+=dx/d*sp;h.z+=dz/d*sp;h.g.rotation.y=Math.atan2(-dx,-dz);setAnim(h.g,'run');h.g.userData.pose=''}}
    if(h.pushing){h.x=sx;h.z=sz;h.g.rotation.y=P.h+SLOTYAW[k%4];setAnim(h.g,'walk',(.35+v*.2)*(h.stam>.3?1:.7));h.g.userData.pose='push'}});
  const dp=carPt(-P.W/2-.45,-.1);driver.position.set(dp[0],0,dp[1]);driver.rotation.y=P.h;setAnim(driver,'walk',.35+v*.2);driver.userData.pose='push';
  if(pu.mode==='shop'&&pu.from-P.z>pu.leaveAt){pu.leaveAt+=110;const hs=pu.helpers.filter(h=>h.pushing);
    if(hs.length&&Math.random()<.4){const h=hs[hs.length-1];pu.helpers.splice(pu.helpers.indexOf(h),1);h.mode='leave';h.tx=8.6;h.g.userData.pose='';shout('معلش يا باشا، ورايا مشوار')}}
  let info='';
  if(pu.mode==='curb'){info='زقها على جنب'+(pushers?` · بيزقوا معاك ${fmt(pushers)}`:'');if(P.x>=(AL()?1.55:6.2))endPush(()=>fixMenu())}
  else if(pu.mode==='shop'){const rem=Math.max(0,P.z-pu.shop.z-6);info=`باقي ${fmt(rem)} م لـ ${SHOP[pu.shop.type].n}`+(pushers?` · معاك ${fmt(pushers)}`:'');if(rem<=0)endPush(()=>arrive(pu.shop))}
  else{info=v>=2.4?'دلوقتي! دخّل تانية':'زق لحد ما العداد يعدّي الخط الأحمر';$('#bClutch').hidden=v<2.4;if(pu.t>40)endPush(()=>{P.fault.tried.add(pu.fix.t);shout('الناس تعبت.. الزقة مش نافعة','bad');fixMenu()})}
  $('#pInfo').textContent=info;$('#pMeter').style.width=(v/4.6*100)+'%'}
function clutch(){const pu=P.push;if(!pu||pu.mode!=='start'||pu.pv<2.4)return;pu.tries++;
  if(Math.random()<pu.fix.ok){P.v=pu.pv;endPush(()=>repaired(pu.fix))}
  else{starterSound(false);sCough();pu.pv*=.25;$('#bClutch').hidden=true;if(pu.tries>=3)endPush(()=>{P.fault.tried.add(pu.fix.t);shout('الزقة مش نافعة.. شوف حل تاني','bad');fixMenu()});else shout('شرّقت وطفت.. زق تاني!','bad')}}
function endPush(next){const pu=P.push;
  pu.helpers.forEach(h=>{h.mode='leave';h.tx=Math.random()<.7?8.6:-8.6;h.pushing=false;h.g.userData.pose=''});
  if(pu.helpers.length)shout(pick(['متشكر يا رجالة!','تسلم إيديكم يا جماعة','ربنا يخليكم']),'good');
  oneShot('Car_Door_Close',.8);driver.visible=false;driver.userData.pose='';$('#pushUI').hidden=true;P.push=null;P.h=0;if(state==='push')state='dialog';next()}

/* ---------- خبط الناس والبوليس ---------- */
let CROWD=[];
function gatherCrowd(v){CROWD=[];const c=PEDS.filter(p=>p!==v&&(p.mode==='walk'||p.mode==='wait')&&Math.abs(p.z-v.z)<40).sort((a,b)=>Math.abs(a.z-v.z)-Math.abs(b.z-v.z)).slice(0,5);
  c.forEach((p,i)=>{const a=i/c.length*Math.PI*2;p.mode='gather';p.tx=v.x+Math.cos(a)*1.5;p.tz=v.z+Math.sin(a)*1.5;p.lx=v.x;p.lz=v.z;CROWD.push(p)})}
function releaseCrowd(){CROWD.forEach(p=>{if(p.mode==='gather'){p.mode='leave';p.tx=p.x>0?8.6:-8.6}});CROWD=[]}
function hitPed(p){const kmh=P.v*3.6;sThud();sScreech();shake=.6;p.mode='down';personFall(p.g);p.x+=(p.x>P.x?1:-1)*.7;p.z-=P.v*.2;P.v*=.15;P.stats.hits++;
  gatherCrowd(p);state='dialog';shout(pick(['يا نهار إسود!! خبطت واحد','لااا.. الراجل وقع!']),'bad');
  if(kmh>=12)setTimeout(()=>callAmbulance(p),1500);
  if(kmh>=HIT_ARREST_KMH)return setTimeout(()=>arrest(`خبطت واحد وانت ماشي ${fmt(kmh)} كم/س`),1300);
  const comp=Math.round((1200+kmh*90)/50)*50;
  setTimeout(()=>dialog('خبطت واحد!',`كنت ماشي ${fmt(kmh)} كم/س. اللي اتخبط وقع واتعوّر والناس اتلمّت عليك. يا تدفع تعويض ومصاريف العلاج، يا تروح القسم.`,[
    {t:'ادفع التعويض وخلّصها ودّي',cost:comp,dis:comp>P.money,f:()=>{pay(comp);if(!AMB||AMB.p!==p){personGetUp(p.g);setTimeout(()=>{p.mode='limp';p.tx=p.x>0?8.6:-8.6},900)}releaseCrowd();shout('الحمد لله إنها جت على قد كده','good');state='drive'}},
    {t:'مش معايا',sub:'هيطلبولك البوليس',f:()=>arrest('مادفعتش التعويض')}]),1000)}
function arrest(why){state='arrest';P.v=0;P.arrestWhy=why;hornOff();
  const c=carInfo(buildVehicle('police'),true);scene.add(c.g);
  POLICE={g:c.g,x:5.15,z:P.z+70,v:14,L:c.L,W:c.W,phase:'drive',t:0,lights:c.lights||[]};
  sirenOn();shout('البوليس جاي!!','bad')}
function updPolice(dt){const Q=POLICE;Q.t+=dt;
  Q.lights.forEach((m,i)=>m.emissiveIntensity=(Math.floor(Q.t*5)+i)%2?2.5:.2);
  if(Q.phase==='drive'){const tz=P.z+P.L/2+Q.L/2+1.6,tx=Math.min(6.1,P.x);Q.x+=(tx-Q.x)*Math.min(1,dt*1.5);const gap=Q.z-tz;Q.v=clamp(gap*1.2,0,14);Q.z-=Q.v*dt;
    if(gap<.2){Q.phase='out';Q.t=0;const o=makePerson('man',{top:'#1e2030',bottom:'#1e2030',hair:'#1d1712'});const p=[Q.x-Q.W/2-.5,Q.z];o.position.set(p[0],0,p[1]);scene.add(o);Q.off=o;
      driver.visible=true;const dp=carPt(-P.W/2-.6,-.2);driverPos(dp[0],dp[1]);driver.rotation.y=Math.PI;setAnim(driver,'idle')}}
  else if(Q.phase==='out'){const dp=carPt(-P.W/2-.6,.6);if(walkPerson(Q.off,dp[0],dp[1],dt,1.4)){setAnim(Q.off,'idle');Q.off.rotation.y=yawTo(dp[0],dp[1],driver.position.x,driver.position.z);Q.phase='talk';Q.t=0;shout('أمين الشرطة: "رخصك يا أسطى.. واتفضل معانا على القسم"','bad')}}
  else if(Q.phase==='talk'&&Q.t>3){Q.phase='done';const fine=Math.round(2000*DF().price/50)*50;
    fade(`اتعملك محضر وسحبوا رخصتك 🚫.. ومخالفة ${fmt(fine)} جنيه`,()=>{pay(fine);P.noLicense=1;P.stats.licLost=(P.stats.licLost||0)+1;ach('jail');clearPolice();driver.visible=false;driver.userData.pose='';state='drive';P.v=0;updLic();
      shout('🚫 الرخصة مسحوبة.. أي كمين أو رادار هيبقى غرامته الضعف. رجّعها من قايمة الإيقاف','bad')},2600)}
  Q.g.position.set(Q.x,0,Q.z);if(Q.off)updPerson(Q.off,dt)}
function clearPolice(){if(!POLICE)return;scene.remove(POLICE.g);if(POLICE.off)scene.remove(POLICE.off);POLICE=null;sirenOff()}

/* ---------- السواقة ---------- */
function drive(dt){const c=P.car,f=P.fault&&P.fault.def,ctl=state==='drive';
  let top=c.top*(.78+.22*hp('engine'));if(f&&f.drive==='slow')top=Math.min(top,5.2);const z0w=P.z;
  const gas=ctl&&P.engine&&K.gas&&P.fuel>0&&!P.boarding;
  if(P.v>=0){
    if(gas)P.v+=c.acc*(.72+.28*hp('engine'))*(1-(P.cargoW||0))*dt*Math.max(.08,1-P.v/top);else P.v-=(P.engine?.55+P.v*.045:1.6+P.v*.07)*dt;
    if(P.v>top)P.v-=4*dt;
    if(ctl&&K.brake){P.v-=(f&&f.weakBrake?2.6:11*(.45+.55*hp('brake')))*dt;if(P.v>9&&!P.screech){P.screech=1;sScreech()}}else P.screech=0;
    if(state==='dialog')P.v-=6*dt;
    P.v=Math.max(0,P.v);
    // الرجوع لورا: لما العربية تقف وانت لسه دايس فرامل.. بترجع
    if(ctl&&K.brake&&P.engine&&P.v<.05){P.revHold=(P.revHold||0)+dt;if(P.revHold>.45){P.v=-.02;if(!P.revSaid){P.revSaid=1;shout('🔙 رجوع لورا.. سيب الفرامل عشان تقف، ودوس بنزين عشان تمشي لقدام')}}}else if(!K.brake)P.revHold=0}
  else{if(ctl&&K.brake&&P.engine)P.v=Math.max(-4.5,P.v-3*dt);else if(gas)P.v=Math.min(0,P.v+9*dt);else P.v=Math.min(0,P.v+2*dt);if(state==='dialog')P.v=Math.min(0,P.v+6*dt);
    if(P.v<-1&&Math.random()<dt*2.2)tone2(1900,.12,.04)}P.thr+=((gas?1:0)-P.thr)*Math.min(1,dt*6);
  const st=ctl||state==='stalled'?clamp(steerAnalog()+(K.right?1:0)-(K.left?1:0),-1,1):0;P.steer=st;
  // دركسيون حقيقي: العربية بتلف طول ما انت لافف (تقدر تعمل يوتيرن)، ولو سبت الدركسيون بتتعدل لوحدها مع الشارع
  const yaw=-st*P.v/(2.6+P.v*P.v*.15)*(1+.35*clamp(1-P.v/5,0,1))+(f&&f.id==='tire'&&P.v>1?-.05:0);P.h+=yaw*dt;
  if(P.h>Math.PI)P.h-=2*Math.PI;if(P.h<-Math.PI)P.h+=2*Math.PI;
  if(Math.abs(st)<.05&&P.v>.5){const tgt=Math.cos(P.h)>=0?0:(P.h>0?Math.PI:-Math.PI),d=tgt-P.h;if(Math.abs(d)<.55)P.h+=d*Math.min(1,dt*1.6)}
  const px0=P.x,pz0=P.z;P.x-=Math.sin(P.h)*P.v*dt;P.z-=Math.cos(P.h)*P.v*dt;updWear(dt,Math.hypot(P.x-px0,P.z-pz0));{const ch=Math.cos(P.h);if(ch<-.5)W.back=true;else if(ch>.5)W.back=false}
  const zone=shopZone();
  if(zone){const lim=zone.xmax;if(P.x>lim){P.x=lim;P.v*=Math.pow(.6,dt)}if(P.x>10.4){P.z=clamp(P.z,zone.z0,zone.z1)}}
  P.side=P.side||1;
  if(Math.abs(P.x)>1.35&&!AL()){const ns=Math.sign(P.x);if(ns!==P.side){P.side=ns;if(ns<0)shout('↩ عملت يوتيرن.. انت دلوقتي راجع في الناحية التانية','good');else shout('رجعت لاتجاهك الأصلي 👍','good')}}
  const ds=Math.hypot(P.x-px0,P.z-pz0);P.lastZ=P.z;P.dist+=ds;
  if(P.engine){P.fuel=Math.max(0,P.fuel-c.cons*ds/1000);
    const r=P.v/c.top;const cw=hp('cool');let dT=(r>.68?(r-.6)*13*c.heat*(1+Math.max(0,.6-cw)*2.2):(cw<.25&&P.engine?1.2:-5))*dt;if(f&&f.heat)dT+=7*dt;P.temp=clamp(P.temp+dT,25,100)}
  else P.temp=Math.max(25,P.temp-3*dt);
  for(const b of W.bumps)if(P.lastZ0!==P.z&&(P.lastZ0-b.z)*(P.z-b.z)<=0&&P.x>.5){if(P.v>7){sBoing();P.bv=3.2*(1.6-hp('susp')*.6);P.pitchV=(P.pitchV||0)+1.6;wear('susp',P.v*.7);shake=.5;sBump();shout(pick(['مطب من غير يافطة!!','آه يا ضهري!','المطب ده مين اللي عامله؟!']),'bad');P.v*=.6;
      if(!P.fault&&state==='drive'&&Math.random()<(P.v-4)*.025)setTimeout(()=>state==='drive'&&!P.fault&&triggerFault(pick(['exhaust','shocks','fender','cv','tire'])),600)}else{P.bv=1.2;sBump()}}
  for(const r of W.radars)if(!r.done&&P.lastZ0>r.z&&P.z<=r.z){r.done=1;const kmh=Math.abs(P.v)*3.6;if(kmh>60){const fine=(kmh>70?600:300)*(P.noLicense?2:1);pay(fine);const f=$('#flash');f.style.transition='none';f.style.opacity=.9;requestAnimationFrame(()=>{f.style.transition='opacity .6s';f.style.opacity=0});oneShot('Car_Parking_Brake',.4,2);shout(`📸 الرادار صوّرك ${fmt(kmh)} كم/س على كوبري الـ٦٠.. مخالفة ${fmt(fine)} جنيه`,'bad')}else{P.stats.radarOk=(P.stats.radarOk||0)+1;shout('عدّيت الرادار بالراحة 👌','good')}}
  for(const h of W.holes)if(P.lastZ0!==P.z&&(P.lastZ0-h.z)*(P.z-h.z)<=0&&Math.abs(P.x-h.x)<1.1){P.bv=P.v>6?2.4:.8;wear('tire',P.v*.5);wear('susp',P.v*.35);P.rollV=(P.rollV||0)+(h.x>P.x?-1:1)*(P.v>6?1.4:.5);if(P.v>6){sBump();shake=.3;shout('حفرة!! الكاوتش صرّخ','bad');if(!P.fault&&state==='drive'&&Math.random()<.18)setTimeout(()=>state==='drive'&&!P.fault&&triggerFault('tire'),500)}}
  P.lastZ0=P.z;
  P.crashCd-=dt;collide(dt);
  // خبط المشاة
  if(state==='drive'||state==='stalled')for(const p of PEDS){if(p.mode==='down'||p.mode==='helper'||p.mode==='busy')continue;
    // على الرصيف وانت داخل محل بالراحة: الناس بتوسّع لك بدل ما تتخبط
    if(!AL()&&P.x>6.8&&P.v<4&&Math.abs(p.z-P.z)<P.L/2+3.5&&Math.abs(p.x-P.x)<P.W/2+1.4&&(p.mode==='walk'||p.mode==='wait'||p.mode==='hail')){p.mode='flee';p.tx=p.x>P.x?Math.min(10.2,P.x+P.W/2+1.2):Math.max(7.5,P.x-P.W/2-1.2);if(p.tx<=7.5)p.tx=10.2;if(Math.random()<.3)shout(pick(['وسّع وسّع.. العربية داخلة','براحة يا أسطى!']));continue}
    if(Math.abs(p.x-P.x)<P.W/2+.28&&Math.abs(p.z-P.z)<P.L/2+.3){if(P.v>1.3){hitPed(p);break}else p.x+=p.x>P.x?.06:-.06}}
  if(state==='drive'&&!P.fault){
    if(P.engine&&P.fuel<=0)triggerFault('fuel');
    else if(P.temp>=100)triggerFault('overheat');
    else if(P.recur&&P.dist>=P.recur.at)triggerFault(P.recur.id,P.recur.msg);
    else if(P.dist>=P.nextFault){let r=Math.random()*Object.keys(FAULTS).reduce((a,k)=>a+faultWeight(k,FAULTS[k].w),0),id='tire';for(const k in FAULTS){if((r-=faultWeight(k,FAULTS[k].w))<0){id=k;break}}P.nextFault=nextGap();triggerFault(id)}}
  if(state==='stalled'&&P.v<.15){state='dialog';P.v=0;afterStop()}
  if(state==='drive'&&P.target&&P.z<P.target.z-14){const n=findShop(P.target.type);P.hinted=0;P.target=n||null}}
function updRpm(dt){const c=P.car;let tgt=0;
  if(P.engine){if(P.v<-.05)tgt=c.idle+(-P.v)*420;else if(P.v<.4)tgt=c.idle+P.thr*1900;
    else{let g=1;while(g<4&&P.v>GEARS[g])g++;P.gear=g;const lo=GEARS[g-1],hi=g===4?c.top:GEARS[g];tgt=1300+clamp((P.v-lo)/(hi-lo),0,1)*(c.redline-1800)+P.thr*300}}
  const rate=tgt<P.rpm-600?12:4;P.rpm+=(tgt-P.rpm)*Math.min(1,dt*rate)}

/* ---------- الكاميرا والمؤثرات ---------- */
const cp=new THREE.Vector3(),lk=new THREE.Vector3(),lkS=new THREE.Vector3(0,1,-10);
function camUpd(dt){const port=innerWidth<innerHeight,back=port?9:7.4,up=port?4.2:3.2;let k=4.5;inside=false;
  if(state==='menu'){const a=T*.22;cp.set(P.x+Math.sin(a)*7.5-1.5,2.4,P.z+Math.cos(a)*7.5);lk.set(P.x,.9,P.z);k=1.5}
  else if(state==='arrest'&&POLICE){cp.set(P.x-7,3.2,P.z+9);lk.set(P.x,1,P.z+3)}
  else if(R&&R.inBay&&R.shop){const s=R.shop,b=s.bay;
    if(R.phase==='enter'||R.phase==='exit'||R.phase==='wait'&&!R.o){cp.set(3.2,3.4,s.z+8.5);lk.set(b.x-1,1,s.z)}
    else if(R.o&&R.o.mode==='hood'){cp.set(b.x+3.4,2.5,s.z+b.bw/2-.5);lk.set(b.x+1.5,.9,s.z)}
    else{cp.set(5,2.6,s.z+6);lk.set(b.x,.8,s.z)}k=3}
  else if(state==='repair'&&R&&R.o){const p=R.o.mode==='rear'?carPt(-2.5,P.L/2+3):R.o.mode==='wheel'?carPt(3.8,-P.L*.3+2.5):carPt(-2.2,-P.L/2-3.4);cp.set(p[0],2.3,p[1]);lk.set(R.look[0],.8,R.look[1]);k=3}
  else if(state==='push'||P.push||state==='dialog'&&P.v<.5&&P.x<9){cp.set(P.x-(port?5.6:4.6),port?5:2.6,P.z+(port?10:5.2));lk.set(P.x-.6,.9,P.z-1.2)}
  else if(S.cam==='in'){inside=true}
  else if(S.cam==='far'){const s=Math.sin(P.h),c=Math.cos(P.h);cp.set(P.x+s*back*1.7,up*2.3,P.z+c*back*1.7);lk.set(P.x-s*6,.6,P.z-c*6)}
  else if(S.cam==='cine'){const s=Math.sin(P.h),c=Math.cos(P.h),sw=Math.sin(T*.15)*.8;cp.set(P.x+s*4.2+c*(2.6+sw),.75,P.z+c*4.2-s*(2.6+sw));lk.set(P.x-s*3,.9,P.z-c*3);k=2.5}
  else{const s=Math.sin(P.h),c=Math.cos(P.h),dyn=Math.min(1.6,Math.max(0,P.v)*.06);cp.set(P.x+s*(back+dyn),up+dyn*.2,P.z+c*(back+dyn));lk.set(P.x-s*9,1.1,P.z-c*9)}
  const ck=P.mesh.cockpit;if(ck)ck.visible=inside;if(P.mesh.glassMat)P.mesh.glassMat.opacity=inside?.12:.86;
  if(inside){// كاميرا جوّه العربية: من عين السواق
    const e=P.mesh.body.localToWorld(P.mesh.eye.clone());cam.position.copy(e);const s=Math.sin(P.h),c=Math.cos(P.h),look=P.steer*.18;
    lk.set(e.x-Math.sin(P.h+look)*10,e.y-.15,e.z-Math.cos(P.h+look)*10);lkS.copy(lk);cam.near=.05;
    if(shake>0){shake=Math.max(0,shake-dt*1.6);cam.position.y+=rnd(-1,1)*shake*.06}
    cam.lookAt(lkS);
    // الدركسيون والعدادات والمسبحة
    if(P.mesh.cwheel)P.mesh.cwheel.rotation.z=-P.steer*2.2;
    if(P.mesh.needles){P.mesh.needles[0].rotation.z=-(Math.PI*.75+clamp(P.v*3.6/160,0,1)*Math.PI*1.5)-Math.PI/2;P.mesh.needles[1].rotation.z=-(Math.PI*.75+clamp(P.rpm/6000,0,1)*Math.PI*1.5)-Math.PI/2;const ga=f=>-(Math.PI*.75+clamp(f,0,1)*Math.PI*1.5)-Math.PI/2;if(P.mesh.needles[2])P.mesh.needles[2].rotation.z=ga(P.fuel/P.car.tank);if(P.mesh.needles[3])P.mesh.needles[3].rotation.z=ga((P.temp-25)/75);if(P.mesh.warn){P.mesh.warn[0].visible=!P.engine||P.temp>85||hp('engine')<.3||hp('cool')<.3;P.mesh.warn[1].visible=!P.engine||hp('batt')<.3||hp('brake')<.3}}
    if(P.mesh.beads){P.mesh.beads.rotation.z=Math.sin(T*2.3)*.06+P.steer*.25;P.mesh.beads.rotation.x=-clamp(P.thr-.3,-1,1)*.15+P.bounce*1.5}
    return}
  cam.near=.1;
  const a=1-Math.exp(-dt*k);cam.position.lerp(cp,a);lkS.lerp(lk,a);
  if(shake>0){shake=Math.max(0,shake-dt*1.6);cam.position.x+=rnd(-1,1)*shake*.25;cam.position.y+=rnd(-1,1)*shake*.25}
  cam.lookAt(lkS)}
const ICO=new THREE.IcosahedronGeometry(1,1),UB=new THREE.BoxGeometry(1,1,1),EMC={},EM=c=>EMC[c]||(EMC[c]=new THREE.MeshBasicMaterial({color:c}));
const SMOKE=[];for(let k=0;k<26;k++){const m=new THREE.Mesh(ICO,new THREE.MeshLambertMaterial({color:0x777777,transparent:true,opacity:0,depthWrite:false}));m.visible=false;scene.add(m);SMOKE.push({m,life:0})}
const SPARKS=[];for(let k=0;k<40;k++){const m=new THREE.Mesh(UB,EM(0xffd24a));m.scale.setScalar(.03);m.visible=false;scene.add(m);SPARKS.push({m,life:0,v:new THREE.Vector3()})}
let smokeT=0;
function puff(x,y,z,col,sz,vy){const s=SMOKE.find(s=>s.life<=0);if(!s)return;s.life=1;s.vy=vy;s.sz=sz;s.m.material.color.setHex(col);s.m.position.set(x,y,z);s.m.visible=true}
function spark(car?,n?,weld?){const p=weld?carPt(rnd(-.3,.3),P.L/2-.2):carPt(rnd(-.4,.4),-P.L/2+.5);const y=weld?.25:(car.hoodY||.8)+.15;
  for(let i=0;i<n;i++){const s=SPARKS.find(s=>s.life<=0);if(!s)return;s.life=rnd(.3,.7);s.m.position.set(p[0],y,p[1]);s.v.set(rnd(-1.5,1.5),rnd(1,3),rnd(-1.5,1.5));s.m.visible=true;s.m.material=EM(weld?0xbfe0ff:0xffd24a)}}
// الخبطة بتسيب أثر: بنزق رؤوس جسم العربية لجوه حوالين مكان الخبطة
const _dv=new THREE.Vector3();
function dent(wx,wz,depth){const body=P.mesh.body;body.updateMatrixWorld(true);const lp=body.worldToLocal(_dv.set(wx,.75,wz)).clone();
  const list=body.children.filter(o=>o.isMesh);if(P.mesh.hood)P.mesh.hood.traverse((o: any) =>{if(o.isMesh)list.push(o)});
  list.forEach(o=>{if(!o.geometry||o.material===P.mesh.glassMat)return;const g=o.geometry,p=g.attributes.position;if(!p||p.count>60000)return;o.updateMatrixWorld(true);
    const inv=new THREE.Matrix4().copy(o.matrixWorld).invert(),bw=new THREE.Matrix4().copy(body.matrixWorld);const loc=lp.clone().applyMatrix4(bw).applyMatrix4(inv);
    const c=new THREE.Vector3(loc.x,loc.y,loc.z),dir=new THREE.Vector3(-loc.x,0,-loc.z).normalize();let ch=0;
    for(let i=0;i<p.count;i++){_dv.fromBufferAttribute(p,i);const d=_dv.distanceTo(c);if(d<.75){const k=depth*(1-d/.75)**2*(.7+Math.random()*.6);_dv.addScaledVector(dir,k);_dv.y-=k*.3;p.setXYZ(i,_dv.x,_dv.y,_dv.z);ch=1}}
    if(ch){p.needsUpdate=true;g.computeVertexNormals()}})}
function burstAt(x,y,z,n){for(let i=0;i<n;i++){const s=SPARKS.find(s=>s.life<=0);if(!s)return;s.life=rnd(.25,.6);s.m.position.set(x,y,z);s.v.set(rnd(-3,3),rnd(1,4),rnd(-3,3));s.m.visible=true;s.m.material=EM(0xffc040)}}
function updFx(dt){smokeT-=dt;const f=P.fault&&P.fault.def;
  // دخان الفرامل الجامدة وتراب من الكاوتش
  if(state==='drive'&&K.brake&&P.v>8&&Math.random()<dt*14){for(const sx of [-1,1]){const b=carPt(sx*P.W*.4,P.L*.3);puff(b[0],.15,b[1],0xd8d4cc,.28,.35)}}
  if(state==='drive'&&Math.abs(P.x)>6.6&&P.v>4&&Math.random()<dt*10){const b=carPt(rnd(-.5,.5),P.L*.4);puff(b[0],.12,b[1],0xb8a080,.35,.3)}
  if(smokeT<0&&state!=='menu'){smokeT=.09;
    const front=carPt(rnd(-.3,.3),-P.L/2+.5),back=carPt(P.W*.3,P.L/2+.2);
    if(P.temp>86||(f&&(f.heat||P.fault.id==='overheat')))puff(front[0],(P.mesh.hoodY||.9)+.2,front[1],0xf2f2f2,.35,1.6);
    else if(f&&f.stop&&!P.engine&&Math.random()<.35)puff(front[0],(P.mesh.hoodY||.9)+.1,front[1],0x555555,.3,.9);
    if(P.engine&&(P.thr>.3&&state==='drive'||f&&P.fault.id==='exhaust')&&Math.random()<.6)puff(back[0],.3,back[1],f&&P.fault.id==='exhaust'?0x2a2a2a:hp('engine')<.35?0x5a6a8a:0x6a6a66,hp('engine')<.35?.32:.22,.5)}
  for(const s of SMOKE)if(s.life>0){s.life-=dt*.9;s.m.position.y+=s.vy*dt;s.m.position.z+=.3*dt;const k=s.sz*(1.6-s.life);s.m.scale.set(k,k,k);s.m.material.opacity=Math.max(0,s.life*.55);if(s.life<=0)s.m.visible=false}
  for(const s of SPARKS)if(s.life>0){s.life-=dt;s.v.y-=9*dt;s.m.position.addScaledVector(s.v,dt);if(s.life<=0)s.m.visible=false}}

/* ---------- العدادات ---------- */
let hudT=0,lastAct='';
function hud(){
  $('#hMoney').textContent=fmt(Math.max(0,P.money));$('#hKm').textContent=fmt2(P.dist/1000);
  const fu=P.fuel/P.car.tank,fe=$('#hFuel');fe.style.width=(fu*100)+'%';fe.classList.toggle('lo',fu<.15);
  const te=$('#hTemp'),tp=(P.temp-25)/75;te.style.width=(tp*100)+'%';te.classList.toggle('lo',tp>.75);
  if(P.mesh.tailMat)P.mesh.tailMat.emissiveIntensity=K.brake&&state==='drive'?3.2:.5;$('#hSpd').textContent=fmt(Math.abs(P.v)*3.6);$('#hGear').textContent=P.engine?(P.v<-.05?'R رجوع':P.v<.4?'N':'سرعة '+fmt(P.gear)):'طافية';$('#hRpm').style.width=clamp(P.rpm/P.car.redline,0,1)*100+'%';
  const tg=$('#tgt');if(P.target&&state==='drive'){tg.hidden=false;tg.textContent=`رايح ${SHOP[P.target.type].n} · ${fmt(Math.max(0,P.z-P.target.z))} م`}else if(P.mission&&state==='drive'){tg.hidden=false;tg.textContent=`${P.mission.cargo?'📦':'🙋'} ${P.mission.place} · ${fmt(Math.max(0,P.z-P.mission.dest))} م · ${fmt(P.mission.reward)} ج`}else tg.hidden=true;
  let a=null;
  if(state==='drive'){
    const da=dropAct()||hailAct()||foodAct()||(lightBeg&&lightBeg.mode==='in'&&lightBeg.said&&!lightBeg.paid?{t:'🪙 ادّيله ٥ جنيه',f:()=>{lightBeg.paid=1;pay(5);shout('الشحات: "ربنا يفتحها في وشك يا بيه!"','good');lightBeg.mode='out';setTimeout(()=>{if(lightBeg)lightBeg.paid=0},4000)}}:null);if(da)a=da;
    else if(P.target&&Math.abs(P.z-P.target.z)<14&&!P.hinted){P.hinted=1;shout(`🔧 ${SHOP[P.target.type].n} على اليمين.. لف وادخل بالعربية جوه`,'good')}
  }
  const ab=$('#act');if(a){if(lastAct!==a.t){ab.textContent=a.t;lastAct=a.t}ab.onclick=()=>{ab.hidden=true;a.f()};ab.hidden=false}else{ab.hidden=true;lastAct=''}
  $('#ctl').hidden=!(state==='drive'||state==='stalled')}

/* ---------- الحلقة ---------- */
let last=performance.now();
// اللوب محمي: لو فريم واحد حصل فيه خطأ، اللعبة تكمّل بدل ما تقف خالص
let loopErrors=0;
function loop(now){requestAnimationFrame(loop);try{frame(now)}catch(e){if(loopErrors++<5)console.error(e)}}
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;
  if(state==='paused'){renderFrame();return}
  T+=dt;adaptRes(dt);
  if(P){
    if(state==='drive'||state==='stalled'||state==='dialog'&&!(R&&R.inBay))drive(dt);
    else if(state==='auto')updAuto(dt);
    else if(state==='push')updPush(dt);
    else if(state==='repair'&&R)updRepair(dt);
    if(POLICE)updPolice(dt);
    ensureSegments();updTraffic(dt);updPeds(dt);updBeggars(dt);updCurve(dt);updFx(dt);updMissions(dt);updLights(dt);updEvents(dt);keepPeopleOut();updAmb(dt);updNeeds(dt);updCity(dt);updKids(dt);updMission(dt);if(Math.random()<dt*8)drawRMap();if(WASH)WASH.upd(dt);if(EAT)EAT.upd(dt);{const tn=W.inTunnel&&W.inTunnel(P.z),d=$('#tunDim');if(d)d.style.opacity=tn?.42:0}checkDriveIn();if(P.seat){P.seat.visible=!inside&&!driver.visible&&state!=='over';if(P.seat.visible)updPerson(P.seat,dt)}updBoard(dt);if(Math.random()<dt*2)setCrowd(state==='menu'?.4:Math.min(1,PEDS.filter(p=>p.g.visible&&Math.abs(p.z-P.z)<25).length/4));if((T*2|0)!==((T-dt)*2|0))ach();updRpm(dt);
    if(driver.visible)updPerson(driver,dt);if(R&&R.mech)updPerson(R.mech,dt);
    P.bv-=P.bounce*60*dt+P.bv*6*dt;P.bounce=clamp(P.bounce+P.bv*dt,-.12,.25);
    // تعليق: ميل لقدام/لورا مع التسارع والفرامل، وميل للجنب في اللفّة (زنبرك + مخمّد)
    {const acc=(P.v-(P.pvPrev??P.v))/Math.max(dt,1e-3);P.pvPrev=P.v;const dh=(P.h-(P.hPrev??P.h))/Math.max(dt,1e-3);P.hPrev=P.h;
     const soft=1+(P.car.weight-1)*.5+(P.fault&&P.fault.id==='shocks'?1.2:0)+(1-hp('susp'))*.9;
     const tp=clamp(acc*.011*soft,-.07,.05),tr=clamp(-dh*P.v*.05*soft,-.06,.06);
     P.pitchV=(P.pitchV||0)+((tp-(P.pitch||0))*70-(P.pitchV||0)*7)*dt;P.pitch=(P.pitch||0)+P.pitchV*dt;
     P.rollV=(P.rollV||0)+((tr-(P.roll||0))*60-(P.rollV||0)*6.5)*dt;P.roll=(P.roll||0)+P.rollV*dt}
    const m=P.mesh;{const ax=Math.abs(P.x),ty=AL()?0:ax>7.25&&ax<10.5&&!W.isHW(P.z)?.2:0;P.yo=(P.yo||0)+(ty-(P.yo||0))*Math.min(1,dt*10)}m.g.position.set(P.x,(P.yo||0)+(P.lift||0),P.z);m.g.rotation.y=P.h;
    m.body.position.y=P.bounce+(P.jack||0)+(P.engine&&state!=='menu'?Math.sin(T*(P.rpm/60*2*6.28)/6)*.006:0);m.body.rotation.z=(P.fault&&P.fault.id==='tire'?-.035:0)-(P.jack||0)*.25+(P.roll||0);m.body.rotation.x=(P.pitch||0);
    for(const w of m.wheels){w.rotation.order='YXZ';w.rotation.x-=P.v*dt/m.r;if(w.name==='fr'||w.name==='fl')w.rotation.y+=((P.steer||0)*.45-w.rotation.y)*Math.min(1,dt*10)}
    const rough=P.fault&&(P.fault.def.drive||P.fault.id==='exhaust');
    engineSound(P.engine&&state!=='menu'&&state!=='over',P.rpm,P.thr,!!rough,P.fault&&P.fault.id==='exhaust');
    camUpd(dt);
    hudT-=dt;if(hudT<0&&state!=='menu'){hudT=.1;hud()}}
  v3tick(dt);sunFollow(P?P.x:0,P?P.z:0);renderFrame()}

/* ---------- البداية والنهاية ---------- */
function getBest(){try{return JSON.parse(localStorage.getItem('ta3bana_best')||'{}')}catch(e){return {}}}
function setBest(b){try{localStorage.setItem('ta3bana_best',JSON.stringify(b))}catch(e){}}
function bar(v){return `<i><em style="width:${Math.round(clamp(v,.05,1)*100)}%"></em></i>`}
function renderCars(){$('#cars').innerHTML=CARS.map((c,i)=>`<button class="car${i===selCar?' sel':''}" data-i="${i}"><b>${c.n}</b><small>موديل ${c.yr.toLocaleString('ar-EG',{useGrouping:false})} · ${c.d}</small>
  <span class="st">متانة${bar((c.rel-.45)/.35)}سرعة${bar((c.top-16)/7)}تقل الزقة${bar((c.weight-.75)/.65)}غلو القطع${bar((c.parts-.7)/.5)}</span></button>`).join('');
  $('#cars').querySelectorAll('.car').forEach(b=>b.onclick=()=>{selCar=+b.dataset.i;renderCars();newPlayer(selCar)});
  const fixed=['taxi','ramses','police'].includes(CARS[selCar].type);
  $('#colors').innerHTML=fixed?'<small>اللون ده أصلي في العربية دي</small>':PICK_COLORS.map((c,i)=>`<button class="sw${selColor===c?' sel':''}" data-i="${i}" title="${c===null?'اللون الأصلي':''}" style="background:${c===null?'conic-gradient(#e6dcc2 0 50%,#8fb0c4 0)':'#'+c.toString(16).padStart(6,'0')}"></button>`).join('');
  $('#colors').querySelectorAll('.sw').forEach(b=>b.onclick=()=>{selColor=PICK_COLORS[+b.dataset.i];renderCars();newPlayer(selCar)});
  const b=getBest();$('#best').textContent=b.km?`أحسن رقم ليك: ${fmt2(b.km)} كم بالـ${b.car}`:''}
function cleanup(){try{if(AMB){scene.remove(AMB.g);AMB=null}}catch(e){}try{const b=document.getElementById('licBadge');if(b)b.hidden=true}catch(e){}try{if(EV){EV.end&&EV.end();EV=null}}catch(e){}clearPolice();releaseCrowd();if(R&&R.mech)scene.remove(R.mech);R=null;hornOff();$('#rep').hidden=true;$('#dlg').hidden=true;$('#pushUI').hidden=true;$('#act').hidden=true}
function menu(){showCityUI(false);cleanup();try{if(MIS&&MIS.marker)scene.remove(MIS.marker)}catch(e){}MIS=null;state='menu';$('#over').hidden=true;$('#menu').hidden=false;['#hud','#spd','#tgt','#ctl','#pauseB','#camB','#mirrorF'].forEach(s=>$(s).hidden=true);
  resetWorld();newPlayer(selCar);ensureSegments();makeTraffic();makePeds();makeBeggars();renderCars();v3onMenu()}
function play(){setTimeout(()=>{initCity();MIS=null;misNext=30;showCityUI(true)},50);setTimeout(()=>{try{renderer.compile(scene,cam)}catch(e){}},400);audioInit();hailNext=250;evNext=500;EV=null;try{const s=new Set(JSON.parse(localStorage.getItem('ta3bana_cars')||'[]'));s.add(CARS[selCar].id);localStorage.setItem('ta3bana_cars',JSON.stringify([...s]))}catch(e){}cleanup();resetWorld();newPlayer(selCar);if(!v3applyPending())P.x=5.15;P.lastZ=P.lastZ0=P.z;ensureSegments();makeTraffic();makePeds();makeBeggars();
  $('#menu').hidden=true;$('#over').hidden=true;$('#hud').hidden=$('#spd').hidden=false;$('#pauseB').hidden=$('#camB').hidden=false;state='drive';goLandscape();P.engine=false;if(hp('batt')<.3){starterSound(false);shout('🔋 البطارية ضعيفة.. المارش بيلف بالعافية','bad');setTimeout(()=>{if(P){starterSound(true);setTimeout(()=>{if(P)P.engine=true},900)}},2200)}else{starterSound(true);setTimeout(()=>{if(P)P.engine=true},900)}
  if(location.search.includes('qa=1'))setTimeout(()=>{if(P){P.engine=true;P.fuel=Math.max(P.fuel,12)}},40);
  v3onPlay();
  shout(`يلا بينا.. معاك ${fmt(P.money)} جنيه و${fmt(P.fuel)} لتر بنزين`,'good');setTimeout(()=>state==='drive'&&shout(isTouch?'دوس بنزين وامشي':'دوس السهم لفوق وامشي'),2400)}
const RANKS: any[]=[[1,'لسه بتسخّن'],[3,'سواق غلبان'],[6,'أسطى على قده'],[10,'ملك الزقة'],[16,'أسطى طريق'],[1e9,'أسطورة العربيات التعبانة']];
function over(why){showCityUI(false);try{const e=$('#mis');if(e)e.hidden=true}catch(x){}v3onOver();const prev=state;state='over';setTimeout(sSadTrombone,600);engineSound(false,0,0);hornOff();sirenOff();$('#dlg').hidden=true;$('#pushUI').hidden=true;$('#act').hidden=true;$('#ctl').hidden=true;$('#tgt').hidden=true;$('#rep').hidden=true;
  const km=P.dist/1000,rank=why==='arrest'?'سوابق':RANKS.find(r=>km<r[0])[1];
  $('#oKm').textContent=fmt2(km);$('#oRank').textContent=rank;
  $('#oWhy').textContent={fix:'الفلوس خلصت ومش لاقي تمن التصليح.. ركنت العربية وروّحت ميكروباص.',quit:'زهقت.. سبت العربية على جنب وروّحت.',fuel:'البنزين خلص والمحفظة كمان.. ركنتها جنب البنزينة.',arrest:`اتقبض عليك: ${P.arrestWhy||''}.`}[why];
  const rows=[['العربية',P.car.n],['أعطال',fmt(P.stats.faults)],['تصليحات',fmt(P.stats.repairs)],['زقّات',fmt(P.stats.pushes)],['ونش',fmt(P.stats.tows)+(P.towed>0?` (${fmt2(P.towed/1000)} كم)`:'')],['خبطات',fmt(P.stats.crashes)],['خبطت ناس',fmt(P.stats.hits)],['صرفت',fmt(P.stats.spent)+' ج'],['فاضل معاك',fmt(Math.max(0,P.money))+' ج']];
  $('#oRows').innerHTML=rows.map(r=>`<span>${r[0]}</span><span>${r[1]}</span>`).join('');
  const b=getBest();if(why!=='arrest'&&(!b.km||km>b.km))setBest({km,car:P.car.n});
  if(why==='arrest')ach('jail');let pos=-1;if(why!=='arrest'&&km>.05)pos=addTop({km,car:P.car.n,diff:DF().n,d:Date.now()});
  rows.push(['توصيلات',fmt(P.stats.fares||0)+(P.stats.earned?` (${fmt(P.stats.earned)} ج)`:'')],['الصعوبة',DF().n]);$('#oRows').innerHTML=rows.map(r=>`<span>${r[0]}</span><span>${r[1]}</span>`).join('');if(pos>=0)$('#oRank').textContent+=` · المركز ${fmt(pos+1)} في أحسن رحلاتك`;
  setTimeout(()=>{$('#over').hidden=false;$('#hud').hidden=$('#spd').hidden=true;$('#pauseB').hidden=$('#camB').hidden=$('#mirrorF').hidden=true},700)}
function shareText(){return `سقت ${P.car.n} تعبانة ومشيت بيها ${fmt2(P.dist/1000)} كم بـ ${fmt(START_MONEY)} جنيه، وزقيتها ${fmt(P.stats.pushes)} مرة. لقبي: ${$('#oRank').textContent}. جرّب انت "عربية تعبانة"`+(SHARE_URL?' '+SHARE_URL:'')}

/* ---------- التحكم ---------- */
const KEYS={ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
function horn(on){if(state==='menu'||state==='over'||state==='loading')return;if(on){hornOn();hornScare()}else hornOff()}
addEventListener('keydown',e=>{if(KEYS[e.code]){K[KEYS[e.code]]=1;e.preventDefault()}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat&&state==='push')pushTap()}
  if(e.code==='KeyC'||e.code==='Enter'&&state==='push')clutch();
  if(e.code==='KeyH'&&!e.repeat)horn(true);if(e.code==='KeyV'&&!e.repeat)toggleCam();if((e.code==='Escape'||e.code==='KeyP')&&!e.repeat)togglePause()});
addEventListener('keyup',e=>{if(KEYS[e.code])K[KEYS[e.code]]=0;if(e.code==='KeyH')horn(false)});
for(const [id,k] of [['bGas','gas'],['bBrake','brake'],['bL','left'],['bR','right']] as any[]){const b=$('#'+id);
  const on=e=>{e.preventDefault();K[k]=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){}};const off=()=>{K[k]=0;b.classList.remove('on')};
  b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)}
$('#bPush').addEventListener('pointerdown',e=>{e.preventDefault();pushTap()});
$('#bClutch').addEventListener('pointerdown',e=>{e.preventDefault();clutch()});
$('#skip').onclick=()=>{if(R)R.skip=true};
$('#go').onclick=play;$('#again').onclick=play;$('#other').onclick=menu;
$('#copy').onclick=async()=>{const t=shareText();let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){}
  if(!ok){const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{ok=document.execCommand('copy')}catch(e){}a.remove()}
  $('#copy').textContent=ok?'اتنسخت! ابعتها لصحابك':'مقدرتش أنسخ.. اكتبها بإيدك'};
addEventListener('blur',()=>{for(const k in K)K[k]=0;hornOff()});

// التحميل
Promise.race([Promise.all([document.fonts.load('40px Lalezar'),document.fonts.load('20px Cairo')]),new Promise(r=>setTimeout(r,2500))]).catch(()=>{})
  .then(()=>{const slow=setTimeout(()=>{$('#ldT').textContent='النت بطيء شوية.. لسه بنحمّل (حوالي ١٥ ميجا)'},12000);return loadPeople(p=>{$('#ldBar').style.width=Math.round(5+p*85)+'%'}).finally(()=>clearTimeout(slow))})
  .then(()=>loadProps(p=>{$('#ldBar').style.width=Math.round(90+p*8)+'%'}))
  .then(()=>Promise.race([loadGlbCars(),new Promise(r=>setTimeout(r,5000))])) // العربيات الحقيقية: لو النت بطيء نكمّل وهي تحمّل في الخلفية
  .then(()=>{menu();return loadTexturesReady()})
  .then(()=>{$('#ldBar').style.width='100%';$('#loading').hidden=true;requestAnimationFrame(loop)})
  .catch(e=>{$('#ldT').textContent='حصلت مشكلة في التحميل.. اعمل تحديث للصفحة';console.error(e)});

// صندوق العربية كامل (مش دايرتين) عشان الرفارف ما تدخلش في الرصيف ولا في عربية تانية
function carOBB(x,z,h,L,W){const c=Math.cos(h),s=Math.sin(h);return{x,z,c,s,hu:(W||1.7)/2+.04,hv:(L||4.2)/2+.06}}
function halfOn(ax,az,o){return Math.abs(ax*o.c-az*o.s)*o.hu+Math.abs(ax*o.s+az*o.c)*o.hv}
function mtvAxes(o,axes,rad,dx,dz){let best=1e9,nx=0,nz=0;for(const [ax,az] of axes){const len=Math.hypot(ax,az)||1,ux=ax/len,uz=az/len;const dist=dx*ux+dz*uz,pen=halfOn(ux,uz,o)+rad(ux,uz)-Math.abs(dist);if(pen<=0)return null;if(pen<best){best=pen;const sgn=dist>=0?1:-1;nx=ux*sgn;nz=uz*sgn}}return{pen:best,nx,nz}}
function mtvBox(o,b){return mtvAxes(o,[[o.c,-o.s],[o.s,o.c],[1,0],[0,1]],(ux,uz)=>Math.abs(ux)*b.hx+Math.abs(uz)*b.hz,o.x-b.x,o.z-b.z)}
function mtvCar(a,b){return mtvAxes(a,[[a.c,-a.s],[a.s,a.c],[b.c,-b.s],[b.s,b.c]],(ux,uz)=>halfOn(ux,uz,b),a.x-b.x,a.z-b.z)}
function shovePlayer(nx,nz,pen,kind){P.x+=nx*pen;P.z+=nz*pen;const fx=-Math.sin(P.h),fz=-Math.cos(P.h),into=fx*nx+fz*nz;
  if(into<-.5&&P.v>0)P.v=Math.max(0,P.v*(1+into));
  if(kind&&pen>.16&&P.v>3&&P.crashCd<=0){P.crashCd=.8;sThud();shake=.2;shout(kind==='median'?'الجزيرة! عدّي من فتحة اليوتيرن':'حاسب.. الرصيف')}}
function resolvePlayer(doCars){if(!P||(R&&R.inBay))return;
  for(let n=0;n<4;n++){const o=carOBB(P.x,P.z,P.h,P.L,P.W);let hit=null;
    for(const b of W.blocks){if(Math.abs(b.z-P.z)>b.hz+P.L*.7+1||Math.abs(b.x-P.x)>b.hx+P.W+1.2)continue;const m=mtvBox(o,b);if(m&&m.pen>1e-4&&(!hit||m.pen>hit.pen))hit={...m,kind:b.kind}}
    if(doCars){const list=[];for(const t of TR)list.push({x:t.x,z:t.z,h:t.dir===1?0:Math.PI,L:t.L,W:t.W,o:t,dyn:1});
      for(const s of W.solids)if(Math.abs(s.z-P.z)<36)list.push({x:s.x,z:s.z,h:Math.PI,L:s.L,W:s.W,o:s});
      if(POLICE)list.push({x:POLICE.x,z:POLICE.z,h:0,L:POLICE.L,W:POLICE.W,o:POLICE,dyn:1});
      for(const q of list){if(Math.abs(q.z-P.z)>(P.L+(q.L||4))/2+1.5||Math.abs(q.x-P.x)>(P.W+(q.W||1.7))/2+1.5)continue;const m=mtvCar(o,carOBB(q.x,q.z,q.h,q.L,q.W));if(m&&m.pen>1e-4&&(!hit||m.pen>hit.pen))hit={...m,car:q}}}
    if(!hit)break;
    if(hit.car){const q=hit.car,k=q.dyn?.58:1,px=hit.nx*hit.pen,pz=hit.nz*hit.pen;P.x+=px*k;P.z+=pz*k;
      if(q.dyn&&q.o){q.o.x-=px*(1-k);q.o.z-=pz*(1-k);if(q.o.lane!=null)q.o.lane=q.o.x;if(q.o.v!=null)q.o.v=Math.min(q.o.v,.45);if(q.o.g)q.o.g.position.set(q.o.x,0,q.o.z)}
      const fx=-Math.sin(P.h),fz=-Math.cos(P.h),vn=fx*P.v*hit.nx+fz*P.v*hit.nz;if(vn<0)P.v=Math.max(0,P.v+vn*.85);
      const ov=q.dyn&&q.o&&q.o.v?((q.o.dir===1?-1:1)*q.o.v)*hit.nz:0,rel=Math.abs(vn-ov);
      if(P.crashCd<=0&&rel>.8){P.crashCd=1.5;
        if(rel>2.5){const cost=Math.min(P.money,Math.round((80+rel*28)/10)*10);pay(cost);P.stats.crashes++;sCrash();shake=.7;const cx=(P.x+q.x)/2,cz=(P.z+q.z)/2;dent(cx,cz,Math.min(.14,.03+rel*.012));burstAt(cx,.6,cz,Math.min(30,8+rel*3|0));for(let i=0;i<4;i++)puff(cx+rnd(-.5,.5),.4,cz+rnd(-.5,.5),0xa89a88,.4,.6);shout(`${pick(L_CRASH)} ${fmt(cost)} ج`,'bad');
          if(!P.fault&&state==='drive'&&Math.random()<rel*.03)setTimeout(()=>state==='drive'&&!P.fault&&triggerFault(pick(['fender','alt','exhaust','lights','tire'])),700)}
        else{sThud();shout('حكّة خفيفة.. عدّت على خير')}}}
    else shovePlayer(hit.nx,hit.nz,hit.pen,hit.kind)}}
function separateTraffic(){
  for(const t of TR){if(!P||t.off||Math.abs(t.z-P.z)>110)continue;const h=t.dir===1?0:Math.PI;
    for(let n=0;n<3;n++){const o=carOBB(t.x,t.z,h,t.L,t.W);let hit=null;
      for(const b of W.blocks){if(Math.abs(b.z-t.z)>b.hz+(t.L||4)||Math.abs(b.x-t.x)>b.hx+(t.W||2))continue;const m=mtvBox(o,b);if(m&&(!hit||m.pen>hit.pen))hit=m}
      for(const s of W.solids){if(Math.abs(s.z-t.z)>(s.L+t.L)/2+1.2)continue;const m=mtvCar(o,carOBB(s.x,s.z,Math.PI,s.L,s.W));if(m&&(!hit||m.pen>hit.pen))hit={...m,solid:1}}
      if(state!=='menu'){const m=mtvCar(o,carOBB(P.x,P.z,P.h,P.L,P.W));if(m&&(!hit||m.pen>hit.pen))hit={...m,plyr:1}}
      if(!hit)break;t.x+=hit.nx*hit.pen;t.z+=hit.nz*hit.pen;if(hit.solid&&Math.abs(t.lane)>3.5)t.lane=AL()?0:t.dir===1?2.2:-2.2;if(hit.nz*(t.dir===1?-1:1)<0)t.v*=.45}
    t.g.position.set(t.x,0,t.z)}
  for(let i=0;i<TR.length;i++){const a=TR[i];if(!P||Math.abs(a.z-P.z)>90)continue;
    for(let j=i+1;j<TR.length;j++){const b=TR[j];if(Math.abs(a.z-b.z)>(a.L+b.L)/2+1.3||Math.abs(a.x-b.x)>(a.W+b.W)/2+1.3)continue;
      const m=mtvCar(carOBB(a.x,a.z,a.dir===1?0:Math.PI,a.L,a.W),carOBB(b.x,b.z,b.dir===1?0:Math.PI,b.L,b.W));if(!m)continue;const p=m.pen*.5+.04;
      a.x+=m.nx*p;a.z+=m.nz*p;b.x-=m.nx*p;b.z-=m.nz*p;if(Math.abs(a.lane-a.x)>.45)a.lane=a.x;if(Math.abs(b.lane-b.x)>.45)b.lane=b.x;
      a.g.position.set(a.x,0,a.z);b.g.position.set(b.x,0,b.z)}}}
function collide(_dt?){resolvePlayer(true)}

// زرار الجودة
(window as any).__g={fixMenu,tow,get cam(){return cam},get scene(){return scene},get mem(){return renderer.info.memory},get progs(){return renderer.info.programs.length},get CITY(){return CITY},get KIDS(){return KIDS},startKids,get MIS(){return MIS},newMission,turnInto,stationMenu,foodMenu,carWash,needAction,get WASHv(){return WASH},get POL(){return POLICE&&POLICE.phase},ffTalk(){if(POLICE){POLICE.phase="talk";POLICE.t=5}},get AMBp(){return AMB&&AMB.phase},get EVv(){return EV},get info(){return renderer.info.render},over,menu,showcase,get LB(){return lightBeg},checkDriveIn,shopZone,hailAct,dropAct,get PEDS2(){return PEDS},maintMenu,togglePause,dent,toggleCam,K,get BEG(){return BEG},arrive,refuel,get P(){return P},get state(){return state},set state(v){state=v},triggerFault,startPush,arrest,hitPed,PEDS,TR,get R(){return R},W,play};
v3bind({getP:()=>P,getState:()=>state,K,KEYS,ensure:ensureSegments,shout,W,TR,getS:()=>S});
(window as any).__controlsTest={
  getYaw:()=>P?P.h:0,
  getSpeed:()=>P?Math.abs(P.v):0,
  setKeys(codes){for(const k in K)K[k]=0;for(const c of codes||[])if(KEYS[c])K[KEYS[c]]=1},
  setSteer(){}
};


/* ================= الإعدادات والتحكم والإيقاف والكاميرا والمراية ================= */
let inside=false;
const S=Object.assign({ctl:isTouch?'wheel':'buttons',cam:'out',mirror:1,sound:1,tiltInv:0,diff:'normal'},(()=>{try{return JSON.parse(localStorage.getItem('ta3bana_s')||'{}')}catch(e){return {}}})());
function saveS(){try{localStorage.setItem('ta3bana_s',JSON.stringify(S))}catch(e){}}
function applyS(){const c=$('#ctl');c.classList.remove('mode-wheel','mode-buttons','mode-tilt');c.classList.add('mode-'+S.ctl);setMute(!+S.sound);$('#tiltG').hidden=S.ctl!=='tilt';
  document.querySelectorAll('#settings .seg').forEach((g: HTMLElement)=>{const k=g.dataset.k,v=k==='q'?QUALITY:S[k];g.querySelectorAll('button').forEach(b=>b.classList.toggle('sel',String(b.dataset.v)===String(v)))})}
document.querySelectorAll('#settings .seg').forEach((g: HTMLElement)=>g.querySelectorAll('button').forEach((b: HTMLElement)=>b.onclick=()=>{const k=g.dataset.k,v=b.dataset.v;
  if(k==='q'){if(+v!==QUALITY)setQuality(+v);return}
  S[k]=['mirror','sound','tiltInv'].includes(k)?+v:v;saveS();applyS();if(k==='ctl'&&v==='tilt')askTilt()}));
applyS();
$('#achBtn').onclick=()=>{$('#achC').innerHTML=achList();$('#achP').hidden=false};$('#achX').onclick=()=>{$('#achP').hidden=true};
// دركسيون: لف بصباعك في دواير
let wheelA=0,wheelHeld=false,wheelLast=0,tiltV=0;
{const w=$('#wheelC'),rot=$('#wheelRot');let pid=null;
  const ang=e=>{const r=w.getBoundingClientRect();return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2))};
  w.addEventListener('pointerdown',e=>{if(e.target.id==='hornC')return;e.preventDefault();pid=e.pointerId;wheelHeld=true;wheelLast=ang(e);try{w.setPointerCapture(pid)}catch(_){}});
  w.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;const a=ang(e);let d=a-wheelLast;if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;wheelLast=a;wheelA=clamp(wheelA+d,-2.4,2.4)});
  const up=e=>{if(e.pointerId!==pid)return;pid=null;wheelHeld=false};w.addEventListener('pointerup',up);w.addEventListener('pointercancel',up);
  (function anim(){if(!wheelHeld)wheelA*=.82;rot.setAttribute('transform',`rotate(${wheelA*57.3} 100 100)`);requestAnimationFrame(anim)})()}
function steerAnalog(){if(S.ctl==='wheel')return clamp(wheelA/1.9,-1,1);if(S.ctl==='tilt')return tiltV;return 0}
// إمالة الموبايل
addEventListener('deviceorientation',e=>{if(S.ctl!=='tilt'||e.beta==null)return;const ang=(screen.orientation&&screen.orientation.angle)??window.orientation??0;
  let v=ang===90?e.beta:(ang===-90||ang===270)?-e.beta:e.gamma;if(S.tiltInv)v=-v;tiltV=Math.abs(v)<3?0:clamp(v/22,-1,1)});
function askTilt(){try{if(typeof DeviceOrientationEvent!=='undefined'&&(DeviceOrientationEvent as any).requestPermission)(DeviceOrientationEvent as any).requestPermission().catch(()=>{})}catch(e){}}
// كلاكس (وسط الدركسيون أو الزرار)
for(const id of ['hornC','hornB']){const b=$('#'+id);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();b.classList.add('on');horn(true)});const off=()=>{b.classList.remove('on');horn(false)};b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)}
// إيقاف
let preState='drive';
function togglePause(){if(state==='paused')return resume();if(!['drive','stalled','push','repair','dialog'].includes(state))return;preState=state;state='paused';hornOff();engineSound(false,0,0);$('#pause').hidden=false;{let lb=$('#licRe');if(!lb){lb=document.createElement('button');lb.id='licRe';lb.className='big alt';$('#resumeB').after(lb);lb.onclick=()=>{const c=Math.round(1500*DF().price/50)*50;if(P.money<c){shout('مش معاك فلوس كفاية لرد الرخصة','bad');return}pay(c);P.noLicense=0;updLic();lb.hidden=true;shout('✅ رجّعت الرخصة من المرور','good')}}lb.hidden=!P.noLicense;lb.textContent=`🪪 رجّع الرخصة من المرور (${fmt(Math.round(1500*DF().price/50)*50)} ج)`}const cd=$('#condP');if(cd&&P.wear)cd.innerHTML='<b>حالة العربية</b>'+Object.keys(COMP).map(k=>`<div class="cr"><span>${COMP[k]}</span><i><em style="width:${P.wear[k]|0}%;background:${P.wear[k]<30?'#d7263d':P.wear[k]<60?'#e8a21a':'#2f8f4e'}"></em></i></div>`).join('')}
function resume(){$('#pause').hidden=true;$('#settings').hidden=true;state=preState;last=performance.now()}
$('#pauseB').onclick=togglePause;$('#resumeB').onclick=resume;
$('#quitB').onclick=()=>{$('#pause').hidden=true;over('quit')};
$('#setB').onclick=()=>{$('#pause').hidden=true;applyS();$('#settings').hidden=false};
$('#qBtn').onclick=()=>{applyS();$('#settings').hidden=false};
$('#setDone').onclick=()=>{$('#settings').hidden=true;if(state==='paused')$('#pause').hidden=false};
// الكاميرا
const CAMS=['out','in','far','cine'],CAMN={out:'ورا العربية',in:'من جوه',far:'من فوق',cine:'سينمائية'};
function toggleCam(){S.cam=CAMS[(CAMS.indexOf(S.cam)+1)%CAMS.length];saveS();applyS();shout('🎥 كاميرا: '+CAMN[S.cam])}
$('#camB').onclick=toggleCam;
// المراية: من جوّه بتظهر في مراية العربية، ومن برّه فوق الشاشة
const mirrorRT=new THREE.WebGLRenderTarget(384,128),mcam=new THREE.PerspectiveCamera(42,3,.3,160);
function placeMirrorCam(){const h=P.h,c=Math.cos(h),s=Math.sin(h);mcam.position.set(P.x+s*(P.L*.35),1.55,P.z+c*(P.L*.35));mcam.lookAt(P.x+s*40,1.1,P.z+c*40)}
let mirFrame=0;
// --- القص اليدوي: الشيدر بيلوي الدنيا فالقص بتاع three.js مش شغال، فبنحسب مكان كل حتة بعد اللفة ونخفي اللي برّه الكاميرا ---
const FR=new THREE.Frustum(),FM=new THREE.Matrix4(),SPH=new THREE.Sphere(),_v=new THREE.Vector3();
function seen(c,r,maxD){const dz=Math.min(0,c.z-CURVE.z.value),d2=dz*dz;SPH.center.set(c.x+CURVE.x.value*d2,c.y+CURVE.y.value*d2,c.z);SPH.radius=r;
  if(maxD&&SPH.center.distanceToSquared(FRpos)>(maxD+r)*(maxD+r))return false;return FR.intersectsSphere(SPH)}
const FRpos=new THREE.Vector3(),HID=[];function uncull(){for(const o of HID)o.visible=true;HID.length=0}
function cullFor(camera,maxD){camera.updateMatrixWorld();FM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);FR.setFromProjectionMatrix(FM);FRpos.setFromMatrixPosition(camera.matrixWorld);
  for(const g of W.segs.values()){if(!g)continue;for(const o of g.children){let u=o.userData.cs;
      if(!u){if(o.isMesh&&o.geometry){if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();o.updateWorldMatrix(true,false);const s=o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld);u=o.userData.cs={c:s.center,r:s.radius+1}}
        else{o.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(o),s=b.getBoundingSphere(new THREE.Sphere());u=o.userData.cs={c:s.center,r:(isFinite(s.radius)?s.radius:20)+1}}}
      if(o.visible&&!seen(u.c,u.r,maxD)){o.visible=false;HID.push(o)}}}
  const dyn=(gr,r)=>{if(!gr||!gr.visible)return;_v.copy(gr.position);_v.y+=1;if(!seen(_v,r,maxD||140)){gr.visible=false;HID.push(gr)}};
  for(const t of TR)if(!t.off)dyn(t.g,(t.L||4)*.7+1);for(const p of PEDS)if(p.mode!=='riding'&&p.mode!=='board')dyn(p.g,1.5);for(const b of BEG)dyn(b.g,1.5)}
function renderFrame(){renderer.info.autoReset=false;renderer.info.reset();const showMir=P&&S.mirror&&['drive','stalled','dialog','paused'].includes(state)&&!(R&&R.inBay);
  const W=innerWidth,H=innerHeight;
  mirFrame++;renderer.shadowMap.autoUpdate=QUALITY>=2||mirFrame%2===0;cullFor(cam,0);draw();uncull();renderer.shadowMap.autoUpdate=false;
  if(showMir){placeMirrorCam();
    if(inside){if(QUALITY>=2||mirFrame%2===0){mcam.aspect=3;mcam.updateProjectionMatrix();cullFor(mcam,QUALITY>=2?110:75);P.mesh.g.visible=false;renderer.setRenderTarget(mirrorRT);renderer.render(scene,mcam);uncull();renderer.setRenderTarget(null);P.mesh.g.visible=true}}}
  const f=$('#mirrorF');
  if(showMir&&!inside){let mw=Math.min(W*.2,220),x=(W-mw)/2,top=isTouch?62:64;const hb=[...$('#hud').children].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect()),hl=hb.length?Math.min(...hb.map(r=>r.left)):W,cb=$('#camB').getBoundingClientRect(),gap=hl-cb.right-14;if(gap>=130){mw=Math.min(mw,gap-8);x=cb.right+7+(gap-mw)/2;top=8}const mh=mw*.3,y=H-mh-top;
    mcam.aspect=mw/mh;mcam.updateProjectionMatrix();cullFor(mcam,QUALITY>=2?110:75);renderer.setScissorTest(true);renderer.setScissor(x,y,mw,mh);renderer.setViewport(x,y,mw,mh);P.mesh.g.visible=false;renderer.render(scene,mcam);uncull();P.mesh.g.visible=true;renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);
    if(f.hidden)f.hidden=false;f.style.cssText=`left:${x-4}px;top:${H-y-mh-4}px;width:${mw+8}px;height:${mh+8}px`}
  else if(!f.hidden)f.hidden=true;
  renderer.shadowMap.autoUpdate=true}
// اللعب بالعرض
function goLandscape(){if(!isTouch)return;try{const el=document.documentElement;const p=el.requestFullscreen?el.requestFullscreen({navigationUI:'hide'}):null;Promise.resolve(p).then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape')).catch(()=>{})}catch(e){}}
function checkRotate(){$('#rotate').hidden=!(isTouch&&innerHeight>innerWidth&&!rotOk)}
let rotOk=false;$('#rotOk').onclick=()=>{rotOk=true;checkRotate()};addEventListener('resize',checkRotate);checkRotate();

/* ---------- الشحاتين على الرصيف ---------- */
const BEG=[];
function spawnBeggar(b,first){const s=Math.random()<.5?1:-1;b.s=s;b.x=s*(AL()?5.3:8.9);b.z=first?P.z-rnd(15,180):P.z+FZ()*rnd(90,200);b.g.position.set(b.x,.2,b.z);b.g.rotation.y=s*Math.PI/2;b.said=0}
function makeBeggars(){for(const b of BEG){scene.remove(b.g);scene.remove(b.g.userData.cup)}BEG.length=0;for(let k=0;k<5;k++){const g=makeBeggar();scene.add(g);scene.add(g.userData.cup);const b={g};spawnBeggar(b,true);BEG.push(b)}}
function updBeggars(dt){for(const b of BEG){if((b.z-P.z)*FZ()<-40||(b.z-P.z)*FZ()>260)spawnBeggar(b,false);b.g.visible=b.g.userData.cup.visible=!W.noPed(b.z);const near=Math.abs(b.z-P.z)<60;if(near)updBeggar(b.g,dt);
  if(!b.said&&Math.abs(b.z-P.z)<6&&P.v<2&&(P.x>4||AL())&&b.s===1&&state==='drive'){b.said=1;shout('الشحات: "'+pick(['حسنة قليلة تمنع بلاوي كتيرة يا باشا','ربنا يخليلك عربيتك','الله يسهّلك يا أسطى'])+'"')}}}

/* ---------- الملفات (الطريق بيلف) والطلعات ---------- */
let curveT=0,curveNext=200,hillT=0;
function updCurve(dt){if(!P)return;CURVE.z.value=P.z;
  if(P.dist>curveNext){curveNext=P.dist+rnd(180,420);curveT=Math.random()<.35?0:rnd(-1,1)*.0011}
  const br=W.bridgeAt?W.bridgeAt(P.z):0;hillT=br;
  CURVE.x.value+=(curveT-CURVE.x.value)*Math.min(1,dt*.4);CURVE.y.value+=(hillT-CURVE.y.value)*Math.min(1,dt*.6);
  // في الملف العربية بتتزق برّه، لازم تلف الدركسيون
  if(state==='drive'&&P.v>2)P.x-=CURVE.x.value*P.v*P.v*2.2*dt;
  if(P&&['drive','stalled','dialog','push'].includes(state))resolvePlayer(false)}
