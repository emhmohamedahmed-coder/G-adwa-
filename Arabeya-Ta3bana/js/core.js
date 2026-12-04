// ================= أدوات وأساس المشهد =================
const $=s=>document.querySelector(s);
const rnd=(a,b)=>a+Math.random()*(b-a), ri=(a,b)=>Math.floor(rnd(a,b+1)), pick=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const fmt=n=>Math.round(n).toLocaleString('ar-EG');
const fmt2=n=>n.toLocaleString('ar-EG',{minimumFractionDigits:2,maximumFractionDigits:2});
const isTouch=matchMedia('(pointer:coarse)').matches;
if(isTouch)document.body.classList.add('touch');
addEventListener('touchstart',()=>document.body.classList.add('touch'),{once:true,passive:true});

const renderer=new THREE.WebGLRenderer({canvas:$('#cv'),antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,isTouch?1.5:2));
const scene=new THREE.Scene(), SKY=0xe8d3a9;
scene.background=new THREE.Color(SKY);scene.fog=new THREE.Fog(SKY,70,AHEAD*SEG-20);
const cam=new THREE.PerspectiveCamera(60,1,.1,420);
scene.add(new THREE.HemisphereLight(0xfff3dc,0x8a785c,.85));
const sun=new THREE.DirectionalLight(0xffe1ad,.8);sun.position.set(-40,70,25);scene.add(sun);
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?74:58;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

const UB=new THREE.BoxGeometry(1,1,1), UP=new THREE.PlaneGeometry(1,1);
const WHEEL=new THREE.CylinderGeometry(.31,.31,.22,12).rotateZ(Math.PI/2);
const CYL=new THREE.CylinderGeometry(.5,.5,1,10), ICO=new THREE.IcosahedronGeometry(1,0), SPH=new THREE.SphereGeometry(1,12,10);
const SHARED=new Set([UB,UP,WHEEL,CYL,ICO,SPH]);
const mats={};
const M=c=>mats[c]||(mats[c]=new THREE.MeshLambertMaterial({color:c}));
const EM=c=>mats['e'+c]||(mats['e'+c]=new THREE.MeshBasicMaterial({color:c}));
function box(p,w,h,d,c,x,y,z){const m=new THREE.Mesh(UB,typeof c==='number'?M(c):c);m.scale.set(w,h,d);m.position.set(x,y,z);p.add(m);return m}
function mesh(p,geo,c,x,y,z,sx=1,sy=1,sz=1){const m=new THREE.Mesh(geo,typeof c==='number'?M(c):c);m.position.set(x,y,z);m.scale.set(sx,sy,sz);p.add(m);return m}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]}
function uvScale(g,f){const uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<uv.count;i++){const s=f(Math.abs(n.getX(i)),Math.abs(n.getY(i)),Math.abs(n.getZ(i)));uv.setXY(i,uv.getX(i)*s[0],uv.getY(i)*s[1])}return g}

// دمج المجسمات الثابتة في عدد قليل من القطع عشان الموبايل
function merge(src){
  src.updateMatrixWorld(true);const by=new Map();
  src.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh)return;const ms=Array.isArray(o.material)?o.material:[o.material];
    const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);
    const grs=g.groups.length?g.groups:[{start:0,count:g.attributes.position.count,materialIndex:0}];
    for(const gr of grs){const m=Array.isArray(o.material)?ms[gr.materialIndex]:o.material;if(!by.has(m))by.set(m,{p:[],n:[],u:[]});const b=by.get(m);
      const P=g.attributes.position.array,N=g.attributes.normal.array,U=g.attributes.uv?g.attributes.uv.array:null;
      for(let i=gr.start;i<gr.start+gr.count;i++){b.p.push(P[i*3],P[i*3+1],P[i*3+2]);b.n.push(N[i*3],N[i*3+1],N[i*3+2]);if(U)b.u.push(U[i*2],U[i*2+1]);else b.u.push(0,0)}}
    g.dispose()});
  const out=new THREE.Group();
  by.forEach((b,m)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));g.computeBoundingSphere();out.add(new THREE.Mesh(g,m))});
  return out}
function disposeGroup(g){g.traverse(o=>{if(o.isMesh&&o.geometry&&!SHARED.has(o.geometry)&&!o.userData.keep)o.geometry.dispose()})}

