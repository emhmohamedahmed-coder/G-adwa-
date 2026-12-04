// ================= المرور والناس في الشارع =================
const TR=[];
const VTYPES=[['micro',.3],['car',.3],['taxi',.14],['tuk',.12],['truck',.08],['suv',.06]];
function pickType(){let r=Math.random();for(const [t,w] of VTYPES){if((r-=w)<0)return t}return 'car'}
const CARCOL=[0xffffff,0x2b2b2b,0x8c1c13,0x6b7a86,0xd6cfc0,0x2e4a6b,0x8a8a84,0x5a6b4a,0xb59a6a];
function makeTuk(){const g=new THREE.Group(),L=2.7,W=1.35;
  box(g,W,.85,1.8,0xb8302a,0,.85,.35);box(g,.7,.8,.7,0xb8302a,0,.75,-.95);box(g,W+.06,.08,2.3,0x1b1b1b,0,1.95,.15);
  for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]])box(g,.06,.75,.06,0x1b1b1b,x*W/2,1.55,.15+z*1.05);box(g,W+.02,.12,.06,0xffc928,0,1.85,-1);
  box(g,W*.8,.5,.05,0x26313a,0,1.5,-.62);for(const [x,z] of [[0,-1.05],[-.6,.7],[.6,.7]])mesh(g,WHEEL,0x1d1d1d,x,.31,z);blob(g,W,L);
  const m=merge(g);disposeGroup(g);return {g:m,L,W}}
function makeVeh(type){let c;
  if(type==='tuk')return makeTuk();
  if(type==='micro')c=carModel('van',0xf0efe9,[1.28,1.38,1.95]);
  else if(type==='truck')c=carModel('truck',pick([0x2f5d8c,0x8c2f2f,0x3a6b3a]),[1.25,1.3,1.8]);
  else if(type==='taxi')c=carModel('taxi',0x1d1d1f,[1.1,1.08,1.6]);
  else if(type==='suv')c=carModel('suv',pick(CARCOL),[1.15,1.12,1.6]);
  else c=carModel('sedan',pick(CARCOL),[1.1,1.08,rnd(1.55,1.75)]);
  const m=merge(c.g);disposeGroup(c.g);return {g:m,L:c.L,W:c.W}}
function laneFree(x,z,gap){for(const t of TR)if(Math.abs(t.x-x)<1.8&&Math.abs(t.z-z)<gap)return false;
  if(P&&Math.abs(P.x-x)<1.9&&Math.abs(P.z-z)<gap+4)return false;return true}
function placeVeh(t,first){
  for(let a=0;a<12;a++){let x,z;
    if(t.wrong){x=6.05;z=P.z-rnd(90,200)}
    else if(t.dir===1){x=pick([2.2,5.15]);z=first?P.z-rnd(-30,240):(Math.random()<.25&&P.v>2?P.z+rnd(45,70):P.z-rnd(170,AHEAD*SEG-30))}
    else{x=pick([-2.2,-5.15]);z=first?P.z-rnd(-30,240):P.z-rnd(150,AHEAD*SEG-30)}
    if(laneFree(x,z,14)){t.x=t.lane=x;t.z=z;t.v=t.vmax*rnd(.6,1);t.block=0;return}}
  t.z=P.z-9999}
function makeTraffic(){for(const t of TR){scene.remove(t.g);disposeGroup(t.g)}TR.length=0;
  const add=(dir,wrong)=>{const type=wrong?'tuk':pickType(),v=makeVeh(type);
    const vmax=type==='tuk'?rnd(4,6.5):type==='truck'?rnd(6,9):type==='micro'?rnd(9.5,13):rnd(8,12);
    const t={g:v.g,L:v.L,W:v.W,type,dir,wrong:!!wrong,vmax,v:0,x:0,z:0,lane:0,block:0,honk:rnd(1,4)};scene.add(t.g);TR.push(t);placeVeh(t,true)};
  for(let k=0;k<7;k++)add(1);for(let k=0;k<7;k++)add(-1);add(-1,true)}
function obstacles(){const o=TR.map(t=>({x:t.x,z:t.z,L:t.L,W:t.W,v:t.v,dir:t.dir,me:t}));
  if(P&&!(R&&R.inBay))o.push({x:P.x,z:P.z,L:P.car.L,W:P.car.W,v:P.v,dir:1,player:1});
  for(const p of PEDS)if(Math.abs(p.x)<7.3)o.push({x:p.x,z:p.z,L:.7,W:.7,v:0,ped:1});
  if(POLICE)o.push({x:POLICE.x,z:POLICE.z,L:POLICE.L,W:POLICE.W,v:POLICE.v,dir:1});
  return o}
