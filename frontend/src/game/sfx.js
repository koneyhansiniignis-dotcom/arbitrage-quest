let context = null;
let muted = false;

function getContext() {
  if (!context) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio) context = new Audio();
  }
  if (context && context.state === "suspended") context.resume();
  return context;
}

function tone(frequency, duration = 0.08, type = "square", volume = 0.035, delay = 0) {
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const start = audio.currentTime + delay;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

export function setMuted(value) {
  muted = value;
}

export const sfx = {
  blip: () => tone(700, 0.03, "square", 0.012),
  select: () => tone(520, 0.06),
  confirm: () => {
    tone(520, 0.07);
    tone(780, 0.1, "square", 0.04, 0.07);
  },
  coin: () => {
    tone(988, 0.06, "square", 0.04);
    tone(1319, 0.2, "square", 0.04, 0.06);
  },
  hit: () => {
    tone(220, 0.12, "sawtooth", 0.05);
    tone(140, 0.2, "sawtooth", 0.05, 0.08);
  },
  combo: (n) => {
    const bump = Math.min(n, 5);
    tone(880 + bump * 80, 0.08, "square", 0.04);
    tone(1174 + bump * 60, 0.16, "triangle", 0.045, 0.06);
  },
  hurt: () => {
    tone(160, 0.15, "sawtooth", 0.05);
    tone(110, 0.25, "sawtooth", 0.05, 0.1);
  },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, "triangle", 0.05, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.22, "triangle", 0.05, i * 0.18)),
  level: () => [659, 784, 988, 1319, 1568].forEach((f, i) => tone(f, 0.12, "square", 0.04, i * 0.09)),
};
