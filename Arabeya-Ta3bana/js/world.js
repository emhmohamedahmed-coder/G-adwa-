// ================= الشارع والمحلات والورش =================
let segs=new Map(), genNext=-2, shops=[], bumps=[], holes=[], lastShop={};
function chooseShop(d){let best=null,ov=0;for(const k in SHOP){const o=d-(lastShop[k]??-SHOP[k].gap*rnd(.3,.8))-SHOP[k].gap;if(o>ov){ov=o;best=k}}return best}
const hexOf=s=>parseInt(s.slice(1),16);

function buildBay(g,s,cz,w,h,fm,ci,type,nm){
  // ورشة بفتحة حقيقية العربية تدخلها
  const X=10.5,d=10,D=7.6,bw=Math.min(6.2,w-1.6),pw=(w-bw)/2,wall=M(hexOf(PAL[ci])),uh=h-3.5;
  if(uh>0){const ug=uvScale(new THREE.BoxGeometry(d,uh,w),(nx,ny)=>nx>.5?[w/4,uh/3.1]:ny>.5?[1,1]:[d/4,uh/3.1]);
    const u=new THREE.Mesh(ug,[fm,fm,M(0xa59d8f),M(0xa59d8f),fm,fm]);u.position.set(s*(X+d/2),3.5+uh/2,cz);g.add(u)}
  for(const sz of [-1,1])box(g,d,3.5,pw,wall,s*(X+d/2),1.75,cz+sz*(bw/2+pw/2));
  box(g,d-D,3.5,bw,wall,s*(X+D+(d-D)/2),1.75,cz);
  box(g,D,.06,bw,0x3a3631,s*(X+D/2),.03,cz);
  for(let k=0;k<5;k++)box(g,rnd(.6,1.6),.01,rnd(.5,1.2),0x24211e,s*(X+rnd(1,D-1)),.065,cz+rnd(-bw/2+.6,bw/2-.6));
  box(g,D,.12,bw,0x2b2825,s*(X+D/2),3.44,cz);
  for(const sz of [-1,1])box(g,D,3.4,.06,0x5b544c,s*(X+D/2),1.7,cz+sz*(bw/2-.03));
  const tb=mesh(g,UP,toolMat,s*(X+D-.03),1.7,cz,bw*.7,1.3,1);tb.rotation.y=-s*Math.PI/2;
  box(g,.8,.9,2.2,0x6b4a2e,s*(X+D-.5),.45,cz-bw/2+1.4);box(g,.85,.06,2.3,0x4a3a2a,s*(X+D-.5),.92,cz-bw/2+1.4);
  for(let k=0;k<2;k++)mesh(g,CYL,pick([0x2a62a8,0xb0352a,0x3a6b3a]),s*(X+D-.55),.45,cz+bw/2-.6-k*.7,.55,.9,.55);
  mesh(g,SPH,EM(0xfff1c4),s*(X+D/2),2.9,cz,.12,.14,.12);box(g,.02,.45,.02,0x222222,s*(X+D/2),3.15,cz);
  if(type==='tire')for(let k=0;k<7;k++){const t=mesh(g,WHEEL,0x1d1d1d,s*(X+.7),.12+(k%4)*.24,cz-bw/2+.5+Math.floor(k/4)*.7,2.6,1.7,1.7);t.rotation.z=Math.PI/2}
  if(type==='elec')for(let k=0;k<4;k++)box(g,.35,.24,.5,0x1b1b1b,s*(X+D-1.3),.12+k*.25,cz+bw/2-.4);
  if(type==='smith')box(g,.5,1.1,.5,0x3a6b3a,s*(X+D-1.4),.55,cz+bw/2-.5);
  box(g,.2,1.05,bw+.4,0x3d3a36,s*(X-.12),4.05,cz);const sg=mesh(g,UP,signMat(nm,SHOP[type].bg,SHOP[type].fg),s*(X-.23),4.05,cz,bw+.2,.95,1);sg.rotation.y=-s*Math.PI/2;
  box(g,.16,.5,bw,0x8e9294,s*(X-.06),3.25,cz);
  return {x:s*(X+D*.52),D,bw}}

