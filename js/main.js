import { Game } from './game.js';
import { Renderer as Renderer2D } from './render.js';
import { Renderer3D } from './render3d.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { DIFFICULTY } from './config.js';
import { storage, fmtTime } from './util.js';

const $ = (id) => document.getElementById(id);
const app = $('app');
let canvas = $('game');

const audio = new Sfx();
let renderer;
try {
  renderer = new Renderer3D(canvas, $('fx'), $('labels'));
} catch (err) {
  // WebGL yoksa oyun 2D görünümle devam eder
  console.warn('3D görünüm başlatılamadı, 2D görünüme geçiliyor.', err);
  const flat = canvas.cloneNode(false);
  canvas.replaceWith(flat);
  canvas = flat;
  $('fx').hidden = true;
  renderer = new Renderer2D(canvas);
}
const hud = new Hud(audio);
const input = new Input(canvas, app, $('joy'), $('joyKnob'));
const game = new Game({ hud, audio, input, renderer });
window.__ebk = game; // hata ayıklama ve test için

let diff = storage.get('ebk-diff', 'normal');
if (!DIFFICULTY[diff]) diff = 'normal';

function markDiff() {
  for (const b of document.querySelectorAll('[data-diff]')) b.setAttribute('aria-checked', String(b.dataset.diff === diff));
  const best = (() => {
    try {
      return JSON.parse(storage.get(`ebk-best-${diff}`, 'null'));
    } catch {
      return null;
    }
  })();
  $('bestLine').textContent = best ? `En iyi kurtarma (${DIFFICULTY[diff].label}): ${fmtTime(best.time)} · ${'★'.repeat(best.stars)}` : '';
}

function markSound() {
  for (const b of document.querySelectorAll('[data-sound]')) {
    b.textContent = audio.muted ? 'Ses: Kapalı' : 'Ses: Açık';
    b.setAttribute('aria-pressed', String(!audio.muted));
  }
}

function startRun(d) {
  audio.init();
  audio.play('ui');
  game.start(d);
  hud.showScreen(null);
  hud.showHud(true);
  hud.showControls(true);
}

function toMenu() {
  game.mode = 'menu';
  game.world = null;
  audio.silence();
  hud.showHud(false);
  hud.showScreen('menu');
  markDiff();
}

function pause() {
  if (game.mode !== 'play') return;
  game.mode = 'pause';
  input.release();
  audio.silence();
  hud.showScreen('pauseScreen');
}

function resume() {
  if (game.mode !== 'pause') return;
  game.mode = 'play';
  hud.showScreen(null);
}

for (const b of document.querySelectorAll('[data-diff]')) {
  b.addEventListener('click', () => {
    diff = b.dataset.diff;
    storage.set('ebk-diff', diff);
    audio.init();
    audio.play('ui');
    markDiff();
  });
}
for (const b of document.querySelectorAll('[data-sound]')) {
  b.addEventListener('click', () => {
    audio.init();
    audio.setMuted(!audio.muted);
    markSound();
  });
}

$('startBtn').addEventListener('click', () => startRun(diff));
$('howBtn').addEventListener('click', () => hud.showScreen('howScreen'));
$('howClose').addEventListener('click', () => hud.showScreen(game.mode === 'pause' ? 'pauseScreen' : 'menu'));
$('pauseHowBtn').addEventListener('click', () => hud.showScreen('howScreen'));
$('pauseBtn').addEventListener('click', pause);
$('resumeBtn').addEventListener('click', resume);
$('restartBtn').addEventListener('click', () => startRun(game.diffKey || diff));
$('quitBtn').addEventListener('click', toMenu);
$('contBtn').addEventListener('click', () => {
  game.continueFromCheckpoint();
  hud.showScreen(null);
});
$('retryBtn').addEventListener('click', () => startRun(game.diffKey || diff));
$('overMenuBtn').addEventListener('click', toMenu);
$('againBtn').addEventListener('click', () => startRun(game.diffKey || diff));
$('winMenuBtn').addEventListener('click', toMenu);

for (const b of document.querySelectorAll('.act')) {
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    game.useItem(b.dataset.item);
  });
}
$('mashBtn').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  input.mash();
});
input.onKeyItem = (i) => game.useItem(['food', 'tea', 'flare', 'med'][i]);
input.onPause = () => (game.mode === 'play' ? pause() : resume());

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
window.addEventListener('resize', () => renderer.resize());
window.addEventListener('orientationchange', () => setTimeout(() => renderer.resize(), 200));
document.addEventListener('gesturestart', (e) => e.preventDefault());

markDiff();
markSound();
hud.showScreen('menu');

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (game.mode === 'play' || game.mode === 'cut') {
    game.update(dt);
    if (game.mode === 'play' || game.mode === 'cut') hud.update(game, dt);
    if (game.mode === 'cut') hud.showControls(false);
  }
  const frozen = game.mode === 'pause' || game.mode === 'over' || game.mode === 'win';
  renderer.draw(game, frozen ? 0 : dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Çevrimdışı oynanabilmesi için (desteklenen ortamlarda)
try {
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.frameElement) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
} catch {
  /* gömülü görünümlerde service worker yok */
}
