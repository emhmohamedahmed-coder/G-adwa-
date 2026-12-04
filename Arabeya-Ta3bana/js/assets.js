// ================= تحميل الموديلات (عربيات + ناس) =================
const ASSETS={cars:{},people:{}};
const CAR_FILES=['sedan','taxi','van','truck','police','suv','delivery','ambulance'];
function loadAssets(onProg){
  const L=new THREE.GLTFLoader();
  const jobs=[...CAR_FILES.map(f=>['cars',f]),['people','animated_man'],['people','animated_woman']];let n=0;
  return Promise.all(jobs.map(([d,f])=>new Promise((res,rej)=>{
    const ok=g=>{if(d==='cars'){prepCar(g.scene);ASSETS.cars[f]=g.scene}else ASSETS.people[f]=g;onProg(++n/jobs.length);res()};
    // نسخة الملف الواحد: الموديلات جوه الصفحة نفسها
    if(window.MODELS&&MODELS[f])L.parse(JSON.stringify(MODELS[f]),'',ok,rej);
    else L.load(`assets/${d}/${f}.json`,ok,undefined,rej)})))}
function prepCar(root){root.traverse(o=>{if(!o.isMesh)return;const m=o.material,nm=m.name;let x;
  if(nm==='window')x=new THREE.MeshLambertMaterial({color:0x26323b});
  else if(/^light/.test(nm))x=new THREE.MeshBasicMaterial({color:m.color.clone().convertLinearToSRGB()});
  else x=new THREE.MeshLambertMaterial({color:m.color.clone().convertLinearToSRGB()});
  x.name=nm;o.material=x})}

// ---------- العربيات ----------
const paintCache={};
function paintFor(name,color){const k=name+color;return paintCache[k]||(paintCache[k]=Object.assign(new THREE.MeshLambertMaterial({color}),{name}))}
function carModel(file,paint,S=[1.1,1.1,1.6],opt={}){
  const m=ASSETS.cars[file].clone(true),root=new THREE.Group();root.add(m);
  let paintMat=null;
  m.traverse(x=>{if(x.isMesh&&x.material.name.startsWith('paint')&&paint!=null){
    if(typeof paint==='object'){if(paint[x.material.name]!=null)x.material=paintFor(x.material.name,paint[x.material.name])}
    else if(!(opt.keepWhite&&x.material.name==='paintWhite'))x.material=paintFor(x.material.name,paint);
    paintMat=paintMat||x.material}});
  const SV=new THREE.Vector3(...S);
  const body=m.getObjectByName('body');body.scale.copy(SV);body.position.multiply(SV);
  const wheels=[];for(const ch of body.parent.children.slice())if(/^wheel/.test(ch.name)){ch.position.multiply(SV);ch.scale.setScalar(S[1]);wheels.push(ch)}
  root.updateMatrixWorld(true);
  const bb=new THREE.Box3().setFromObject(m),L=bb.max.z-bb.min.z,W=bb.max.x-bb.min.x,H=bb.max.y;
  const info={g:root,model:m,body,wheels,L,W,H,paintMat};
  if(opt.hood)addHood(info,bb);
  blob(root,W,L);
  return info}
// كبوت بيتفتح + ماتور تحته
function addHood(info,bb){const {body,L,W}=info,v=new THREE.Vector3();let hy=0;const zLim=bb.min.z+L*.28;
  body.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;o.updateMatrixWorld(true);
    for(let i=0;i<p.count;i+=1){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.z<zLim&&Math.abs(v.x)<W*.3&&v.y>hy)hy=v.y}});
  const z0=bb.min.z+L*.04,hl=zLim-z0,pivot=new THREE.Group();pivot.position.set(0,hy+.005,zLim);info.g.add(pivot);
  box(pivot,W*.8,.045,hl,info.paintMat||M(0x888888),0,.02,-hl/2);box(pivot,W*.74,.02,hl*.9,0x3a3a3a,0,-.008,-hl/2);
  const eng=new THREE.Group();eng.position.set(0,hy,z0+hl/2);eng.visible=false;info.g.add(eng);
  box(eng,W*.78,.02,hl*.95,0x161616,0,.012,0);
  box(eng,W*.36,.16,hl*.45,0x5a5a58,0,.09,.02);box(eng,W*.3,.05,hl*.35,0x3c3c3a,0,.19,.02);
  const bat=box(eng,.22,.16,.17,0x1b1b1b,-W*.26,.09,hl*.18);box(eng,.03,.03,.03,0xc0392b,-W*.26+.07,.18,hl*.18);box(eng,.03,.03,.03,0x222222,-W*.26-.07,.18,hl*.18);
  mesh(eng,CYL,0x222222,W*.22,.12,-hl*.05,.28,.09,.28);box(eng,W*.7,.12,.05,0x4a4a48,0,.08,-hl*.46);
  mesh(eng,CYL,0xd9d0b8,W*.18,.09,hl*.3,.08,.12,.08);
  info.hood=pivot;info.engine=eng;info.battery=bat;info.hoodY=hy;info.hoodZ=z0}