function updTraffic(dt){const ob=obstacles();
  for(const t of TR){let lead=null,gap=1e9;const fwd=t.dir===1?-1:1;
    for(const o of ob){if(o.me===t)continue;if(Math.abs(o.x-t.x)>(o.W+t.W)/2+.25)continue;
      const dz=(o.z-t.z)*fwd;if(dz<=0)continue;const g=dz-(o.L+t.L)/2;if(g<gap){gap=g;lead=o}}
    let want=t.vmax;
    if(lead){const safe=4+t.v*1.1;if(gap<safe)want=Math.min(want,Math.max(0,(lead.ped?0:Math.abs(lead.v))*(gap/safe))*(gap<2.2?0:1))}
    t.v+=clamp(want-t.v,-9*dt,2.6*dt);t.v=Math.max(0,t.v);
    if(lead&&gap<8&&t.v<1.2){t.block+=dt;
      if((lead.player||lead.ped)&&state!=='menu'){t.honk-=dt;if(t.honk<0){t.honk=rnd(2.5,5);farHorn(Math.abs(t.z-P.z));if(lead.player&&Math.random()<.45&&Math.abs(t.z-P.z)<25)shout(pick(L_HONK))}}
      if(t.block>1.4&&!t.wrong){const nl=t.dir===1?(t.lane>3?2.2:5.15):(t.lane<-3?-2.2:-5.15);if(laneFree(nl,t.z,9)){t.lane=nl;t.block=0}}}
    else t.block=0;
    if(Math.abs(t.x-t.lane)>.01)t.x+=clamp(t.lane-t.x,-2.4*dt,2.4*dt);
    t.z+=fwd*t.v*dt;
    const far=t.dir===1?(t.z>P.z+75||t.z<P.z-AHEAD*SEG):(t.z>P.z+40||t.z<P.z-AHEAD*SEG);
    if(far)placeVeh(t,false);
    t.g.position.set(t.x,0,t.z);t.g.rotation.y=(t.dir===1?0:Math.PI)+(t.lane-t.x)*.12*(t.dir===1?-1:1)}
  // كلاكسات عشوائية من الزحمة
  if(state!=='menu'&&Math.random()<dt*.25)farHorn(rnd(20,90))}

// ---------- المشاة ----------
const PEDS=[];
function spawnPed(p,first){const s=Math.random()<.5?1:-1;p.side=s;p.x=s*rnd(8,10);p.z=first?P.z-rnd(-30,150):P.z-rnd(60,160);p.dir=Math.random()<.5?1:-1;p.v=rnd(1,1.4);p.mode='walk';p.hurt=0;
  p.g.userData.fallTo=0;p.g.userData.fall=0;p.g.userData.inner.rotation.x=0;p.g.userData.inner.position.y=0;
  if(!first&&Math.random()<.22){p.mode='wait';p.x=s*7.8;p.wait=rnd(.5,3)}}
function makePeds(){for(const p of PEDS)scene.remove(p.g);PEDS.length=0;for(let k=0;k<16;k++){const p={g:makePerson()};scene.add(p.g);spawnPed(p,true);PEDS.push(p)}}
function walkTo(p,tx,tz,dt,sp){const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(d<.15)return true;const s=Math.min(d,sp*dt);p.x+=dx/d*s;p.z+=dz/d*s;p.g.rotation.y=Math.atan2(-dx,-dz);return false}
function updPeds(dt){
  for(const p of PEDS){
    const near=Math.abs(p.z-P.z)<70;
    if(p.mode==='helper'||p.mode==='down'||p.mode==='busy'){updPerson(p.g,dt,near);p.g.position.set(p.x,Math.abs(p.x)>7.2&&Math.abs(p.x)<10.2?.2:0,p.z);continue}
    let an='walk',ts=1,dx=0,dz=0;
    if(p.mode==='walk'){dz=p.dir*p.v;if(Math.abs(p.x)<7.7)dx=Math.sign(p.side)*1.2}
    else if(p.mode==='wait'){an='idle';p.wait-=dt;if(p.wait<0){p.mode='cross';p.tx=-p.side*rnd(8,9.5)}}
    else if(p.mode==='cross'){dx=Math.sign(p.tx-p.x)*1.3;if(Math.abs(p.tx-p.x)<.2){p.mode='walk';p.side=Math.sign(p.tx)}
      // بيلاحظ العربية لو قربت جامد (مش دايماً)
      if(P&&state==='drive'&&!p.noticed&&p.x>0&&p.x<7.3&&P.z-p.z>0&&P.z-p.z<9&&P.v>3){p.noticed=1;if(Math.random()<.45){p.mode='flee';p.tx=8.6;shout(pick(['حاسب يا أسطى!!','إنت أعمى يا عم؟!','براحة يا باشا!']),'bad')}}}
    else if(p.mode==='flee'){an='run';dx=Math.sign(p.tx-p.x)*4;if(Math.abs(p.tx-p.x)<.3){p.mode='walk';p.side=Math.sign(p.tx)}}
    else if(p.mode==='leave'){dx=Math.sign(p.tx-p.x)*1.3;if(Math.abs(p.tx-p.x)<.3){p.mode='walk';p.side=Math.sign(p.tx)}}
    else if(p.mode==='limp'){ts=.5;dx=Math.sign(p.tx-p.x)*.6;if(Math.abs(p.tx-p.x)<.3){p.mode='walk';p.v=.6;p.side=Math.sign(p.tx)}}
    else if(p.mode==='gather'){if(walkTo(p,p.tx,p.tz,dt,1.6)){an='idle';p.g.rotation.y=Math.atan2(-(p.lx-p.x),-(p.lz-p.z))}}
    if(dx||dz){p.x+=dx*dt;p.z+=dz*dt;p.g.rotation.y=Math.atan2(-dx,-dz)}
    setAnim(p.g,an,an==='walk'?ts*(p.v/1.2):1);updPerson(p.g,dt,near);
    p.g.position.set(p.x,Math.abs(p.x)>7.2&&Math.abs(p.x)<10.2?.2:0,p.z);
    if(P&&(p.z>P.z+50||p.z<P.z-200)&&p.mode!=='flee'&&p.mode!=='gather')spawnPed(p,false)}}
// الكلاكس بيخلي اللي في الشارع يجري على الرصيف
function hornScare(){for(const p of PEDS)if((p.mode==='cross'||p.mode==='wait'||p.mode==='walk')&&Math.abs(p.x)<7.6&&P.z-p.z>-2&&P.z-p.z<30){p.mode='flee';p.tx=p.x>0?8.6:-8.6}}
