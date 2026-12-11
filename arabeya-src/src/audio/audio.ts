// ================= الصوت: ماتور حقيقي بيتغير مع اللفات + مؤثرات متولّدة =================
const SND = import.meta.env.BASE_URL + 'assets/snd/';
type Clip = 'engine' | 'start' | 'horn' | 'doorOpen' | 'doorClose' | 'hoodOpen' | 'hoodClose' | 'brake';
const FILES: Record<Clip, string> = {
  engine: 'engine_main.mp3', start: 'Car_Engine_Start_Up.mp3', horn: 'Car_Horn.mp3', doorOpen: 'Car_Door_Open.mp3',
  doorClose: 'Car_Door_Close.mp3', hoodOpen: 'Car_Hood_Open.mp3', hoodClose: 'Car_Hood_Close.mp3', brake: 'Car_Parking_Brake.mp3',
};

export class Audio {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private buffers = new Map<Clip, AudioBuffer>();
  private engineSrc: AudioBufferSourceNode | null = null;
  private engineGain!: GainNode;
  private engineFilter!: BiquadFilterNode;
  private hornSrc: AudioBufferSourceNode | null = null;
  private noise: AudioBuffer | null = null;
  muted = false;

  /** لازم يتنادى من ضغطة المستخدم (سياسة المتصفحات) */
  async init(): Promise<void> {
    if (this.ctx) { if (this.ctx.state === 'suspended') await this.ctx.resume(); return; }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = (this.ctx = new Ctx());
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    this.master.connect(ctx.destination);
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 2200;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineFilter.connect(this.engineGain).connect(this.master);
    const n = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = n;
    await Promise.all((Object.keys(FILES) as Clip[]).map(async (k) => {
      try {
        const res = await fetch(SND + FILES[k]);
        this.buffers.set(k, await ctx.decodeAudioData(await res.arrayBuffer()));
      } catch { /* لو الصوت ماتحمّلش اللعبة تكمل عادي */ }
    }));
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }

  /** صوت الماتور: rpm بالنسبة للريدلاين، والدواسة، وهل الشكمان واقع */
  engine(running: boolean, rpmFrac: number, throttle: number, noisy: boolean): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const buf = this.buffers.get('engine');
    if (running && buf && !this.engineSrc) {
      const src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      src.connect(this.engineFilter);
      src.start();
      this.engineSrc = src;
    }
    if (!running && this.engineSrc) {
      const src = this.engineSrc;
      this.engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      setTimeout(() => { try { src.stop(); } catch { /* اتقفل خلاص */ } }, 400);
      this.engineSrc = null;
      return;
    }
    if (!this.engineSrc) return;
    const t = ctx.currentTime;
    this.engineSrc.playbackRate.setTargetAtTime(0.55 + rpmFrac * 1.35, t, 0.06);
    this.engineGain.gain.setTargetAtTime((0.28 + throttle * 0.3) * (noisy ? 1.6 : 1), t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(noisy ? 6000 : 900 + throttle * 1800 + rpmFrac * 1200, t, 0.1);
  }

  play(name: Clip, vol = 1): void {
    const ctx = this.ctx, buf = this.buffers.get(name);
    if (!ctx || !buf) return;
    const src = ctx.createBufferSource();
    const g = ctx.createGain();
    g.gain.value = vol;
    src.buffer = buf;
    src.connect(g).connect(this.master);
    src.start();
  }

  hornOn(): void {
    const ctx = this.ctx, buf = this.buffers.get('horn');
    if (!ctx || !buf || this.hornSrc) return;
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true; src.loopStart = 0.05; src.loopEnd = Math.max(0.1, buf.duration - 0.05);
    src.connect(this.master);
    src.start();
    this.hornSrc = src;
  }
  hornOff(): void { try { this.hornSrc?.stop(); } catch { /* */ } this.hornSrc = null; }

  // -------- مؤثرات متولدة (من غير ملفات) --------
  private tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.25, when = 0, slide = 0): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  private burst(dur: number, freq: number, vol = 0.5, when = 0): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise) return;
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = this.noise; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  }

  fx(name: 'cash' | 'crash' | 'start' | 'fail' | 'thud' | 'wrench' | 'pump' | 'cough' | 'fanfare' | 'click'): void {
    switch (name) {
      case 'cash': this.tone(1320, 0.09, 'square', 0.08); this.tone(1760, 0.18, 'square', 0.08, 0.08); break;
      case 'crash': this.burst(0.5, 1800, 0.9); this.tone(90, 0.3, 'sawtooth', 0.3, 0, -40); break;
      case 'thud': this.burst(0.18, 400, 0.8); break;
      case 'start': this.play('start', 0.9); break;
      case 'fail': [392, 370, 349, 311].forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.18, i * 0.28, -10)); break;
      case 'wrench': this.tone(2400, 0.05, 'square', 0.06); this.tone(2900, 0.05, 'square', 0.05, 0.07); break;
      case 'pump': this.burst(1.2, 700, 0.15); break;
      case 'cough': [0, 0.22, 0.5].forEach((w) => this.burst(0.16, 500, 0.5, w)); break;
      case 'fanfare': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.15, i * 0.12)); break;
      case 'click': this.tone(900, 0.03, 'square', 0.05); break;
    }
  }
}
