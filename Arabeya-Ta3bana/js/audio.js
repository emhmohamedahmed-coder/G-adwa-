// ================= الأصوات (كلها متولّدة بالكود) =================
const AU={C:null,muted:false,master:null,eng:null,horn:null,siren:null,noiseBuf:null,amb:null};
function audioInit(){
  if(AU.C){AU.C.resume&&AU.C.resume();return}
  try{const C=new (window.AudioContext||window.webkitAudioContext)();AU.C=C;
    const comp=C.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(C.destination);
    AU.master=C.createGain();AU.master.gain.value=.9;AU.master.connect(comp);
    // ضوضاء جاهزة
    const nb=C.createBuffer(1,C.sampleRate*2,C.sampleRate),d=nb.getChannelData(0);let b=0;
    for(let i=0;i<d.length;i++){const w=Math.random()*2-1;b=(b+.02*w)/1.02;d[i]=w*.5+b*3}AU.noiseBuf=nb;
    buildEngine();buildAmbience()}catch(e){AU.C=null}}
function noiseSrc(){const s=AU.C.createBufferSource();s.buffer=AU.noiseBuf;s.loop=true;s.start();return s}
function shaper(k){const C=AU.C,s=C.createWaveShaper(),n=1024,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i*2/n-1;c[i]=(1+k)*x/(1+k*Math.abs(x))}s.curve=c;return s}

// الماتور: نبضات احتراق ٤ سلندر + رنّة الشكمان + هوا
function buildEngine(){const C=AU.C;
  const n=40,re=new Float32Array(n),im=new Float32Array(n);
  for(let k=1;k<n;k++){im[k]=(k%2?1:.55)*Math.pow(k,-.85)*(.6+Math.random()*.8);re[k]=(Math.random()-.5)*.3/k}
  const wave=C.createPeriodicWave(re,im);
  const fire=C.createOscillator();fire.setPeriodicWave(wave);
  const sub=C.createOscillator();sub.type='triangle';
  const dist=shaper(6),lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=500;lp.Q.value=2.5;
  const reso=C.createBiquadFilter();reso.type='peaking';reso.frequency.value=180;reso.Q.value=3;reso.gain.value=8;
  const fireG=C.createGain();fireG.gain.value=.55;const subG=C.createGain();subG.gain.value=.35;
  fire.connect(fireG);fireG.connect(dist);sub.connect(subG);subG.connect(dist);dist.connect(reso);reso.connect(lp);
  // هوا وشفط معدّل على نبض الاحتراق
  const nz=noiseSrc(),bp=C.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1200;bp.Q.value=.8;
  const am=C.createGain();am.gain.value=0;const amOsc=C.createOscillator();amOsc.type='square';const amDepth=C.createGain();amDepth.gain.value=.05;
  amOsc.connect(amDepth);amDepth.connect(am.gain);nz.connect(bp);bp.connect(am);
  const out=C.createGain();out.gain.value=0;lp.connect(out);am.connect(out);out.connect(AU.master);
  // رعشة الماتور القديم
  const wob=C.createOscillator();wob.frequency.value=4.3;const wobG=C.createGain();wobG.gain.value=1.2;wob.connect(wobG);wobG.connect(fire.frequency);wobG.connect(sub.frequency);
  fire.start();sub.start();amOsc.start();wob.start();
  AU.eng={fire,sub,lp,out,am,amOsc,amDepth,bp,wobG,rpm:0,miss:0}}
// rpm، دواسة البنزين، هل فيه عطل بيرعش، الشكمان مخروم
function engineSound(on,rpm,thr,rough,exhaust){const E=AU.eng;if(!E)return;const C=AU.C,t=C.currentTime;
  const f=Math.max(8,rpm/60*2);
  E.fire.frequency.setTargetAtTime(f,t,.04);E.sub.frequency.setTargetAtTime(f/2,t,.04);E.amOsc.frequency.setTargetAtTime(f,t,.04);
  E.lp.frequency.setTargetAtTime(280+thr*1400+rpm*.18+(exhaust?1400:0),t,.08);
  E.bp.frequency.setTargetAtTime(700+rpm*.35,t,.1);E.amDepth.gain.setTargetAtTime(.04+thr*.1+(exhaust?.15:0),t,.1);
  E.wobG.gain.setTargetAtTime(rough?6:1.2,t,.2);
  let vol=on&&!AU.muted?.16+thr*.12+rpm/9000*.1:0;
  if(on&&rough&&Math.random()<.08)vol*=.25; // الماتور بيفوّت
  E.out.gain.setTargetAtTime(vol,t,.05)}
// المارش: بيلف وبعدين يدور (أو لا)
function starterSound(catches){if(!AU.C||AU.muted)return;const C=AU.C,t=C.currentTime;
  const o=C.createOscillator();o.type='sawtooth';o.frequency.value=11;const w=C.createOscillator();w.type='square';w.frequency.value=280;
  const lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=600;const g=C.createGain(),wg=C.createGain();
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.35,t+.05);g.gain.setValueAtTime(.35,t+.9);g.gain.linearRampToValueAtTime(0,t+1);
  wg.gain.setValueAtTime(.03,t);wg.gain.linearRampToValueAtTime(0,t+1);
  o.connect(lp);lp.connect(g);w.connect(wg);wg.connect(g);g.connect(AU.master);o.start(t);w.start(t);o.stop(t+1.05);w.stop(t+1.05)}