function buildSeg(i){
  const g=new THREE.Group(),z0=-i*SEG,zc=z0-SEG/2;
  mesh(g,roadGeo,0x4b4945,0,-.05,zc);
  for(let k=0;k<ri(2,5);k++)box(g,rnd(1.5,4),.012,rnd(1.5,6),pick([0x57544f,0x403e3b,0x5e5a53]),rnd(-6.5,6.5),.006,zc+rnd(-18,18));
  mesh(g,medGeo,[MED,MED,M(0xb5aa95),M(0xb5aa95),MED,MED],0,.12,zc);
  for(const x of [-3.7,3.7]){const l=mesh(g,laneGeo,laneMat,x,.015,zc);l.rotation.x=-Math.PI/2}
  for(const s of [1,-1]){
    mesh(g,curbGeo,CURB,s*7.34,.11,zc);
    box(g,2.9,.2,SEG,0xcbbd9f,s*8.95,.1,zc);
    for(let k=0;k<6;k++)box(g,rnd(.6,1.4),.012,rnd(.6,1.4),pick([0xb8aa8c,0xd8cbad,0xa89a7c]),s*rnd(7.8,10),.205,zc+rnd(-19,19));
    for(const lz of [z0-8,z0-28]){box(g,.13,5.6,.13,0x5b5b55,s*7.75,2.8,lz);box(g,1.5,.08,.08,0x5b5b55,s*7.05,5.55,lz);box(g,.45,.14,.28,0xf0e6c0,s*6.4,5.48,lz)}
    if(Math.random()<.5){const tz=zc+rnd(-15,15);box(g,.26,1.7,.26,0x6b4f35,s*8.2,.95,tz);const c=mesh(g,ICO,0x4f7d3a,s*8.2,2.5,tz,1.3,1.1,1.3);c.rotation.y=Math.random()*3}
    if(Math.random()<.3)for(let k=0;k<ri(2,4);k++)mesh(g,ICO,pick([0x3d3a35,0x5a4f3f,0x6b6b5f]),s*rnd(7.9,8.6),.15,zc+rnd(-18,18)+k*.6,.45,.35,.45);
    let zz=z0;
    while(zz>z0-SEG+3){
      let w=Math.min(rnd(8,13),zz-(z0-SEG));const dist=-(zz-w/2);let type=null;
      if(s===1&&i>=0)type=chooseShop(dist);
      if(type&&type!=='fuel'&&w<8.5){w=Math.min(9.5,zz-(z0-SEG));if(w<8.5)type=null}
      const cz=zz-w/2,d=10,X=s*10.5;zz-=w;
      if(type==='fuel'){
        lastShop.fuel=dist;box(g,11,.06,w,0x9a958b,s*16,.03,cz);
        box(g,7,.35,Math.min(9,w-1),0xf2f2ee,s*16,4.6,cz);box(g,7.04,.4,.1,0xd7263d,s*16,4.6,cz-Math.min(9,w-1)/2);
        for(const [px,pz] of [[13.5,-3],[18.5,-3],[13.5,3],[18.5,3]])box(g,.3,4.4,.3,0xdcdcd5,s*px,2.2,cz+pz*Math.min(1,(w-1)/9));
        for(const pz of [-1.8,1.8]){box(g,.7,1.6,.5,0xd7263d,s*15.5,.8,cz+pz);box(g,.72,.4,.52,0xf2f2ee,s*15.5,1.3,cz+pz)}
        box(g,.25,7,.25,0x5b5b55,s*11,3.5,cz-w/2+1);const sg=mesh(g,UP,signMat('بنزينة','#d7263d','#ffffff'),s*10.85,6.4,cz-w/2+1,2.8,1.1,1);sg.rotation.y=-s*Math.PI/2;
        shops.push({type:'fuel',z:cz,name:'بنزينة',seg:i});continue}
      const fl=ri(3,8),h=fl*3.1,ci=ri(0,PAL.length-1),vi=ri(0,2),fm=facMat(ci,vi);
      if(type){lastShop[type]=dist;const nm=pick(SHOP[type].names);const bay=buildBay(g,s,cz,w,h,fm,ci,type,nm);shops.push({type,z:cz,name:nm,seg:i,bay});}
      else{
        const bg=uvScale(new THREE.BoxGeometry(d,h,w),(nx,ny)=>nx>.5?[w/4,h/3.1]:ny>.5?[1,1]:[d/4,h/3.1]);
        const b=new THREE.Mesh(bg,[fm,fm,M(0xa59d8f),M(0xa59d8f),fm,fm]);b.position.set(s*(10.5+d/2),h/2,cz);g.add(b);
        if(Math.random()<.75){const o=pick(OTHER);box(g,.12,2.7,w*.8,0x2a2622,X-s*.05,1.35,cz);box(g,.16,.9,w*.8,0x8e9294,X-s*.08,2.3,cz);
          box(g,.16,1.05,w*.88,0x3d3a36,X-s*.12,3.35,cz);const sg=mesh(g,UP,signMat(o[0],o[1],o[2]),X-s*.22,3.35,cz,w*.84,.95,1);sg.rotation.y=-s*Math.PI/2;
          if(Math.random()<.5)box(g,1.3,.07,w*.8,pick([0xd7263d,0x2f8f4e,0x2a62a8,0xffc928]),X-s*.7,2.85,cz)}
        else box(g,.12,2.3,1.3,0x5a3d26,X-s*.05,1.15,cz+rnd(-w/4,w/4))}
      for(let f=2;f<fl;f++)if(Math.random()<.35){const bz=cz+rnd(-w/2+1.5,w/2-1.5),by=f*3.1;box(g,1.1,.12,2.4,0xb7ad9a,X-s*.55,by,bz);box(g,.06,.9,2.4,0x3d3a36,X-s*1.08,by+.5,bz);
        if(Math.random()<.4)for(let q=0;q<3;q++)box(g,.03,rnd(.35,.6),.35,hexOf(pick(SHIRT)),X-s*1.12,by+.65,bz-.8+q*.55)}
      for(let q=0;q<ri(1,3);q++)mesh(g,CYL,0x2b2b2b,s*rnd(11.5,19),h+.6,cz+rnd(-w/2+1,w/2-1),1,1.2,1);
      if(Math.random()<.55)for(const cz2 of [cz-w/2+.4,cz+w/2-.4])box(g,.22,rnd(.8,1.6),.22,0x9a948a,s*10.8,h+.6,cz2);
      if(Math.random()<.4)box(g,.08,.7,.7,0xdcdcd5,s*rnd(12,18),h+.5,cz+rnd(-2,2)).rotation.z=.5;
    }
    if(s===1&&Math.random()<.3){const kz=zc+rnd(-12,12);box(g,1.5,2.1,1.8,0x2f8f4e,8.9,1.05,kz);box(g,1.9,.08,2.2,0xd7263d,8.6,2.2,kz);
      box(g,.08,1.2,.8,0xc0392b,8.13,.9,kz+.3);const ks=mesh(g,UP,signMat('كشك','#ffc928','#25170c'),8.12,1.75,kz-.3,.8,.32,1);ks.rotation.y=-Math.PI/2}
  }
  if(i>=0&&Math.random()<.4){const bz=zc+rnd(-15,15);box(g,6.3,.14,.7,Math.random()<.4?MED:M(0x3d3b38),3.85,.07,bz);bumps.push({z:bz,seg:i})}
  if(i>=0)for(let k=0;k<ri(0,2);k++){const hx=rnd(1.4,6.2),hz=zc+rnd(-18,18);box(g,rnd(.9,1.3),.016,rnd(.7,1),0x262422,hx,.012,hz);holes.push({x:hx,z:hz,seg:i})}
  for(let k=0;k<ri(0,3);k++){const c=carModel(pick(['sedan','sedan','suv','taxi']),pick([0xffffff,0x2b2b2b,0x8c1c13,0x6b7a86,0xd6cfc0,0x2e4a6b]),[1.1,1.08,1.6]);c.g.position.set(-6.25,0,zc+rnd(-17,17));g.add(c.g)}
  const m=merge(g);disposeGroup(g);scene.add(m);return m}
function ensureSegments(){const ci=Math.floor(-P.z/SEG);
  while(genNext<=ci+AHEAD){segs.set(genNext,buildSeg(genNext));genNext++}
  for(const [i,g] of segs)if(i<ci-2&&!(R&&R.shop&&R.shop.seg===i)){scene.remove(g);disposeGroup(g);segs.delete(i)}
  const minSeg=ci-2;shops=shops.filter(s=>s.seg>=minSeg);bumps=bumps.filter(s=>s.seg>=minSeg);holes=holes.filter(s=>s.seg>=minSeg)}
function resetWorld(){for(const [,g] of segs){scene.remove(g);disposeGroup(g)}segs.clear();genNext=-2;shops=[];bumps=[];holes=[];lastShop={}}
function findShop(type){let b=null;for(const s of shops)if(s.type===type&&s.z<P.z-6&&(!b||s.z>b.z))b=s;return b}
