const notes = {
  move: [252],
  turn: [465, 590],
  hold: [494, 740],
  lock: [138, 93],
  clear: [523, 659, 784],
  star: [659, 830, 988, 1319],
  end: [392, 330, 262, 196],
};

let audio: AudioContext | undefined;
export function enableAudio() {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') void audio.resume();
}

export function play(sound: keyof typeof notes) {
  if (!audio || audio.state !== 'running') return;
  const step = sound === 'end' ? .16 : notes[sound].length > 2 ? .085 : .045;
  for (const [i, hz] of notes[sound].entries()) {
    const tone = audio.createOscillator();
    const envelope = audio.createGain();
    tone.type = 'triangle';
    tone.frequency.value = hz;
    const start = audio.currentTime + i * step;
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(sound === 'move' ? .035 : .105, start + .006);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + step * 2.5);
    tone.connect(envelope).connect(audio.destination);
    tone.start(start);
    tone.stop(start + step * 2.5);
  }
}
