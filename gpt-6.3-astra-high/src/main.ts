import { Game, type Action } from './game.js';
import { paint, logo, updateHud } from './render.js';
import { drawSky } from './sky.js';

const byId = (id: string) => document.getElementById(id)!;
const pause = byId('pause') as HTMLButtonElement;
const sound = byId('sound');
const dialog = document.querySelector('dialog')!;
const pressed = new Map<string, { action: Action; next: number }>();
let game = new Game();
let best = 0;
let muted = false;
let audio: AudioContext | undefined;
let flashEnd = 0;

try {
  best = Number(localStorage.getItem('sky-best')) || 0;
  muted = localStorage.getItem('sky-muted') === 'true';
} catch { /* Storage is optional. */ }

function save() {
  try {
    localStorage.setItem('sky-best', String(best));
    localStorage.setItem('sky-muted', String(muted));
  } catch { /* Private browsing may disable storage. */ }
}

function play(...notes: number[]) {
  if (muted || !window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') void audio.resume();
  const context = audio;
  notes.forEach((hz, i) => {
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    const start = context.currentTime + i * .075;
    oscillator.type = 'square';
    oscillator.frequency.value = hz;
    oscillator.connect(volume).connect(context.destination);
    volume.gain.setValueAtTime(.035, start);
    volume.gain.exponentialRampToValueAtTime(.0001, start + .115);
    oscillator.start(start);
    oscillator.stop(start + .12);
  });
}

function toggleLabel(button: HTMLElement, on: boolean, label: string, key: string) {
  button.classList.toggle('on', on);
  button.setAttribute('aria-label', label);
  button.title = label + ' (' + key + ')';
}

function showState() {
  const over = game.phase === 'over';
  const paused = game.phase === 'paused';
  byId('overlay').hidden = !(paused || over);
  byId('status').textContent = over ? 'Game over' : 'Paused';
  byId('result').textContent = over ? 'Score ' + game.score : '';
  byId('result').hidden = !over;
  byId('resume').textContent = over ? 'Restart (R)' : 'Resume';
  pause.disabled = over;
  toggleLabel(pause, paused, paused ? 'Resume' : 'Pause', 'P');
  toggleLabel(sound, muted, muted ? 'Unmute' : 'Mute', 'M');
  byId('announcement').textContent = over ? 'Game over. Score ' + game.score :
    paused ? 'Paused' : 'Use the arrow keys to play.';
}

function toggleSound() {
  muted = !muted;
  save();
  showState();
  play(660, 880);
}

let beforePause: 'playing' | 'ready' = 'ready';
function togglePause() {
  if (game.phase === 'over') return;
  pressed.clear();
  if (game.phase === 'paused') {
    game.phase = beforePause;
  } else {
    beforePause = game.phase;
    game.phase = 'paused';
  }
  showState();
}

function restart() {
  pressed.clear();
  game = new Game();
  flashEnd = 0;
  showState();
  paint(game);
  updateHud(game, best);
}

function refresh(previousLocks: number) {
  if (game.score > best) {
    best = game.score;
    save();
  }
  if (game.phase === 'over') {
    pressed.clear();
    showState();
    play(392, 330, 262, 196);
  } else if (game.locks !== previousLocks) {
    if (game.lastClear.length) {
      flashEnd = performance.now() + 200;
      play(523, 659, 784, 1047);
    } else play(110, 82);
  }
  updateHud(game, best);
  paint(game, Math.max(0, (flashEnd - performance.now()) / 200));
}

function act(action: Action) {
  const locks = game.locks;
  if (!game.act(action)) return;
  if (action === 'hold') play(523, 784);
  if (action === 'cw' || action === 'ccw') play(440);
  if (action === 'drop' || action === 'hold' || action === 'soft') refresh(locks);
  else paint(game);
}

function press(key: string, action: Action) {
  if (game.phase === 'paused' || game.phase === 'over') return;
  act(action);
  if (action === 'left' || action === 'right' || action === 'soft') {
    pressed.set(key, { action, next: performance.now() + (action === 'soft' ? 45 : 155) });
  }
}

const actions: Record<string, Action> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'soft', ArrowUp: 'cw',
  KeyX: 'cw', KeyZ: 'ccw', ControlLeft: 'ccw', Space: 'drop', KeyC: 'hold',
};

window.addEventListener('keydown', e => {
  if (dialog.open || e.altKey || e.metaKey || (e.ctrlKey && e.code !== 'ControlLeft')) return;
  if (e.code === 'Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return;
  const action = actions[e.code];
  if (!action && !['KeyP','Escape','KeyR','KeyM'].includes(e.code)) return;
  e.preventDefault();
  if (e.repeat) return;
  if (action) press(e.code, action);
  else if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  else if (e.code === 'KeyR' && game.phase === 'over') restart();
  else if (e.code === 'KeyM') toggleSound();
});
window.addEventListener('keyup', e => pressed.delete(e.code));
window.addEventListener('blur', () => {
  pressed.clear();
  if (!dialog.open && game.phase === 'playing') togglePause();
});

document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button => {
  button.onpointerdown = e => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    press(String(e.pointerId), button.dataset.action as Action);
  };
  button.onlostpointercapture = e => pressed.delete(String(e.pointerId));
  button.onclick = e => { if (!e.detail) act(button.dataset.action as Action); };
});
pause.onclick = togglePause;
byId('resume').onclick = () => game.phase === 'over' ? restart() : togglePause();
sound.onclick = toggleSound;
byId('help').onclick = () => {
  pressed.clear();
  dialog.showModal();
};
dialog.onclose = () => byId('help').blur();
document.addEventListener('click', e => {
  if (e.detail && e.target instanceof Element) e.target.closest('button')?.blur();
});

let last = performance.now();
function frame(now: number) {
  const dt = Math.min(100, now - last);
  last = now;
  if (game.phase === 'playing' && !dialog.open) {
    for (const input of pressed.values()) {
      if (now >= input.next) {
        act(input.action);
        input.next = now + (input.action === 'soft' ? 35 : 50);
      }
    }
    const { locks, active } = game;
    const y = active.y;
    game.advance(dt);
    if (game.locks !== locks) refresh(locks);
    else if (active.y !== y) paint(game);
  }
  if (flashEnd) {
    paint(game, Math.max(0, (flashEnd - now) / 200));
    if (now >= flashEnd) flashEnd = 0;
  }
  requestAnimationFrame(frame);
}

drawSky();
window.addEventListener('resize', drawSky);
logo();
showState();
paint(game);
updateHud(game, best);
requestAnimationFrame(frame);
