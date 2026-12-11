// Short synthesized cues. Audio is optional and only unlocked by a gesture.
let ctx: AudioContext | undefined;
export let enabled = true;

export function unlock() {
  if (!enabled || !window.AudioContext) return;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
}

export function toggleSound() {
  enabled = !enabled;
  if (enabled) {
    unlock();
    chime([523, 784]);
  }
}

export function chime(notes: number[], duration = .08) {
  if (!enabled || ctx?.state !== 'running') return;
  for (const [index, frequency] of notes.entries()) {
    const start = ctx.currentTime + index * duration * .83;
    const oscillator = ctx.createOscillator();
    const volume = ctx.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    volume.gain.setValueAtTime(.0001, start);
    volume.gain.exponentialRampToValueAtTime(.11, start + .006);
    volume.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(volume).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }
}
