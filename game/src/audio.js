// Starlight Drift — sound. One job: tiny WebAudio bleeps, synthesized in
// code. No audio files, no network, muted until the player first interacts.
export function createAudio() {
  return { ctx: null, muted: false };
}

function ensureCtx(audio) {
  if (!audio.ctx) {
    try {
      audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio.ctx;
}

function blip(audio, freq, dur, type, gain) {
  if (audio.muted) return;
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

export function playScan(audio) {
  blip(audio, 880, 0.18, 'sine', 0.08);
  setTimeout(() => blip(audio, 1320, 0.22, 'sine', 0.07), 90);
}

export function playHarvest(audio) {
  blip(audio, 523, 0.12, 'triangle', 0.09);
  setTimeout(() => blip(audio, 784, 0.16, 'triangle', 0.09), 80);
}

export function playDock(audio) {
  blip(audio, 330, 0.2, 'sine', 0.08);
}

export function playCourseSet(audio) {
  blip(audio, 660, 0.08, 'sine', 0.06);
  setTimeout(() => blip(audio, 990, 0.1, 'sine', 0.05), 60);
}

export function playAlarm(audio) {
  blip(audio, 196, 0.3, 'square', 0.05);
}

export function playWin(audio) {
  [523, 659, 784, 1046].forEach((f, i) =>
    setTimeout(() => blip(audio, f, 0.3, 'triangle', 0.09), i * 130));
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
