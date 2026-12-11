import { enableAudio, play } from './audio.js';
import { Game } from './game.js';
import { View } from './view.js';

const guide = document.querySelector<HTMLDialogElement>('#guide')!;
const overlay = document.querySelector<HTMLDialogElement>('#break')!;
const pauseButton = document.querySelector<HTMLButtonElement>('#pause')!;
const soundButton = document.querySelector<HTMLButtonElement>('#sound')!;
const buttons = document.querySelectorAll<HTMLButtonElement>('[data-key]');

function load(key: string) {
  try { return localStorage.getItem('starfall.' + key); }
  catch { return null; }
}

function save(key: string, value: string) {
  try { localStorage.setItem('starfall.' + key, value); }
  catch { /* Storage is optional in private windows. */ }
}

let best = Number(load('best')) || 0;
let muted = load('mute') === 'true';
let started = false;
let game = new Game();
const view = new View(() => view.update(game, best));
const down = new Set<string>();
let direction: -1 | 1 | 0 = 0;
let repeatIn = 0;
let previous = 0;
let frame = 0;

function sound(name: Parameters<typeof play>[0]) {
  if (!muted) play(name);
}

function showSound() {
  soundButton.classList.toggle('muted', muted);
  soundButton.ariaLabel = muted ? 'Enable sound' : 'Mute sound';
  soundButton.title = soundButton.ariaLabel + ' (M)';
}

function newRound() {
  started = false;
  game.onPlace = result => {
    view.placed(result);
    sound(game.over ? 'end' : result.stars.length ? 'star' : result.rows.length ? 'clear' : 'lock');
  };
  view.reset();
  view.update(game, best);
}

function refresh() {
  if (game.score > best) {
    best = game.score;
    save('best', String(best));
  }
  view.update(game, best);
  if (game.over && !overlay.open) showOverlay();
}

function running() {
  return started && !game.over && !guide.open && !overlay.open;
}

function resumeClock() {
  if (!running()) return;
  previous = performance.now();
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(advance);
}

function advance(now: number) {
  if (!running()) return;
  const ms = Math.min(120, Math.max(0, now - previous));
  previous = now;
  const piece = game.active;
  const y = piece.y;
  if (direction) {
    repeatIn -= ms;
    while (repeatIn <= 0) {
      if (game.move(direction)) sound('move');
      repeatIn += 42;
    }
  }
  game.tick(ms, down.has('ArrowDown'));
  if (game.active !== piece || game.active.y !== y || game.over) refresh();
  else if (view.animating) view.drawBoard(game);
  if (running()) frame = requestAnimationFrame(advance);
}

function clearInput() {
  down.clear();
  direction = 0;
  buttons.forEach(button => button.classList.remove('pressed'));
  cancelAnimationFrame(frame);
}

function showOverlay() {
  clearInput();
  document.querySelector('#break-title')!.textContent = game.over ? 'Game over' : 'Paused';
  document.querySelector('#result')!.textContent = game.over ? 'Score ' + game.score + '  ·  Stars ' + game.stars : '';
  overlay.querySelector('.primary')!.textContent = game.over ? 'Play again' : 'Resume';
  document.querySelector('#shortcut')!.textContent = game.over ? 'Press R to restart' : 'Press P to resume';
  pauseButton.classList.toggle('paused', !game.over);
  pauseButton.ariaLabel = 'Resume game';
  overlay.showModal();
}

function dismiss() {
  overlay.close();
  pauseButton.classList.remove('paused');
  pauseButton.ariaLabel = 'Pause game';
  if (game.over) {
    game = new Game();
    newRound();
  }
  resumeClock();
}

function togglePause() {
  if (game.over || guide.open) return;
  if (overlay.open) dismiss();
  else showOverlay();
}

function showGuide() {
  if (overlay.open) return;
  clearInput();
  guide.showModal();
}

guide.addEventListener('close', resumeClock);
guide.querySelectorAll('button').forEach(button => button.onclick = () => guide.close());
overlay.addEventListener('cancel', event => {
  event.preventDefault();
  if (!game.over) dismiss();
});
overlay.querySelector('button')!.onclick = dismiss;
document.querySelector<HTMLButtonElement>('#help')!.onclick = showGuide;
pauseButton.onclick = togglePause;
soundButton.onclick = () => {
  muted = !muted;
  save('mute', String(muted));
  showSound();
  if (!muted) {
    enableAudio();
    sound('turn');
  }
};

function press(key: string) {
  if (guide.open || overlay.open || game.over || down.has(key)) return;
  if (!muted) enableAudio();
  if (!started) {
    started = true;
    resumeClock();
  }
  down.add(key);
  buttons.forEach(button => button.classList.toggle('pressed', down.has(button.dataset.key!)));
  switch (key) {
    case 'ArrowLeft':
    case 'ArrowRight':
      direction = key === 'ArrowLeft' ? -1 : 1;
      repeatIn = 155;
      if (game.move(direction)) sound('move');
      break;
    case 'ArrowDown': game.softDrop(); break;
    case 'ArrowUp':
    case 'KeyZ':
      if (game.rotate(key === 'KeyZ' ? -1 : 1)) sound('turn');
      break;
    case 'KeyC':
      if (game.hold()) sound(game.over ? 'end' : 'hold');
      break;
    case 'Space': game.hardDrop(); break;
  }
  refresh();
}

function release(key: string) {
  if (!down.delete(key)) return;
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    direction = down.has('ArrowLeft') ? -1 : down.has('ArrowRight') ? 1 : 0;
    repeatIn = 0;
  }
  buttons.forEach(button => button.classList.toggle('pressed', down.has(button.dataset.key!)));
}

const aliases = new Map([['ControlLeft', 'KeyZ'], ['KeyX', 'ArrowUp']]);
const controls = new Set(Array.from(buttons, button => button.dataset.key!));

window.addEventListener('keydown', event => {
  if (guide.open || event.metaKey || event.altKey || (event.ctrlKey && event.code !== 'ControlLeft')) return;
  const key = aliases.get(event.code) ?? event.code;
  if (key === 'KeyP' || (key === 'Escape' && !overlay.open)) {
    if (!event.repeat) togglePause();
  } else if (key === 'KeyR' && game.over) {
    if (!event.repeat) dismiss();
  } else if (key === 'KeyM') {
    if (!event.repeat) soundButton.click();
  } else if (event.key === '?' && !event.repeat) {
    showGuide();
  } else if (controls.has(key)) {
    // A held drop key must not activate the dialog's focused button.
    event.preventDefault();
    if (!event.repeat && !overlay.open) press(key);
  }
});
window.addEventListener('keyup', event => release(aliases.get(event.code) ?? event.code));
window.addEventListener('blur', () => { if (running()) showOverlay(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && running()) showOverlay(); });

for (const button of buttons) {
  const key = button.dataset.key!;
  button.onpointerdown = event => {
    if (event.button !== 0) return;
    button.setPointerCapture(event.pointerId);
    press(key);
  };
  button.onlostpointercapture = () => release(key);
  // Keyboard activation and other clicks without a pointer.
  button.onclick = event => {
    if (event.detail === 0) {
      press(key);
      release(key);
    }
  };
}

showSound();
newRound();