// كلاكس حقيقي بنغمتين، بيفضل شغال طول ما انت ضاغط
function hornOn(vol=.22){if(!AU.C||AU.muted||AU.horn)return;const C=AU.C,t=C.currentTime;
  const g=C.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.015);
  const bp=C.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1700;bp.Q.value=.7;const sh=shaper(3);
  const os=[412,518].map(f=>{const o=C.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(sh);o.start(t);return o});
  sh.connect(bp);bp.connect(g);g.connect(AU.master);AU.horn={g,os}}
function hornOff(){const h=AU.horn;if(!h)return;const t=AU.C.currentTime;h.g.gain.setTargetAtTime(0,t,.02);h.os.forEach(o=>o.stop(t+.12));AU.horn=null}
function hornBeep(ms=350,vol=.22){hornOn(vol);setTimeout(hornOff,ms)}
// كلاكسات بعيدة من العربيات التانية
function farHorn(dist){if(!AU.C||AU.muted)return;const C=AU.C,t=C.currentTime,v=clamp(.12-dist*.003,.015,.12),d=rnd(.15,.5);
  const g=C.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.02);g.gain.setValueAtTime(v,t+d);g.gain.linearRampToValueAtTime(0,t+d+.05);
  const bp=C.createBiquadFilter();bp.type='bandpass';bp.frequency.value=rnd(900,1800);const base=pick([330,370,415,440,494]);
  [base,base*1.26].forEach(f=>{const o=C.createOscillator();o.type='sawtooth';o.frequency.value=f;o.connect(bp);o.start(t);o.stop(t+d+.08)});
  bp.connect(g);g.connect(AU.master);if(Math.random()<.35)setTimeout(()=>farHorn(dist),d*1000+120)}
// صفارة البوليس
function sirenOn(){if(!AU.C||AU.muted||AU.siren)return;const C=AU.C,t=C.currentTime;const o=C.createOscillator();o.type='square';o.frequency.value=900;
  const l=C.createOscillator();l.frequency.value=.55;const lg=C.createGain();lg.gain.value=380;l.connect(lg);lg.connect(o.frequency);
  const lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2200;const g=C.createGain();g.gain.value=0;g.gain.linearRampToValueAtTime(.09,t+.5);
  o.connect(lp);lp.connect(g);g.connect(AU.master);o.start();l.start();AU.siren={o,l,g}}
function sirenOff(){const s=AU.siren;if(!s)return;const t=AU.C.currentTime;s.g.gain.setTargetAtTime(0,t,.2);s.o.stop(t+1);s.l.stop(t+1);AU.siren=null}
// خبطة / صريخ كاوتش / عِدّة الميكانيكي
function burst(dur,f,q,vol,decay=true){if(!AU.C||AU.muted)return;const C=AU.C,t=C.currentTime,s=C.createBufferSource();s.buffer=AU.noiseBuf;
  const bp=C.createBiquadFilter();bp.type='bandpass';bp.frequency.value=f;bp.Q.value=q;const g=C.createGain();g.gain.setValueAtTime(vol,t);
  if(decay)g.gain.exponentialRampToValueAtTime(.001,t+dur);else g.gain.setValueAtTime(0,t+dur);s.connect(bp);bp.connect(g);g.connect(AU.master);s.start(t,Math.random());s.stop(t+dur+.05)}
function tone(fs,dur,vol,type='sine',slide){if(!AU.C||AU.muted)return;const C=AU.C,t=C.currentTime;fs.forEach(fr=>{const o=C.createOscillator(),g=C.createGain();o.type=type;o.frequency.setValueAtTime(fr,t);if(slide)o.frequency.exponentialRampToValueAtTime(fr*slide,t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(AU.master);o.start(t);o.stop(t+dur+.02)})}
const sCrash=()=>{burst(.6,500,.6,.9);tone([70],.5,.6,'sine',.5)};
const sThud=()=>{tone([65],.28,.5,'sine',.6);burst(.12,300,1,.3)};
const sBump=()=>{tone([55],.3,.55,'sine',.7);burst(.2,180,1,.35)};
const sClank=()=>{tone([rnd(1400,2600),rnd(3000,4200)],.18,.06,'triangle')};
const sWeld=()=>burst(.25,3500,2,.18);
const sCash=()=>tone([1300,1700],.1,.05,'triangle');
const sScreech=()=>burst(.5,2600,8,.25);
const sCough=()=>{burst(.3,400,1.5,.4);tone([45],.3,.3,'sawtooth',.6)};
// زحمة الشارع من بعيد
function buildAmbience(){const C=AU.C,n=noiseSrc(),lp=C.createBiquadFilter();lp.type='lowpass';lp.frequency.value=260;const g=C.createGain();g.gain.value=.07;n.connect(lp);lp.connect(g);g.connect(AU.master);AU.amb=g}
function setMute(m){AU.muted=m;if(AU.master)AU.master.gain.setTargetAtTime(m?0:.9,AU.C.currentTime,.05);if(m){hornOff();sirenOff()}}
