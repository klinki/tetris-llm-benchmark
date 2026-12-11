import { Game } from './game.js';
import { paintLandscape } from './landscape.js';
import { paintLogo } from './logo.js';
import { celebrate, drawBoard, drawPanels, drawStats } from './view.js';
import * as sound from './sound.js';

const pause = document.querySelector<HTMLButtonElement>('#pause')!;
const speaker = document.querySelector<HTMLButtonElement>('#sound')!;
const guide = document.querySelector<HTMLDialogElement>('#guide')!;
const resume = document.querySelector<HTMLButtonElement>('#continue')!;
const landscape = document.querySelector<HTMLCanvasElement>('#landscape')!;
const controls = document.querySelectorAll<HTMLButtonElement>('[data-action]');

let game = new Game();
let paused = false;
let best = 0;
try {
  best = Number(localStorage.getItem('starfall-best')) || 0;
} catch { /* Private browsing may disable storage. */ }

function drawSky() {
  paintLandscape(landscape, game.round);
}

function running() {
  return !paused && !guide.open && !game.over;
}

function overlay() {
  releaseAll();
  const over = game.over;
  pause.disabled = over;
  pause.classList.toggle('paused', paused);
  pause.title = paused ? 'Resume (P)' : 'Pause (P)';
  pause.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
  document.getElementById('overlay')!.hidden = !(paused || over);
  document.getElementById('message')!.textContent = over ? 'GAME OVER' : 'PAUSED';
  document.getElementById('subtitle')!.textContent = over
    ? `Sky ${game.round} · Score ${game.score.total}` : `Sky ${game.round} · ${game.stars} of 3 stars`;
  resume.textContent = over ? 'PLAY AGAIN' : 'RESUME';
  resume.title = over ? 'Restart (R)' : 'Resume (P)';
}

function refresh(panels = false) {
  if (game.score.total > best) {
    best = game.score.total;
    try {
      localStorage.setItem('starfall-best', String(best));
    } catch { /* The in-memory record still works. */ }
  }
  drawStats(game, best);
  if (panels) drawPanels(game);
  drawBoard(game);
  if (game.over) {
    overlay();
    sound.chime([392, 330, 262, 196], .15);
  }
}

function togglePause() {
  if (game.over || guide.open) return;
  paused = !paused;
  overlay();
  sound.chime(paused ? [523, 392] : [392, 523]);
}

function restart() {
  if (!game.over) return;
  game = new Game();
  document.getElementById('reward')!.textContent = '';
  drawSky();
  overlay();
  refresh(true);
  sound.chime([392, 523, 784]);
}

function showHelp() {
  releaseAll();
  guide.showModal();
}

function mute() {
  sound.toggleSound();
  const label = sound.enabled ? 'Mute' : 'Unmute';
  speaker.setAttribute('aria-pressed', String(sound.enabled));
  speaker.setAttribute('aria-label', label);
  speaker.title = label + ' (M)';
}

function landed() {
  const lock = game.lastLock;
  if (lock && !game.over) {
    celebrate(lock);
    if (lock.completedSky) {
      drawSky();
      sound.chime([523, 659, 784, 1047, 1319], .13);
    } else if (lock.stars) sound.chime([659, 988, 1319], .11);
    else if (lock.rows.length) sound.chime([523, 784, 1047]);
    else sound.chime([147, 110], .06);
  }
  refresh(true);
}

type Action = 'left' | 'right' | 'cw' | 'ccw' | 'hard' | 'soft' | 'hold';
const keys: Record<string, Action> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'soft', Space: 'hard',
  ArrowUp: 'cw', KeyX: 'cw', KeyZ: 'ccw', ControlLeft: 'ccw', KeyC: 'hold',
};
const pressed = new Map<string, Action>();
let direction = 0;
let repeat = 0;
let softDropping = false;

function updateKeys() {
  let latest = 0;
  const actions = [...pressed.values()];
  for (const action of actions) {
    if (action === 'left') latest = -1;
    if (action === 'right') latest = 1;
  }
  if (latest !== direction) repeat = 145;
  direction = latest;
  softDropping = actions.includes('soft');
  controls.forEach(button => button.classList.toggle('pressed', actions.includes(button.dataset.action as Action)));
}

function releaseAll() {
  pressed.clear();
  updateKeys();
}

function release(id: string) {
  if (pressed.delete(id)) updateKeys();
}

function press(action: Action, id: string) {
  if (!running() || pressed.has(id)) return;
  sound.unlock();
  pressed.set(id, action);
  updateKeys();
  switch (action) {
    case 'left': case 'right':
      if (game.move(action === 'left' ? -1 : 1)) sound.chime([349], .04);
      break;
    case 'cw': case 'ccw':
      if (game.rotate(action === 'cw' ? 1 : -1)) sound.chime([587], .055);
      break;
    case 'soft':
      game.softDrop();
      break;
    case 'hard':
      game.hardDrop();
      landed();
      return;
    case 'hold':
      if (game.hold()) sound.chime([494, 659]);
      break;
  }
  refresh(action === 'hold');
}

window.addEventListener('keydown', event => {
  if (guide.open || event.metaKey || event.altKey || (event.ctrlKey && event.code !== 'ControlLeft')) return;
  const code = event.code;
  if (code === 'Space' && !running()) return;
  if (!keys[code] && !['KeyR', 'KeyP', 'Escape', 'KeyM', 'Slash'].includes(code)) return;
  event.preventDefault();
  if (event.repeat) return;
  sound.unlock();
  if (code === 'KeyP' || code === 'Escape') togglePause();
  else if (code === 'KeyM') mute();
  else if (code === 'KeyR') restart();
  else if (code === 'Slash') showHelp();
  else press(keys[code], code);
});
window.addEventListener('keyup', event => release(event.code));
window.addEventListener('blur', releaseAll);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && running()) togglePause();
});

// Pointer capture also releases a held direction when a finger slides off a key.
for (const button of controls) {
  const action = button.dataset.action as Action;
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    press(action, String(event.pointerId));
  });
  button.addEventListener('lostpointercapture', event => release(String(event.pointerId)));
  button.addEventListener('click', event => {
    if (event.detail === 0) {
      press(action, 'keyboard');
      release('keyboard');
    }
  });
}
pause.onclick = togglePause;
speaker.onclick = mute;
resume.onclick = () => game.over ? restart() : togglePause();
document.getElementById('help')!.onclick = showHelp;
document.getElementById('objective')!.onclick = showHelp;
document.getElementById('close')!.onclick = () => guide.close();
// Clear pointer focus before a dialog remembers which element to restore.
document.addEventListener('click', event => {
  if (event.detail > 0) (event.target as Element).closest('button')?.blur();
}, true);

let lastTime = performance.now();
function frame(now: number) {
  const ms = Math.min(now - lastTime, 100);
  lastTime = now;
  if (running()) {
    let moved = false;
    if (direction) {
      repeat -= ms;
      while (repeat <= 0) {
        if (game.move(direction < 0 ? -1 : 1)) moved = true;
        repeat += 42;
      }
    }
    const y = game.active.y;
    const lock = game.lastLock;
    game.tick(ms, softDropping);
    if (game.over || lock !== game.lastLock) landed();
    else if (moved || y !== game.active.y) refresh();
  }
  requestAnimationFrame(frame);
}

paintLogo(document.querySelector<HTMLCanvasElement>('#logo')!);
drawSky();
window.addEventListener('resize', drawSky);
refresh(true);
requestAnimationFrame(frame);