// ---------- خامات مرسومة ----------
const TEX={};
function signMat(text,bg,fg){const k=text+bg+fg;if(TEX[k])return TEX[k];const [c,x]=canvas(512,128);
  x.fillStyle=bg;x.fillRect(0,0,512,128);x.strokeStyle=fg;x.lineWidth=7;x.strokeRect(10,10,492,108);
  x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';x.direction='rtl';let s=62;
  do{x.font=`${s}px Lalezar, Cairo, sans-serif`;s-=4}while(x.measureText(text).width>460&&s>22);
  x.fillText(text,256,70);x.fillStyle='rgba(60,40,20,.12)';for(let i=0;i<40;i++)x.fillRect(Math.random()*512,Math.random()*128,rnd(4,30),rnd(1,3));
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;return TEX[k]=new THREE.MeshLambertMaterial({map:t})}
const PAL=['#d8c39b','#c9a57a','#e3d3b2','#b98f6e','#cfc7b8','#d9b48f','#a9927a','#e6c9a0','#c2b49a','#d4a98a'];
const FAC={};
function facMat(ci,vi){const k=ci+'_'+vi;if(FAC[k])return FAC[k];const [c,x]=canvas(128,128);const base=PAL[ci];
  x.fillStyle=base;x.fillRect(0,0,128,128);
  const g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'rgba(70,45,20,0)');g.addColorStop(1,'rgba(70,45,20,.2)');x.fillStyle=g;x.fillRect(0,0,128,128);
  x.fillStyle='rgba(0,0,0,.13)';x.fillRect(0,120,128,8);x.fillStyle='rgba(255,255,255,.28)';x.fillRect(28,24,72,78);
  if(vi===1){x.fillStyle='#6b4a2e';x.fillRect(33,29,62,68);x.fillStyle='rgba(0,0,0,.28)';for(let y=33;y<96;y+=6)x.fillRect(33,y,62,2)}
  else{x.fillStyle='#2d2a27';x.fillRect(33,29,62,68);x.fillStyle='rgba(150,180,200,.22)';x.fillRect(35,31,27,32);x.fillStyle=base;x.fillRect(62,29,4,68)}
  if(vi===2){x.fillStyle='#dcdcd5';x.fillRect(66,72,34,20);x.fillStyle='#9a9a94';for(let y=76;y<90;y+=4)x.fillRect(70,y,26,2)}
  for(let i=0;i<6;i++){x.fillStyle='rgba(60,40,20,.08)';x.fillRect(Math.random()*128,Math.random()*128,rnd(2,6),rnd(10,40))}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return FAC[k]=new THREE.MeshLambertMaterial({map:t})}
function stripeMat(a,b){const [c,x]=canvas(64,16);x.fillStyle=a;x.fillRect(0,0,64,16);x.fillStyle=b;x.fillRect(0,0,32,16);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return new THREE.MeshLambertMaterial({map:t})}
const MED=stripeMat('#f2c200','#1f1d1b'), CURB=stripeMat('#e9e4d8','#2a2724');
const laneMat=(()=>{const [c,x]=canvas(16,64);x.fillStyle='rgba(236,230,214,.85)';x.fillRect(0,0,16,26);
  x.globalCompositeOperation='destination-out';for(let i=0;i<30;i++)x.fillRect(Math.random()*16,Math.random()*26,rnd(1,5),rnd(1,4));
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return new THREE.MeshLambertMaterial({map:t,transparent:true,depthWrite:false})})();
const blobMat=(()=>{const [c,x]=canvas(64,64);const g=x.createRadialGradient(32,32,4,32,32,31);g.addColorStop(0,'rgba(0,0,0,.45)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
  return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false})})();
const toolMat=(()=>{const [c,x]=canvas(128,64);x.fillStyle='#6b5a44';x.fillRect(0,0,128,64);x.fillStyle='rgba(0,0,0,.25)';for(let i=0;i<128;i+=8)x.fillRect(i,0,1,64);
  const cols=['#9aa0a6','#c0392b','#2a62a8','#e0b030','#7a7a7a'];for(let i=0;i<14;i++){x.fillStyle=pick(cols);const tx=6+i*8.5;x.fillRect(tx,8+Math.random()*8,3,rnd(18,40))}
  return new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(c)})})();
const roadGeo=new THREE.BoxGeometry(14.4,.1,SEG);
const medGeo=uvScale(new THREE.BoxGeometry(.8,.24,SEG),(nx,ny)=>nx>.5?[SEG/1.2,1]:ny>.5?[1,SEG/1.2]:[1,1]);
const curbGeo=uvScale(new THREE.BoxGeometry(.28,.22,SEG),(nx,ny)=>nx>.5?[SEG/1.2,1]:ny>.5?[1,SEG/1.2]:[1,1]);
const laneGeo=uvScale(new THREE.PlaneGeometry(.16,SEG),()=>[1,SEG/6]);
function blob(p,w,l,x=0,z=0){const m=new THREE.Mesh(UP,blobMat);m.rotation.x=-Math.PI/2;m.scale.set(w*1.5,l*1.25,1);m.position.set(x,.03,z);p.add(m);return m}