function setHood(info,a){if(!info.hood)return;info.hood.rotation.x=a;info.engine.visible=a>.04}

// ---------- الناس ----------
const SKIN=['#c08a5e','#a8744f','#d4a27a','#8d5a3b','#b98058','#9c6a48'],HAIR=['#1d1712','#2b211a','#6e6a66','#3a2c22','#bdb8b0'],
  SHIRT=['#e8e6df','#8fb0cf','#6d7f8c','#9b3b32','#4a5d3f','#cbb994','#3d4a63','#d9cfc0','#7a4f5c','#b7a27c'],PANT=['#2d3340','#46505e','#5c4c3d','#2a2a2a','#6b6656','#3b4656'],
  ABAYA=['#1e1e22','#2f3445','#5b3a3a','#4a4340','#3d3530','#6b5d52'],HIJAB=['#c9a3a3','#2f3445','#e2d6c4','#7d5a6b','#1e1e22','#8a9a7a','#a36b4f'],SHOE=['#1c1a18','#3b2a1e','#4a3b2e'];
const MAN_B=[[0,6],[6,11],[11,17],[17,23],[23,32]],WOM_B=[[0,6],[6,11],[11,17],[17,23],[23,28],[28,32]];
const palCache={};
function palMat(cols,bands){const k=cols.join();if(palCache[k])return palCache[k];const [c,x]=canvas(32,32);
  bands.forEach((b,i)=>{x.fillStyle=cols[i];x.fillRect(0,b[0],32,b[1]-b[0])});
  const t=new THREE.CanvasTexture(c);t.flipY=false;t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;
  return palCache[k]=new THREE.MeshLambertMaterial({map:t,skinning:true})}
const AMAP={man:{walk:'Walk',run:'Run',idle:'Idle',work:'Working',death:'Death',punch:'Punch'},woman:{walk:'Walking',run:'Running',idle:'Idle',work:'PickUp'}};
function makePerson(kind,look={}){
  kind=kind||(Math.random()<.35?'woman':'man');
  const src=ASSETS.people[kind==='woman'?'animated_woman':'animated_man'];
  const inner=THREE.SkeletonUtils.clone(src.scene),sk=look.skin||pick(SKIN);
  const cols=kind==='woman'?[sk,'#1a1410',look.hair||pick(HIJAB),look.top||pick(ABAYA),look.bottom||pick(ABAYA),pick(SHOE)]
                           :[sk,'#1a1410',look.hair||pick(HAIR),look.top||pick(SHIRT),look.bottom||pick(PANT)];
  const mat=palMat(cols,kind==='woman'?WOM_B:MAN_B);
  inner.traverse(o=>{if(o.isMesh){o.material=mat;o.frustumCulled=false}});
  const sc=.387*(look.scale||rnd(.94,1.06));inner.scale.setScalar(sc);inner.rotation.y=Math.PI;
  const g=new THREE.Group();g.add(inner);blob(g,.6,.6);
  const mixer=new THREE.AnimationMixer(inner),A={};
  for(const k in AMAP[kind]){const clip=src.animations.find(a=>a.name===AMAP[kind][k]);if(clip)A[k]=mixer.clipAction(clip)}
  const b=n=>inner.getObjectByName(n);
  g.userData={kind,inner,mixer,A,cur:null,curName:'',pose:'',fall:0,bones:{spine:b('Spine'),la:b('LeftArm'),ra:b('RightArm'),lf:b('LeftForeArm'),rf:b('RightForeArm')}};
  setAnim(g,'idle');mixer.update(Math.random()*2);return g}
function setAnim(p,name,ts=1){const u=p.userData;let a=u.A[name];if(!a){a=u.A.idle;name='idle'}
  a.timeScale=ts;if(u.cur===a)return;
  a.reset();a.setLoop(name==='death'?THREE.LoopOnce:THREE.LoopRepeat);a.clampWhenFinished=true;a.play();
  if(u.cur)u.cur.crossFadeTo(a,.25,false);u.cur=a;u.curName=name}
function updPerson(p,dt,near=true){const u=p.userData;if(!near&&Math.random()<.6)return;
  u.mixer.update(near?dt:dt*2.5);
  if(u.pose==='push'){const b=u.bones;b.spine.rotation.x+=.45;b.ra.rotation.z-=1.2;b.la.rotation.z+=1.2;b.rf.rotation.z-=.25;b.lf.rotation.z+=.25}
  if(u.pose==='kneel'){u.bones.spine.rotation.x+=.6}
  // وقوع الست (مالهاش حركة وقوع)
  const tf=u.fallTo||0;if(u.fall!==tf){u.fall+=clamp(tf-u.fall,-dt*2.5,dt*4);u.inner.rotation.x=-u.fall*1.45;u.inner.position.y=u.fall*.12}}
function personFall(p){const u=p.userData;if(u.A.death){setAnim(p,'death')}else{setAnim(p,'idle');u.fallTo=1}}
function personGetUp(p){const u=p.userData;u.fallTo=0;if(u.A.death){u.A.death.stop();u.cur=null}setAnim(p,'idle')}
