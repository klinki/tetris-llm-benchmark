export type SoundName =
  | 'start'
  | 'move'
  | 'rotate'
  | 'drop'
  | 'lock'
  | 'clear'
  | 'tetris'
  | 'hold'
  | 'levelup'
  | 'gameover';

interface Tone {
  frequency: number;
  offset: number;
  duration: number;
  type?: OscillatorType;
  volume?: number;
}

const SOUNDS: Record<SoundName, Tone[]> = {
  start: [
    { frequency: 392, offset: 0, duration: 0.09 },
    { frequency: 523, offset: 0.08, duration: 0.09 },
    { frequency: 659, offset: 0.16, duration: 0.14 },
  ],
  move: [{ frequency: 180, offset: 0, duration: 0.025, type: 'square', volume: 0.018 }],
  rotate: [{ frequency: 360, offset: 0, duration: 0.05, type: 'triangle', volume: 0.045 }],
  drop: [{ frequency: 110, offset: 0, duration: 0.1, type: 'sawtooth', volume: 0.05 }],
  lock: [{ frequency: 145, offset: 0, duration: 0.045, type: 'triangle', volume: 0.04 }],
  clear: [
    { frequency: 523, offset: 0, duration: 0.08 },
    { frequency: 659, offset: 0.07, duration: 0.1 },
    { frequency: 784, offset: 0.14, duration: 0.13 },
  ],
  tetris: [
    { frequency: 523, offset: 0, duration: 0.09 },
    { frequency: 659, offset: 0.07, duration: 0.09 },
    { frequency: 784, offset: 0.14, duration: 0.09 },
    { frequency: 1047, offset: 0.21, duration: 0.2 },
  ],
  hold: [{ frequency: 300, offset: 0, duration: 0.07, type: 'sine', volume: 0.05 }],
  levelup: [
    { frequency: 659, offset: 0, duration: 0.08 },
    { frequency: 784, offset: 0.08, duration: 0.08 },
    { frequency: 988, offset: 0.16, duration: 0.16 },
  ],
  gameover: [
    { frequency: 392, offset: 0, duration: 0.16, type: 'triangle' },
    { frequency: 330, offset: 0.14, duration: 0.16, type: 'triangle' },
    { frequency: 262, offset: 0.28, duration: 0.25, type: 'triangle' },
  ],
};

export class SoundEngine {
  enabled = true;
  private context: AudioContext | null = null;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (enabled) this.unlock();
  }

  unlock(): void {
    if (!this.enabled || typeof window === 'undefined' || !('AudioContext' in window)) return;
    if (!this.context) this.context = new AudioContext();
    if (this.context.state === 'suspended') void this.context.resume();
  }

  play(name: SoundName): void {
    if (!this.enabled) return;
    this.unlock();
    if (!this.context) return;

    const context = this.context;
    const start = context.currentTime;
    for (const tone of SOUNDS[name]) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const toneStart = start + tone.offset;
      const toneEnd = toneStart + tone.duration;
      const volume = tone.volume ?? 0.05;

      oscillator.type = tone.type ?? 'sine';
      oscillator.frequency.setValueAtTime(tone.frequency, toneStart);
      if (name === 'drop' || name === 'gameover') {
        oscillator.frequency.exponentialRampToValueAtTime(
          Math.max(40, tone.frequency * 0.55),
          toneEnd,
        );
      }
      gain.gain.setValueAtTime(0.0001, toneStart);
      gain.gain.exponentialRampToValueAtTime(volume, toneStart + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, toneEnd);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(toneStart);
      oscillator.stop(toneEnd + 0.02);
    }
  }
}
