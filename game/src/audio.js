// SPOREWOOD — small synthesized sounds, made with WebAudio on the fly.
// No audio files, no network: every sound is a few oscillator notes.
// The context starts on the first user gesture, so a silent page load
// stays silent.
let audioCtx = null;

export function initAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
  } catch {
    audioCtx = null;
  }
}

function blip(freq, duration, type, volume) {
  if (!audioCtx) return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

export const sounds = {
  pickup() {
    blip(660, 0.12, "sine", 0.12);
    setTimeout(() => blip(880, 0.14, "sine", 0.1), 60);
  },
  chop() {
    blip(180, 0.08, "square", 0.08);
  },
  craft() {
    blip(520, 0.1, "triangle", 0.12);
    setTimeout(() => blip(780, 0.16, "triangle", 0.1), 90);
  },
  hurt() {
    blip(140, 0.25, "sawtooth", 0.14);
  },
  wolfDown() {
    blip(320, 0.2, "sawtooth", 0.1);
    setTimeout(() => blip(210, 0.3, "sawtooth", 0.09), 110);
  },
  dawn() {
    blip(523, 0.18, "sine", 0.1);
    setTimeout(() => blip(659, 0.18, "sine", 0.1), 140);
    setTimeout(() => blip(784, 0.3, "sine", 0.1), 280);
  },
};
