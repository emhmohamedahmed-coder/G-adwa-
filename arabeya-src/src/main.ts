// ================= نقطة البداية =================
import * as THREE from 'three';
import { Engine } from './render/engine';
import { setAnisotropy } from './render/materials';
import { Game } from './game/controller';
import { settings } from './game/meta';
import { $ } from './ui/dom';

async function boot(): Promise<void> {
  const bar = $('#loadBar'), msg = $('#loadMsg');
  let engine: Engine;
  try {
    engine = new Engine($<HTMLCanvasElement>('#cv'), settings.quality);
  } catch {
    msg.textContent = 'الجهاز ده مش بيدعم WebGL.. جرّب متصفح تاني (كروم أو سفاري) 🙏';
    return;
  }
  setAnisotropy(Math.min(8, engine.renderer.capabilities.getMaxAnisotropy()));

  // الخطوط لازم تتحمل قبل ما نرسم لافتات المحلات
  const fonts = Promise.race([
    Promise.all([document.fonts.load('40px Lalezar'), document.fonts.load('16px Cairo')]),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
  const textures = new Promise<void>((resolve) => {
    const m = THREE.DefaultLoadingManager;
    m.onProgress = (_u, loaded, total) => { bar.style.width = `${Math.round((loaded / total) * 100)}%`; };
    m.onLoad = () => resolve();
    m.onError = () => { /* الخامة الناقصة بتظهر رمادي بس اللعبة تكمل */ };
    setTimeout(resolve, 12000);
  });
  await fonts;
  msg.textContent = 'بنرصّ الشارع...';
  const game = new Game(engine);
  game.showMenu();
  if (new URLSearchParams(location.search).has('debug')) (window as unknown as { game: Game }).game = game;
  // نرسم فريم عشان الخامات تبدأ تتحمل وتترفع على كارت الشاشة
  engine.render();
  await textures;
  engine.renderer.compile(engine.scene, engine.camera);
  bar.style.width = '100%';
  $('#loading').hidden = true;

  let last = performance.now();
  let errors = 0;
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    const ms = now - last;
    last = now;
    const dt = Math.min(0.05, ms / 1000);
    // أي خطأ في فريم ميوقفش اللعبة كلها
    try {
      game.frame(dt);
      engine.render();
      engine.adapt(ms);
    } catch (e) {
      if (errors++ < 5) console.error(e);
    }
  };
  requestAnimationFrame(loop);
}

void boot();
